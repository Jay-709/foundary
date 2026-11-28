import { NextRequest, NextResponse } from 'next/server';
import { DATABASE_ID, TABLES, getAdminServices } from '@/lib/appwriteServer';
import { resolveApiCaller } from '@/lib/api/auth';
import { computeDynamicQuote, fetchLiveCommodityRates, fetchLiveFxRates } from '@/lib/fx';
import { dispatchOmnichannelAlert } from '@/lib/messaging';

export async function GET(req: NextRequest) {
  const workspaceId = req.nextUrl.searchParams.get('workspaceId') || '';
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, Query } = getAdminServices();
  const [customers, quotes, recipes] = await Promise.all([
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.customers, queries: [Query.equal('workspaceId', workspaceId), Query.limit(100)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.quotes, queries: [Query.equal('workspaceId', workspaceId), Query.orderDesc('$createdAt'), Query.limit(100)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.alloy_recipes, queries: [Query.equal('workspaceId', workspaceId), Query.limit(50)] }),
  ]);
  return NextResponse.json({ customers: customers.rows, quotes: quotes.rows, recipes: recipes.rows });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, ID, Query } = getAdminServices();

  if (body.kind === 'customer') {
    const cust = await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.customers,
      rowId: ID.unique(),
      data: {
        workspaceId,
        companyName: String(body.companyName || 'Metal Buyer Ltd.'),
        contactName: String(body.contactName || ''),
        email: String(body.email || ''),
        phone: String(body.phone || ''),
        telegramChatId: String(body.telegramChatId || ''),
        country: String(body.country || 'Ghana'),
        city: String(body.city || 'Accra'),
        currency: String(body.currency || 'GHS'),
        creditLimitUsd: Number(body.creditLimitUsd ?? 50000),
        currentBalanceUsd: Number(body.currentBalanceUsd ?? 0),
        creditLocked: Boolean(body.creditLocked ?? false),
        preferredAlloys: String(body.preferredAlloys || 'AL-6063'),
        toleranceNotes: String(body.toleranceNotes || ''),
        status: 'active',
      },
    });
    return NextResponse.json({ customer: cust }, { status: 201 });
  }

  // Create Commodity-Indexed Quote with Credit Limit Guardrail + 24h FX Lock + Telegram [Approve]/[Reject]
  const customerId = String(body.customerId || '');
  let customerName = String(body.customerName || 'Walk-in Buyer');
  let customerPhone = String(body.customerPhone || '');
  let customerTg = String(body.customerTelegramChatId || '');

  if (customerId) {
    const cust = (await tablesDB.getRow({ databaseId: DATABASE_ID, tableId: TABLES.customers, rowId: customerId }).catch(() => null)) as unknown as Record<string, unknown> | null;
    if (cust) {
      customerName = String(cust.companyName || customerName);
      customerPhone = String(cust.phone || customerPhone);
      customerTg = String(cust.telegramChatId || customerTg);
      if (cust.creditLocked === true) {
        return NextResponse.json({ error: `Customer "${customerName}" has an active credit limit lock.` }, { status: 400 });
      }
    }
  }

  const settingsRes = await tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.foundry_settings, queries: [Query.equal('workspaceId', workspaceId), Query.limit(1)] });
  const settings = (settingsRes.rows[0] as unknown as Record<string, unknown>) || {};
  const currency = String(body.currency || settings.baseCurrency || 'GHS');
  const fxBufferPct = Number(body.fxBufferPct ?? settings.fxBufferPct ?? 2.5);
  const lockHours = Number(body.lockHours ?? settings.defaultQuoteLockHours ?? 24);

  const [fxRates, metals] = await Promise.all([fetchLiveFxRates(fxBufferPct), fetchLiveCommodityRates()]);
  const fxObj = fxRates.find((f) => f.quoteCurrency === currency);
  const liveFxRate = Number(body.fxRate ?? fxObj?.liveRate ?? (currency === 'USD' ? 1 : 15.85));
  const metalType = String(body.metalType || 'Aluminum');
  const metalObj = metals.find((m) => m.metalType.toLowerCase() === metalType.toLowerCase());
  const spotUsdPerKg = Number(body.spotUsdPerKg ?? metalObj?.spotUsdPerKg ?? 3.119);
  const premiumUsdPerKg = Number(body.premiumUsdPerKg ?? 0.365);
  const edgeCostUsdPerKg = Number(body.edgeCostUsdPerKg ?? 2.32);
  const quantityKg = Number(body.quantityKg ?? 2500);

  const calc = computeDynamicQuote({
    spotUsdPerKg,
    premiumUsdPerKg,
    edgeCostUsdPerKg,
    liveFxRate,
    fxBufferPct,
    quantityKg,
  });

  const quoteNumber = `QT-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
  const quoteId = ID.unique();
  const quote = await tablesDB.createRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.quotes,
    rowId: quoteId,
    data: {
      workspaceId,
      quoteNumber,
      customerId,
      customerName,
      alloyCode: String(body.alloyCode || 'AL-6063'),
      metalType,
      productForm: String(body.productForm || 'Billet'),
      quantityKg,
      spotUsdPerKg,
      premiumUsdPerKg,
      edgeCostUsdPerKg,
      fxPair: `USD/${currency}`,
      fxRate: liveFxRate,
      fxBufferPct,
      unitPriceLocal: calc.unitPriceLocal,
      totalLocal: calc.totalLocal,
      totalUsd: calc.totalUsd,
      marginPct: calc.marginPct,
      currency,
      expiresAt: new Date(Date.now() + lockHours * 3600_000).toISOString(),
      status: 'pending_approval',
      mtrAttached: Boolean(body.mtrAttached ?? true),
      approvalChannel: 'Telegram',
    },
  });

  // Trigger Pulse Omnichannel Telegram [Approve]/[Reject] + SMS Failover
  const alert = await dispatchOmnichannelAlert({
    workspaceId,
    alertKey: 'quote_approval_request',
    vars: {
      quoteNumber,
      customerName,
      quantityKg,
      alloyCode: String(body.alloyCode || 'AL-6063'),
      currency,
      totalLocal: calc.totalLocal.toLocaleString(),
      marginPct: calc.marginPct,
    },
    recipientName: caller.name,
    recipientPhone: customerPhone || '+233244000101',
    recipientTelegramChatId: customerTg,
    recipientUserId: caller.userId,
    referenceType: 'quote',
    referenceId: quoteId,
    inlineButtons: [
      { text: '✅ Approve Margin', callback_data: `approve_quote:${quoteId}` },
      { text: '❌ Reject Quote', callback_data: `reject_quote:${quoteId}` },
    ],
    link: '/dashboard/crm',
  });

  return NextResponse.json({ quote, alert }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  const id = String(body.id || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId || !id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB } = getAdminServices();
  if (body.kind === 'customer_lock') {
    const cust = await tablesDB.updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.customers,
      rowId: id,
      data: { creditLocked: Boolean(body.creditLocked) },
    });
    return NextResponse.json({ customer: cust });
  }

  const quote = await tablesDB.updateRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.quotes,
    rowId: id,
    data: {
      status: String(body.status || 'sent'),
      approvedBy: caller.name,
    },
  });
  return NextResponse.json({ quote });
}
