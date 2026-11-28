import { NextRequest, NextResponse } from 'next/server';
import { DATABASE_ID, TABLES, getAdminServices } from '@/lib/appwriteServer';
import { resolveApiCaller } from '@/lib/api/auth';

export async function GET(req: NextRequest) {
  const workspaceId = req.nextUrl.searchParams.get('workspaceId') || '';
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, Query } = getAdminServices();
  const res = await tablesDB.listRows({
    databaseId: DATABASE_ID,
    tableId: TABLES.notifications,
    queries: [Query.equal('workspaceId', workspaceId), Query.orderDesc('$createdAt'), Query.limit(40)],
  });
  return NextResponse.json({ items: res.rows });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, Query } = getAdminServices();
  if (body.id) {
    await tablesDB.updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.notifications,
      rowId: String(body.id),
      data: { isRead: true },
    });
  } else if (body.markAll) {
    const res = await tablesDB.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.notifications,
      queries: [Query.equal('workspaceId', workspaceId), Query.equal('isRead', false), Query.limit(50)],
    });
    await Promise.all(
      res.rows.map((r) =>
        tablesDB.updateRow({
          databaseId: DATABASE_ID,
          tableId: TABLES.notifications,
          rowId: String((r as unknown as Record<string, unknown>).$id),
          data: { isRead: true },
        })
      )
    );
  }
  return NextResponse.json({ ok: true });
}
