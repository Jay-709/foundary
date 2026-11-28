import { NextRequest, NextResponse } from 'next/server';
import { DATABASE_ID, TABLES, getAdminServices } from '@/lib/appwriteServer';

/** Public Buyer Live Cargo Tracking Endpoint (Pillar 10) */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  if (!token) return NextResponse.json({ error: 'Tracking token missing' }, { status: 400 });

  try {
    const { tablesDB, Query } = getAdminServices();
    const res = await tablesDB.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.dispatches,
      queries: [Query.equal('trackingToken', token), Query.limit(1)],
    });
    const dsp = res.rows[0] as unknown as Record<string, unknown> | undefined;
    if (!dsp) return NextResponse.json({ error: 'Shipment not found' }, { status: 404 });

    const [vehicle, breadcrumbs] = await Promise.all([
      dsp.vehicleId
        ? tablesDB.getRow({ databaseId: DATABASE_ID, tableId: TABLES.fleet_vehicles, rowId: String(dsp.vehicleId) }).catch(() => null)
        : Promise.resolve(null),
      tablesDB.listRows({
        databaseId: DATABASE_ID,
        tableId: TABLES.gps_breadcrumbs,
        queries: [Query.equal('dispatchId', String(dsp.$id)), Query.orderAsc('recordedAt'), Query.limit(100)],
      }),
    ]);

    // Never expose releasePin publicly; buyer received it privately via SMS/Telegram
    const { releasePin: _redacted, ...safeDispatch } = dsp;
    return NextResponse.json({
      dispatch: safeDispatch,
      vehicle,
      breadcrumbs: breadcrumbs.rows,
    });
  } catch {
    return NextResponse.json({ error: 'Tracking lookup failed' }, { status: 500 });
  }
}
