import { NextRequest, NextResponse } from 'next/server';
import { DATABASE_ID, TABLES, getAdminServices } from '@/lib/appwriteServer';

/** Public QR Mill Test Report (MTR) verification endpoint — Pillar 13 */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  if (!code) return NextResponse.json({ error: 'Verification code missing' }, { status: 400 });

  try {
    const { tablesDB, Query } = getAdminServices();
    const res = await tablesDB.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.lab_mtr_records,
      queries: [Query.equal('verificationCode', code.toUpperCase()), Query.limit(1)],
    });
    const mtr = res.rows[0] as unknown as Record<string, unknown> | undefined;
    if (!mtr) return NextResponse.json({ error: 'Mill Test Report not found' }, { status: 404 });

    const ws = mtr.workspaceId
      ? await tablesDB.getRow({ databaseId: DATABASE_ID, tableId: TABLES.workspaces, rowId: String(mtr.workspaceId) }).catch(() => null)
      : null;

    return NextResponse.json({
      mtr,
      plantName: (ws as unknown as Record<string, unknown>)?.name || 'Foundary Certified Smelter',
      plantLocation: `${(ws as unknown as Record<string, unknown>)?.city || 'Tema'}, ${(ws as unknown as Record<string, unknown>)?.country || 'Ghana'}`,
    });
  } catch {
    return NextResponse.json({ error: 'Verification lookup failed' }, { status: 500 });
  }
}
