import { NextRequest, NextResponse } from 'next/server';
import { DATABASE_ID, TABLES, getAdminServices } from '@/lib/appwriteServer';
import { resolveApiCaller } from '@/lib/api/auth';
import { fetchLiveCommodityRates, fetchLiveFxRates } from '@/lib/fx';

export async function GET(req: NextRequest) {
  const workspaceId = req.nextUrl.searchParams.get('workspaceId') || '';
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, Query } = getAdminServices();
  const [invoices, ledger, inventory, fxRates, commodities] = await Promise.all([
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.invoices, queries: [Query.equal('workspaceId', workspaceId), Query.orderDesc('$createdAt'), Query.limit(100)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.ledger_entries, queries: [Query.equal('workspaceId', workspaceId), Query.orderDesc('entryDate'), Query.limit(100)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.finished_inventory, queries: [Query.equal('workspaceId', workspaceId), Query.limit(100)] }),
    fetchLiveFxRates(),
    fetchLiveCommodityRates(),
  ]);

  // Live Balance-Sheet Inventory Revaluation against LME spot
  const revaluedInventory = (inventory.rows as unknown as Array<Record<string, unknown>>).map((b) => {
    const metal = commodities.find((c) => c.metalType.toLowerCase() === String(b.metalType || '').toLowerCase());
    const spotPerKg = metal?.spotUsdPerKg || Number(b.revaluedSpotUsdPerKg || 3.12);
    const weightKg = Number(b.weightKg || 0);
    const bookValueUsd = Number((weightKg * Number(b.unitCostUsdPerKg || 2.3)).toFixed(2));
    const marketValueUsd = Number((weightKg * spotPerKg).toFixed(2));
    return {
      ...b,
      liveSpotUsdPerKg: spotPerKg,
      bookValueUsd,
      marketValueUsd,
      unrealizedGainUsd: Number((marketValueUsd - bookValueUsd).toFixed(2)),
    };
  });

  return NextResponse.json({
    invoices: invoices.rows,
    ledger: ledger.rows,
    revaluedInventory,
    fxRates,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, ID } = getAdminServices();
  const currency = String(body.currency || 'GHS');
  const subtotalLocal = Number(body.subtotalLocal || 0);
  const taxRatePct = Number(body.taxRatePct ?? 15);
  const taxAmountLocal = Number(((subtotalLocal * taxRatePct) / 100).toFixed(2));
  const totalLocal = Number((subtotalLocal + taxAmountLocal).toFixed(2));
  const bookingFxRate = Number(body.bookingFxRate || (currency === 'USD' ? 1 : 15.85));
  const totalUsdBooked = Number((totalLocal / bookingFxRate).toFixed(2));
  const invoiceNumber = `INV-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;

  const invoice = await tablesDB.createRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.invoices,
    rowId: ID.unique(),
    data: {
      workspaceId,
      invoiceNumber,
      customerId: String(body.customerId || ''),
      customerName: String(body.customerName || 'Metal Buyer'),
      dispatchId: String(body.dispatchId || ''),
      quoteId: String(body.quoteId || ''),
      currency,
      subtotalLocal,
      taxRatePct,
      taxAmountLocal,
      totalLocal,
      bookingFxRate,
      settlementFxRate: bookingFxRate,
      totalUsdBooked,
      totalUsdSettled: totalUsdBooked,
      realizedFxGainLossUsd: 0,
      status: 'issued',
      issuedAt: new Date().toISOString(),
      dueDate: new Date(Date.now() + 14 * 86400_000).toISOString(),
    },
  });

  await tablesDB.createRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.ledger_entries,
    rowId: ID.unique(),
    data: {
      workspaceId,
      entryNumber: `GL-${String(Date.now()).slice(-5)}`,
      entryDate: new Date().toISOString(),
      accountCode: '4100-REV',
      accountName: 'Metal Sales Revenue (AR)',
      category: 'Revenue',
      referenceType: 'invoice',
      referenceId: invoiceNumber,
      debitUsd: 0,
      creditUsd: totalUsdBooked,
      localAmount: totalLocal,
      currency,
      fxRate: bookingFxRate,
      memo: `Issued ${invoiceNumber} to ${body.customerName || 'Customer'}`,
    },
  });

  return NextResponse.json({ invoice }, { status: 201 });
}

/** Settle invoice at live/specified FX rate & automatically post Realized FX Gain/Loss to General Ledger */
export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  const id = String(body.id || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId || !id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, ID } = getAdminServices();
  const existing = (await tablesDB.getRow({ databaseId: DATABASE_ID, tableId: TABLES.invoices, rowId: id })) as unknown as Record<string, unknown>;
  const settlementFxRate = Number(body.settlementFxRate || existing.bookingFxRate || 15.85);
  const totalLocal = Number(existing.totalLocal || 0);
  const totalUsdBooked = Number(existing.totalUsdBooked || 0);
  const totalUsdSettled = Number((totalLocal / settlementFxRate).toFixed(2));
  const realizedFxGainLossUsd = Number((totalUsdSettled - totalUsdBooked).toFixed(2));

  const invoice = await tablesDB.updateRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.invoices,
    rowId: id,
    data: {
      status: 'paid',
      settlementFxRate,
      totalUsdSettled,
      realizedFxGainLossUsd,
      paidAt: new Date().toISOString(),
    },
  });

  if (Math.abs(realizedFxGainLossUsd) >= 0.01) {
    await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.ledger_entries,
      rowId: ID.unique(),
      data: {
        workspaceId,
        entryNumber: `GL-FX-${String(Date.now()).slice(-4)}`,
        entryDate: new Date().toISOString(),
        accountCode: '6950-FX',
        accountName: 'Realized FX Gain / Loss',
        category: 'FX Gain/Loss',
        referenceType: 'invoice',
        referenceId: String(existing.invoiceNumber || id),
        debitUsd: realizedFxGainLossUsd < 0 ? Math.abs(realizedFxGainLossUsd) : 0,
        creditUsd: realizedFxGainLossUsd > 0 ? realizedFxGainLossUsd : 0,
        localAmount: Number((Math.abs(realizedFxGainLossUsd) * settlementFxRate).toFixed(2)),
        currency: String(existing.currency || 'GHS'),
        fxRate: settlementFxRate,
        memo: `Settled ${existing.invoiceNumber} @ ${settlementFxRate} vs booked @ ${existing.bookingFxRate}`,
      },
    });
  }

  return NextResponse.json({ invoice });
}
