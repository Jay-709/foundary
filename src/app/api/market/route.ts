import { NextRequest, NextResponse } from 'next/server';
import { DATABASE_ID, TABLES, getAdminServices } from '@/lib/appwriteServer';
import { resolveApiCaller } from '@/lib/api/auth';
import { fetchLiveCommodityRates, fetchLiveFxRates, computeDynamicQuote } from '@/lib/fx';
import { dispatchOmnichannelAlert } from '@/lib/messaging';

export async function GET(req: NextRequest) {
  const workspaceId = req.nextUrl.searchParams.get('workspaceId') || '';
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, Query } = getAdminServices();
  const settingsRes = await tablesDB.listRows({
    databaseId: DATABASE_ID,
    tableId: TABLES.foundry_settings,
    queries: [Query.equal('workspaceId', workspaceId), Query.limit(1)],
  });
  const settings = (settingsRes.rows[0] as unknown as Record<string, unknown>) || {};
  const bufferPct = Number(settings.fxBufferPct ?? 2.5);
  const spikeThreshold = Number(settings.fxSpikeAlertPct ?? 2.0);

  const [fxRates, commodities, heatsRes] = await Promise.all([
    fetchLiveFxRates(bufferPct, spikeThreshold),
    fetchLiveCommodityRates(settings.metalsApiKey ? String(settings.metalsApiKey) : undefined),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.furnace_heats, queries: [Query.equal('workspaceId', workspaceId), Query.limit(20)] }),
  ]);

  const heats = heatsRes.rows as unknown as Array<Record<string, unknown>>;
  const avgAluEdgeCostUsd =
    heats.filter((h) => h.metalType === 'Aluminum' && Number(h.unitCostUsdPerKg) > 0).reduce((s, h, _, arr) => s + Number(h.unitCostUsdPerKg) / arr.length, 0) ||
    2.32;

  return NextResponse.json({
    fxRates,
    commodities,
    bufferPct,
    spikeThreshold,
    avgAluEdgeCostUsd: Number(avgAluEdgeCostUsd.toFixed(3)),
  });
}

/** Snapshot live FX/Metals to TablesDB or trigger an FX Volatility Spike Alert test */
export async function POST(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, ID } = getAdminServices();

  if (body.action === 'simulate_fx_spike') {
    const fxPair = String(body.fxPair || 'USD/GHS');
    const liveRate = Number(body.liveRate || 16.32);
    const changePct = Number(body.changePct || 2.95);
    const bufferPct = Number(body.bufferPct || 2.5);

    await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.fx_rates,
      rowId: ID.unique(),
      data: {
        workspaceId,
        baseCurrency: 'USD',
        quoteCurrency: fxPair.split('/')[1] || 'GHS',
        liveRate,
        bufferPct,
        effectiveRate: Number((liveRate * (1 + bufferPct / 100)).toFixed(4)),
        change24hPct: changePct,
        spikeAlertTriggered: true,
        source: 'Volatility Guard',
        recordedAt: new Date().toISOString(),
      },
    });

    const alert = await dispatchOmnichannelAlert({
      workspaceId,
      alertKey: 'fx_volatility_spike',
      vars: { fxPair, changePct: `+${changePct}`, liveRate, bufferPct },
      recipientName: caller.name,
      recipientPhone: String(body.phone || '+233244000101'),
      recipientUserId: caller.userId,
      referenceType: 'fx_rate',
      severity: 'warning',
      link: '/dashboard/market',
    });
    return NextResponse.json({ ok: true, alert });
  }

  const calc = computeDynamicQuote({
    spotUsdPerKg: Number(body.spotUsdPerKg || 3.119),
    premiumUsdPerKg: Number(body.premiumUsdPerKg || 0.365),
    edgeCostUsdPerKg: Number(body.edgeCostUsdPerKg || 2.32),
    liveFxRate: Number(body.liveFxRate || 15.85),
    fxBufferPct: Number(body.fxBufferPct || 2.5),
    quantityKg: Number(body.quantityKg || 1000),
  });
  return NextResponse.json({ quoteCalc: calc });
}
