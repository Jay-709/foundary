import { NextRequest, NextResponse } from 'next/server';
import { DATABASE_ID, TABLES, getAdminServices } from '@/lib/appwriteServer';
import { resolveApiCaller } from '@/lib/api/auth';
import { fetchLiveCommodityRates, fetchLiveFxRates } from '@/lib/fx';

export async function GET(req: NextRequest) {
  const workspaceId = req.nextUrl.searchParams.get('workspaceId') || '';
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { tablesDB, Query } = getAdminServices();
    const q = [Query.equal('workspaceId', workspaceId), Query.limit(100)];
    const [heats, inventory, gateways, telemetry, orders, quotes, invoices, vehicles, dispatches, tickets, mtrs, logs, settingsRes] =
      await Promise.all([
        tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.furnace_heats, queries: q }),
        tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.finished_inventory, queries: q }),
        tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.edge_gateways, queries: q }),
        tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.sensor_telemetry, queries: [Query.equal('workspaceId', workspaceId), Query.orderDesc('recordedAt'), Query.limit(30)] }),
        tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.maintenance_orders, queries: q }),
        tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.quotes, queries: q }),
        tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.invoices, queries: q }),
        tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.fleet_vehicles, queries: q }),
        tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.dispatches, queries: q }),
        tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.weighbridge_tickets, queries: q }),
        tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.lab_mtr_records, queries: q }),
        tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.alert_logs, queries: [Query.equal('workspaceId', workspaceId), Query.orderDesc('sentAt'), Query.limit(15)] }),
        tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.foundry_settings, queries: [Query.equal('workspaceId', workspaceId), Query.limit(1)] }),
      ]);

    const settings = (settingsRes.rows[0] as unknown as Record<string, unknown>) || {};
    const [fxRates, commodities] = await Promise.all([
      fetchLiveFxRates(Number(settings.fxBufferPct ?? 2.5), Number(settings.fxSpikeAlertPct ?? 2.0)),
      fetchLiveCommodityRates(settings.metalsApiKey ? String(settings.metalsApiKey) : undefined),
    ]);

    const heatRows = heats.rows as unknown as Array<Record<string, unknown>>;
    const completedHeats = heatRows.filter((h) => Number(h.recoveryPct) > 0);
    const avgRecoveryPct = completedHeats.length
      ? Number((completedHeats.reduce((s, h) => s + Number(h.recoveryPct || 0), 0) / completedHeats.length).toFixed(2))
      : 88.4;
    const totalOutputKg = heatRows.reduce((s, h) => s + Number(h.goodOutputKg || 0), 0);
    const totalEnergyKwh = heatRows.reduce((s, h) => s + Number(h.energyKwh || 0), 0);

    const invRows = inventory.rows as unknown as Array<Record<string, unknown>>;
    const stockKg = invRows.reduce((s, i) => s + Number(i.weightKg || 0), 0);
    const invValueUsd = invRows.reduce((s, i) => s + Number(i.weightKg || 0) * Number(i.revaluedSpotUsdPerKg || 3.1), 0);

    const invoiceRows = invoices.rows as unknown as Array<Record<string, unknown>>;
    const realizedFxUsd = invoiceRows.reduce((s, i) => s + Number(i.realizedFxGainLossUsd || 0), 0);

    return NextResponse.json({
      kpis: {
        activeHeats: heatRows.filter((h) => h.status !== 'completed' && h.status !== 'aborted').length,
        totalHeats: heatRows.length,
        avgRecoveryPct,
        totalOutputKg,
        totalEnergyKwh,
        stockKg,
        invValueUsd: Number(invValueUsd.toFixed(2)),
        onlineGateways: (gateways.rows as unknown as Array<Record<string, unknown>>).filter((g) => g.status === 'online').length,
        totalGateways: gateways.rows.length,
        openWorkOrders: (orders.rows as unknown as Array<Record<string, unknown>>).filter((o) => o.status !== 'completed').length,
        pendingQuotes: (quotes.rows as unknown as Array<Record<string, unknown>>).filter((qt) => qt.status === 'pending_approval' || qt.status === 'sent').length,
        activeDispatches: (dispatches.rows as unknown as Array<Record<string, unknown>>).filter((d) => d.status !== 'delivered').length,
        stopAlerts: (dispatches.rows as unknown as Array<Record<string, unknown>>).filter((d) => d.status === 'stop_alert').length,
        onlineVehicles: (vehicles.rows as unknown as Array<Record<string, unknown>>).filter((v) => v.isOnline === true).length,
        weighbridgeTickets: tickets.rows.length,
        mtrPassed: (mtrs.rows as unknown as Array<Record<string, unknown>>).filter((m) => m.qaDecision === 'passed').length,
        realizedFxUsd: Number(realizedFxUsd.toFixed(2)),
      },
      fxRates,
      commodities,
      recentHeats: heatRows.slice(0, 6),
      recentTelemetry: telemetry.rows.slice(0, 12),
      recentAlerts: logs.rows.slice(0, 8),
      activeDispatches: dispatches.rows.slice(0, 6),
    });
  } catch (err) {
    console.error('[api/dashboard]', err);
    return NextResponse.json({ error: 'Failed to load dashboard' }, { status: 500 });
  }
}
