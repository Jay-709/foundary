import { NextRequest, NextResponse } from 'next/server';
import { DATABASE_ID, TABLES, getAdminServices } from '@/lib/appwriteServer';
import { resolveApiCaller } from '@/lib/api/auth';

export async function GET(req: NextRequest) {
  const workspaceId = req.nextUrl.searchParams.get('workspaceId') || '';
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, Query } = getAdminServices();
  const [gateways, telemetry, settingsRes] = await Promise.all([
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.edge_gateways, queries: [Query.equal('workspaceId', workspaceId), Query.limit(50)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.sensor_telemetry, queries: [Query.equal('workspaceId', workspaceId), Query.orderDesc('recordedAt'), Query.limit(60)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.foundry_settings, queries: [Query.equal('workspaceId', workspaceId), Query.limit(1)] }),
  ]);

  return NextResponse.json({
    gateways: gateways.rows,
    telemetry: telemetry.rows,
    settings: settingsRes.rows[0] || null,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, ID } = getAdminServices();
  const code = String(body.gatewayCode || `EDGE-${String(Date.now()).slice(-4)}`).toUpperCase();
  const gw = await tablesDB.createRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.edge_gateways,
    rowId: ID.unique(),
    data: {
      workspaceId,
      gatewayCode: code,
      name: String(body.name || `DIN-Rail Gateway ${code}`),
      furnaceId: String(body.furnaceId || ''),
      location: String(body.location || 'Smelting Hall A'),
      protocol: String(body.protocol || 'Modbus RTU + RS-232'),
      connectionType: String(body.connectionType || '4G SIM + Ethernet'),
      mqttTopic: `foundary/${workspaceId}/edge/${code.toLowerCase()}/telemetry`,
      ipAddress: String(body.ipAddress || '10.42.1.25'),
      firmwareVersion: 'v2.4.1-tb-nodered',
      offlineBufferCount: 0,
      lastSyncAt: new Date().toISOString(),
      status: 'online',
      sensorsJson: JSON.stringify(
        body.sensors || ['Split-Core CT Clamp 600A', 'Sialon Type-K Thermocouple', 'RS-232 Scale Tap', 'MEMS Vibration Sensor']
      ),
    },
  });

  return NextResponse.json({ gateway: gw }, { status: 201 });
}
