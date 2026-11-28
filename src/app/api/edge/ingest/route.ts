import { NextRequest, NextResponse } from 'next/server';
import { DATABASE_ID, TABLES, getAdminServices } from '@/lib/appwriteServer';
import { resolveApiCaller, verifyEdgeApiKey } from '@/lib/api/auth';
import { dispatchOmnichannelAlert } from '@/lib/messaging';

/**
 * Industrial Edge Gateway & Legacy Retrofit IoT Ingestion Endpoint
 * Accepts single reading or offline-buffered batch array from DIN-rail boxes
 * (ThingsBoard Gateway / Node-RED / PyModbus / pySerial) via JWT or x-edge-key.
 * Auto-detects overheat (>780°C) or high vibration anomalies -> creates CMMS WO + fires SMS/Telegram!
 */
export async function POST(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  if (!workspaceId) return NextResponse.json({ error: 'workspaceId is required' }, { status: 400 });

  const caller = await resolveApiCaller(req, { workspaceId });
  const keyOk = caller ? true : await verifyEdgeApiKey(req, workspaceId);
  if (!keyOk) return NextResponse.json({ error: 'Unauthorized edge device or user' }, { status: 401 });

  const { tablesDB, ID, Query } = getAdminServices();
  const readings = Array.isArray(body.readings) ? body.readings : [body];

  const [settingsRes, wsRes] = await Promise.all([
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.foundry_settings, queries: [Query.equal('workspaceId', workspaceId), Query.limit(1)] }),
    tablesDB.getRow({ databaseId: DATABASE_ID, tableId: TABLES.workspaces, rowId: workspaceId }).catch(() => null),
  ]);
  const settings = (settingsRes.rows[0] as unknown as Record<string, unknown>) || {};
  const overheatLimit = Number(settings.furnaceOverheatTempC || 780);
  const ownerUserId = String((wsRes as unknown as Record<string, unknown>)?.ownerId || caller?.userId || '');

  const inserted: unknown[] = [];
  const triggeredAlerts: unknown[] = [];

  for (const r of readings) {
    const tempC = Number(r.tempC ?? 720);
    const powerKw = Number(r.powerKw ?? 380);
    const batchKwh = Number(r.batchKwh ?? 0);
    const vibrationMms = Number(r.vibrationMms ?? 2.4);
    const isOverheat = tempC >= overheatLimit;
    const furnaceState = isOverheat
      ? 'Overheat'
      : String(r.furnaceState || (powerKw > 250 ? 'Melting' : powerKw > 60 ? 'Holding' : 'Idle'));

    const row = await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.sensor_telemetry,
      rowId: ID.unique(),
      data: {
        workspaceId,
        gatewayId: String(r.gatewayId || 'manual-edge'),
        furnaceId: String(r.furnaceId || ''),
        heatId: String(r.heatId || ''),
        furnaceState,
        tempC,
        powerKw,
        batchKwh,
        vibrationMms,
        scaleWeightKg: Number(r.scaleWeightKg ?? 0),
        barCount: Number(r.barCount ?? 0),
        tariffBand: String(r.tariffBand || (powerKw > 430 ? 'Peak' : 'Standard')),
        recordedAt: r.recordedAt || new Date().toISOString(),
      },
    });
    inserted.push(row);

    // Sync gateway online timestamp & reset offline buffer count
    if (r.gatewayId) {
      await tablesDB
        .updateRow({
          databaseId: DATABASE_ID,
          tableId: TABLES.edge_gateways,
          rowId: String(r.gatewayId),
          data: { status: 'online', offlineBufferCount: 0, lastSyncAt: new Date().toISOString() },
        })
        .catch(() => {});
    }

    // Update live heat peakTemp & kWh if linked
    if (r.heatId) {
      try {
        const heat = (await tablesDB.getRow({ databaseId: DATABASE_ID, tableId: TABLES.furnace_heats, rowId: String(r.heatId) })) as unknown as Record<string, unknown>;
        await tablesDB.updateRow({
          databaseId: DATABASE_ID,
          tableId: TABLES.furnace_heats,
          rowId: String(r.heatId),
          data: {
            peakTempC: Math.max(Number(heat.peakTempC || 0), tempC),
            ...(batchKwh > Number(heat.energyKwh || 0) ? { energyKwh: batchKwh, energyCostUsd: Number((batchKwh * 0.195).toFixed(2)) } : {}),
          },
        });
      } catch {
        // ignore missing heat
      }
    }

    // Cross-Pillar Automation: Overheat (>780°C) or High Vibration (>7.5 mm/s) -> Auto CMMS WO + Pulse SMS/Telegram!
    if (isOverheat || vibrationMms >= 7.5) {
      const woNumber = `WO-EDGE-${String(Date.now()).slice(-4)}`;
      const furnaceName = String(r.furnaceName || 'Reverberatory Furnace #1');
      await tablesDB.createRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.maintenance_orders,
        rowId: ID.unique(),
        data: {
          workspaceId,
          woNumber,
          assetId: String(r.furnaceId || ''),
          assetName: furnaceName,
          type: 'edge_anomaly',
          priority: 'critical',
          status: 'open',
          triggerSource: isOverheat
            ? `Edge Thermocouple Overheat (${tempC}°C >= ${overheatLimit}°C)`
            : `Edge MEMS Vibration Spike (${vibrationMms} mm/s)`,
          description: `Automated safety work order triggered by DIN-rail Edge Gateway ${r.gatewayId || ''}. Immediate refractory & blower inspection required.`,
          assignedToName: 'On-Call Plant Engineer',
          downtimeHours: 0,
          costUsd: 0,
          dueDate: new Date(Date.now() + 4 * 3600_000).toISOString(),
        },
      });

      const alertRes = await dispatchOmnichannelAlert({
        workspaceId,
        alertKey: 'furnace_overheat',
        vars: {
          furnaceName,
          tempC,
          limitC: overheatLimit,
          heatCode: String(r.heatCode || r.heatId || 'ACTIVE'),
          woNumber,
        },
        recipientName: 'Plant Shift Lead',
        recipientPhone: String(r.alertPhone || '+233244000101'),
        recipientUserId: ownerUserId,
        referenceType: 'maintenance_order',
        referenceId: woNumber,
        severity: 'critical',
        link: '/dashboard/cmms',
      });
      triggeredAlerts.push({ woNumber, isOverheat, vibrationMms, alert: alertRes });
    }
  }

  return NextResponse.json({ ingested: inserted.length, rows: inserted, triggeredAlerts }, { status: 201 });
}
