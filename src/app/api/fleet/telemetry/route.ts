import { NextRequest, NextResponse } from 'next/server';
import { DATABASE_ID, TABLES, getAdminServices } from '@/lib/appwriteServer';
import { resolveApiCaller } from '@/lib/api/auth';
import { computeBearing, haversineKm } from '@/lib/vehicleStatus';
import { dispatchOmnichannelAlert } from '@/lib/messaging';

/**
 * Driver Cell App & Fleet GPS Telemetry Ingestion (Supports Offline Store-and-Forward Batch Sync!)
 * Updates vehicle location/speed/bearing/battery, appends gps_breadcrumbs, evaluates anti-theft
 * highway geofence deviation & unscheduled stop (>15m), and fires SMS/Telegram security alerts.
 */
export async function POST(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, ID } = getAdminServices();
  const points = Array.isArray(body.points) ? body.points : [body];
  let geofenceBreached = false;
  let stopAlertTriggered = false;

  for (const pt of points) {
    const vehicleId = String(pt.vehicleId || '');
    const dispatchId = String(pt.dispatchId || '');
    const lat = Number(pt.lat);
    const lng = Number(pt.lng);
    if (!vehicleId || Number.isNaN(lat) || Number.isNaN(lng)) continue;

    const prevVeh = (await tablesDB.getRow({ databaseId: DATABASE_ID, tableId: TABLES.fleet_vehicles, rowId: vehicleId }).catch(() => null)) as unknown as Record<string, unknown> | null;
    const bearing =
      pt.bearing !== undefined
        ? Number(pt.bearing)
        : prevVeh && prevVeh.lat != null && prevVeh.lng != null
          ? computeBearing(Number(prevVeh.lat), Number(prevVeh.lng), lat, lng)
          : 0;

    let breach = false;
    if (dispatchId) {
      const dsp = (await tablesDB.getRow({ databaseId: DATABASE_ID, tableId: TABLES.dispatches, rowId: dispatchId }).catch(() => null)) as unknown as Record<string, unknown> | null;
      if (dsp) {
        try {
          const corridor = JSON.parse(String(dsp.corridorCoordsJson || '[]')) as Array<[number, number]>;
          const radiusKm = Number(dsp.geofenceRadiusKm || 2.5);
          if (corridor.length > 0) {
            const minKm = Math.min(...corridor.map(([clat, clng]) => haversineKm(lat, lng, clat, clng)));
            if (minKm > radiusKm * 4) breach = true;
          }
        } catch {
          // ignore invalid JSON
        }

        const stopMin = Number(pt.unscheduledStopMin || 0);
        if (stopMin >= 15 || breach) {
          stopAlertTriggered = true;
          geofenceBreached = breach;
          await tablesDB.updateRow({
            databaseId: DATABASE_ID,
            tableId: TABLES.dispatches,
            rowId: dispatchId,
            data: { status: 'stop_alert', unscheduledStopMin: Math.max(stopMin, Number(dsp.unscheduledStopMin || 0)) },
          });

          await dispatchOmnichannelAlert({
            workspaceId,
            alertKey: 'fleet_unscheduled_stop',
            vars: {
              plateNumber: String(dsp.plateNumber || prevVeh?.plateNumber || 'TRUCK'),
              waybillNumber: String(dsp.waybillNumber || ''),
              stopMin: stopMin || 16,
              driverName: String(dsp.driverName || prevVeh?.driverName || 'Driver'),
              driverPhone: String(dsp.driverPhone || prevVeh?.driverPhone || ''),
            },
            recipientName: 'Fleet Security Desk',
            recipientPhone: '+233244000101',
            recipientUserId: caller.userId,
            referenceType: 'dispatch',
            referenceId: dispatchId,
            severity: 'critical',
            link: '/dashboard/fleet',
          });
        }
      }
    }

    await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.gps_breadcrumbs,
      rowId: ID.unique(),
      data: {
        workspaceId,
        vehicleId,
        dispatchId,
        lat,
        lng,
        speedKmh: Number(pt.speedKmh ?? 0),
        bearing,
        engineOn: pt.engineOn !== false,
        batteryLevel: Number(pt.batteryLevel ?? 0.85),
        isOfflineBuffered: Boolean(pt.isOfflineBuffered ?? false),
        geofenceBreach: breach,
        recordedAt: pt.recordedAt || new Date().toISOString(),
      },
    });

    await tablesDB
      .updateRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.fleet_vehicles,
        rowId: vehicleId,
        data: {
          lat,
          lng,
          speedKmh: Number(pt.speedKmh ?? 0),
          bearing,
          engineOn: pt.engineOn !== false,
          batteryLevel: Number(pt.batteryLevel ?? 0.85),
          isOnline: true,
          lastSeenAt: pt.recordedAt || new Date().toISOString(),
        },
      })
      .catch(() => {});
  }

  return NextResponse.json({ synced: points.length, geofenceBreached, stopAlertTriggered }, { status: 201 });
}
