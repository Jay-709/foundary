import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { DATABASE_ID, TABLES, getAdminServices } from '@/lib/appwriteServer';
import { resolveApiCaller } from '@/lib/api/auth';
import { dispatchOmnichannelAlert } from '@/lib/messaging';

export async function GET(req: NextRequest) {
  const workspaceId = req.nextUrl.searchParams.get('workspaceId') || '';
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, Query } = getAdminServices();
  const [mtrs, heats, batches, recipes] = await Promise.all([
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.lab_mtr_records, queries: [Query.equal('workspaceId', workspaceId), Query.orderDesc('$createdAt'), Query.limit(100)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.furnace_heats, queries: [Query.equal('workspaceId', workspaceId), Query.limit(50)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.finished_inventory, queries: [Query.equal('workspaceId', workspaceId), Query.limit(50)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.alloy_recipes, queries: [Query.equal('workspaceId', workspaceId), Query.limit(50)] }),
  ]);
  return NextResponse.json({ mtrs: mtrs.rows, heats: heats.rows, batches: batches.rows, recipes: recipes.rows });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, ID } = getAdminServices();
  const chemistry = Array.isArray(body.chemistry)
    ? body.chemistry.map((row: { el: string; actual: number; min: number; max: number }) => ({
        ...row,
        pass: Number(row.actual) >= Number(row.min) && Number(row.actual) <= Number(row.max),
      }))
    : [];

  const allPassed = chemistry.length > 0 ? chemistry.every((c: { pass: boolean }) => c.pass) : body.qaDecision === 'passed';
  const qaDecision = body.qaDecision || (allPassed ? 'passed' : 'failed');
  const mtrNumber = `MTR-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
  const verificationCode = `FND-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const mtrId = ID.unique();

  const mtr = await tablesDB.createRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.lab_mtr_records,
    rowId: mtrId,
    data: {
      workspaceId,
      mtrNumber,
      verificationCode,
      heatId: String(body.heatId || ''),
      heatCode: String(body.heatCode || ''),
      batchId: String(body.batchId || ''),
      batchCode: String(body.batchCode || ''),
      alloyCode: String(body.alloyCode || 'AL-6063'),
      spectrometerModel: String(body.spectrometerModel || 'SPECTROMAXx OES LMX10'),
      chemistryJson: JSON.stringify(chemistry),
      tensileMpa: Number(body.tensileMpa || 215),
      hardnessHb: Number(body.hardnessHb || 72),
      qaDecision,
      chemistName: String(body.chemistName || caller.name),
      certifiedAt: new Date().toISOString(),
      notes: String(body.notes || ''),
    },
  });

  // Update finished inventory QA status gate
  if (body.batchId) {
    await tablesDB
      .updateRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.finished_inventory,
        rowId: String(body.batchId),
        data: {
          qaStatus: qaDecision === 'passed' ? 'passed' : 'quarantined',
          mtrId,
        },
      })
      .catch(() => {});
  }

  // If QA Failed -> fire critical SMS/Telegram alert locking dispatch gate
  let alert = null;
  if (qaDecision === 'failed') {
    alert = await dispatchOmnichannelAlert({
      workspaceId,
      alertKey: 'lab_qa_failed',
      vars: {
        heatCode: String(body.heatCode || 'UNKNOWN'),
        alloyCode: String(body.alloyCode || 'AL-6063'),
        mtrNumber,
      },
      recipientName: 'Quality & Dispatch Desk',
      recipientPhone: '+233244000101',
      recipientUserId: caller.userId,
      referenceType: 'mtr',
      referenceId: mtrId,
      severity: 'critical',
      link: '/dashboard/lab',
    });
  }

  return NextResponse.json({ mtr, alert }, { status: 201 });
}
