import { NextRequest, NextResponse } from 'next/server';
import { DATABASE_ID, TABLES, getAdminServices } from '@/lib/appwriteServer';
import { resolveApiCaller } from '@/lib/api/auth';

export async function GET(req: NextRequest) {
  const workspaceId = req.nextUrl.searchParams.get('workspaceId') || '';
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, Query } = getAdminServices();
  const [members, shifts, certs] = await Promise.all([
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.members, queries: [Query.equal('workspaceId', workspaceId), Query.limit(100)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.shift_schedules, queries: [Query.equal('workspaceId', workspaceId), Query.orderDesc('shiftDate'), Query.limit(100)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.safety_certs, queries: [Query.equal('workspaceId', workspaceId), Query.limit(100)] }),
  ]);
  return NextResponse.json({ members: members.rows, shifts: shifts.rows, certs: certs.rows });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, ID } = getAdminServices();
  const kind = String(body.kind || 'shift');

  if (kind === 'member') {
    const row = await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.members,
      rowId: ID.unique(),
      data: {
        workspaceId,
        userId: String(body.userId || `emp_${Date.now()}`),
        email: String(body.email || '').toLowerCase(),
        name: String(body.name || 'Plant Operator'),
        role: String(body.role || 'Operator'),
        title: String(body.title || 'Furnace Technician'),
        department: String(body.department || 'Smelting Operations'),
        shiftGroup: String(body.shiftGroup || 'Morning 06-14'),
        phone: String(body.phone || ''),
        telegramChatId: String(body.telegramChatId || ''),
        ppeStatus: String(body.ppeStatus || 'Compliant'),
        hourlyRateUsd: Number(body.hourlyRateUsd ?? 8.5),
        status: 'active',
        isActive: true,
        isDeleted: false,
      },
    });
    return NextResponse.json({ member: row }, { status: 201 });
  }

  if (kind === 'cert') {
    const expiresAt = body.expiresAt || new Date(Date.now() + 180 * 86400_000).toISOString();
    const daysLeft = (new Date(expiresAt).getTime() - Date.now()) / 86400_000;
    const row = await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.safety_certs,
      rowId: ID.unique(),
      data: {
        workspaceId,
        memberId: String(body.memberId || ''),
        memberName: String(body.memberName || 'Operator'),
        certType: String(body.certType || 'Molten Metal Handling & PPE'),
        certNumber: String(body.certNumber || `CERT-${String(Date.now()).slice(-4)}`),
        issuedAt: new Date().toISOString(),
        expiresAt,
        ppeIssuedJson: JSON.stringify(body.ppeIssued || ['Aluminized Coat', 'Face Shield', 'Kevlar Gloves']),
        status: daysLeft < 0 ? 'expired' : daysLeft < 30 ? 'expiring_soon' : 'valid',
      },
    });
    return NextResponse.json({ cert: row }, { status: 201 });
  }

  const row = await tablesDB.createRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.shift_schedules,
    rowId: ID.unique(),
    data: {
      workspaceId,
      memberId: String(body.memberId || ''),
      memberName: String(body.memberName || caller.name),
      department: String(body.department || 'Smelting Operations'),
      shiftType: String(body.shiftType || 'Morning 06-14'),
      shiftDate: String(body.shiftDate || new Date().toISOString().slice(0, 10)),
      furnaceZone: String(body.furnaceZone || 'Reverberatory Furnace #1'),
      status: String(body.status || 'scheduled'),
      ppeVerified: Boolean(body.ppeVerified ?? true),
      overtimeHours: Number(body.overtimeHours || 0),
    },
  });
  return NextResponse.json({ shift: row }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  const id = String(body.id || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId || !id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB } = getAdminServices();
  const status = String(body.status || 'checked_in');
  const shift = await tablesDB.updateRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.shift_schedules,
    rowId: id,
    data: {
      status,
      ...(status === 'checked_in' ? { checkInAt: new Date().toISOString() } : {}),
      ...(status === 'completed' ? { checkOutAt: new Date().toISOString() } : {}),
      ...(body.ppeVerified !== undefined ? { ppeVerified: Boolean(body.ppeVerified) } : {}),
    },
  });
  return NextResponse.json({ shift });
}
