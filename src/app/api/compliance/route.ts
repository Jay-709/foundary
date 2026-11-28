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
    tableId: TABLES.compliance_docs,
    queries: [Query.equal('workspaceId', workspaceId), Query.orderDesc('$createdAt'), Query.limit(100)],
  });
  return NextResponse.json({ docs: res.rows });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, ID } = getAdminServices();
  const doc = await tablesDB.createRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.compliance_docs,
    rowId: ID.unique(),
    data: {
      workspaceId,
      docCode: String(body.docCode || `DOC-${String(Date.now()).slice(-4)}`).toUpperCase(),
      title: String(body.title || 'Compliance Document'),
      category: String(body.category || 'SOP'),
      version: String(body.version || 'v1.0'),
      fileId: String(body.fileId || ''),
      fileName: String(body.fileName || ''),
      ocrText: String(body.ocrText || ''),
      tags: String(body.tags || ''),
      expiresAt: body.expiresAt || new Date(Date.now() + 365 * 86400_000).toISOString(),
      status: 'active',
      uploadedBy: caller.name,
    },
  });
  return NextResponse.json({ doc }, { status: 201 });
}
