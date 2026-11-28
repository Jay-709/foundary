import { NextRequest, NextResponse } from 'next/server';
import { DATABASE_ID, TABLES, getAdminServices } from '@/lib/appwriteServer';
import { resolveApiCaller } from '@/lib/api/auth';

export async function GET(req: NextRequest) {
  const workspaceId = req.nextUrl.searchParams.get('workspaceId') || '';
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, Query } = getAdminServices();
  const [assets, orders] = await Promise.all([
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.assets, queries: [Query.equal('workspaceId', workspaceId), Query.limit(100)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.maintenance_orders, queries: [Query.equal('workspaceId', workspaceId), Query.orderDesc('$createdAt'), Query.limit(100)] }),
  ]);
  return NextResponse.json({ assets: assets.rows, orders: orders.rows });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, ID } = getAdminServices();
  if (body.kind === 'asset') {
    const asset = await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.assets,
      rowId: ID.unique(),
      data: {
        workspaceId,
        assetCode: String(body.assetCode || `AST-${String(Date.now()).slice(-3)}`).toUpperCase(),
        name: String(body.name || 'Industrial Asset'),
        category: String(body.category || 'Furnace'),
        location: String(body.location || 'Smelting Hall'),
        status: 'operational',
        liningHeatsCount: Number(body.liningHeatsCount || 0),
        liningMaxHeats: Number(body.liningMaxHeats || 180),
        vibrationThresholdMms: Number(body.vibrationThresholdMms || 7.5),
        maxTempThresholdC: Number(body.maxTempThresholdC || 780),
        nextServiceDue: new Date(Date.now() + 30 * 86400_000).toISOString(),
      },
    });
    return NextResponse.json({ asset }, { status: 201 });
  }

  const wo = await tablesDB.createRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.maintenance_orders,
    rowId: ID.unique(),
    data: {
      workspaceId,
      woNumber: `WO-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
      assetId: String(body.assetId || ''),
      assetName: String(body.assetName || 'Furnace #1'),
      type: String(body.type || 'preventive'),
      priority: String(body.priority || 'high'),
      status: 'open',
      triggerSource: String(body.triggerSource || 'Manual CMMS Schedule'),
      description: String(body.description || ''),
      assignedToName: String(body.assignedToName || caller.name),
      downtimeHours: Number(body.downtimeHours || 0),
      costUsd: Number(body.costUsd || 0),
      dueDate: body.dueDate || new Date(Date.now() + 3 * 86400_000).toISOString(),
    },
  });
  return NextResponse.json({ order: wo }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  const id = String(body.id || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId || !id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB } = getAdminServices();
  if (body.kind === 'reline_asset') {
    const asset = await tablesDB.updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.assets,
      rowId: id,
      data: {
        liningHeatsCount: 0,
        status: 'operational',
        lastServiceAt: new Date().toISOString(),
        nextServiceDue: new Date(Date.now() + 45 * 86400_000).toISOString(),
      },
    });
    return NextResponse.json({ asset });
  }

  const order = await tablesDB.updateRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.maintenance_orders,
    rowId: id,
    data: {
      ...(body.status ? { status: body.status } : {}),
      ...(body.downtimeHours !== undefined ? { downtimeHours: Number(body.downtimeHours) } : {}),
      ...(body.costUsd !== undefined ? { costUsd: Number(body.costUsd) } : {}),
      ...(body.status === 'completed' ? { completedAt: new Date().toISOString() } : {}),
    },
  });
  return NextResponse.json({ order });
}
