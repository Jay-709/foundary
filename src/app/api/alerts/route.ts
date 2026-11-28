import { NextRequest, NextResponse } from 'next/server';
import { DATABASE_ID, TABLES, getAdminServices } from '@/lib/appwriteServer';
import { resolveApiCaller } from '@/lib/api/auth';
import { DEFAULT_ALERT_CATALOG, dispatchOmnichannelAlert } from '@/lib/messaging';

export async function GET(req: NextRequest) {
  const workspaceId = req.nextUrl.searchParams.get('workspaceId') || '';
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, ID, Query } = getAdminServices();
  const [prefRes, logsRes, settingsRes] = await Promise.all([
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.alert_preferences, queries: [Query.equal('workspaceId', workspaceId), Query.limit(50)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.alert_logs, queries: [Query.equal('workspaceId', workspaceId), Query.orderDesc('sentAt'), Query.limit(80)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.foundry_settings, queries: [Query.equal('workspaceId', workspaceId), Query.limit(1)] }),
  ]);

  let preferences = prefRes.rows as unknown as Array<Record<string, unknown>>;
  if (preferences.length === 0) {
    // Auto-bootstrap default Pulse SMS/Telegram catalogue on first visit
    const created: Array<Record<string, unknown>> = [];
    for (const item of DEFAULT_ALERT_CATALOG) {
      const row = (await tablesDB.createRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.alert_preferences,
        rowId: ID.unique(),
        data: { workspaceId, ...item },
      })) as unknown as Record<string, unknown>;
      created.push(row);
    }
    preferences = created;
  }

  return NextResponse.json({
    preferences,
    logs: logsRes.rows,
    settings: settingsRes.rows[0] || null,
  });
}

/** Pulse-identical per-alert SMS & Telegram channel toggle */
export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  const id = String(body.id || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId || !id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB } = getAdminServices();
  const patch: Record<string, unknown> = {};
  for (const k of ['isSmsEnabled', 'isTelegramEnabled', 'isInAppEnabled', 'failoverToSms', 'bodyTemplate', 'isActive']) {
    if (body[k] !== undefined) patch[k] = body[k];
  }

  const pref = await tablesDB.updateRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.alert_preferences,
    rowId: id,
    data: patch,
  });
  return NextResponse.json({ preference: pref });
}

/** Dispatch test SMS/Telegram alert OR execute interactive Telegram [Approve]/[Reject] action */
export async function POST(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB } = getAdminServices();

  // Interactive Telegram button action inside Alert Hub
  if (body.action === 'telegram_callback' && body.callbackData) {
    const [cmd, targetId] = String(body.callbackData).split(':');
    if ((cmd === 'approve_quote' || cmd === 'reject_quote') && targetId) {
      const nextStatus = cmd === 'approve_quote' ? 'accepted' : 'rejected';
      await tablesDB
        .updateRow({
          databaseId: DATABASE_ID,
          tableId: TABLES.quotes,
          rowId: targetId,
          data: { status: nextStatus, approvedBy: `${caller.name} (Telegram)` },
        })
        .catch(() => {});
      if (body.logId) {
        await tablesDB
          .updateRow({
            databaseId: DATABASE_ID,
            tableId: TABLES.alert_logs,
            rowId: String(body.logId),
            data: { status: cmd === 'approve_quote' ? 'approved' : 'rejected' },
          })
          .catch(() => {});
      }
      return NextResponse.json({ ok: true, status: nextStatus });
    }
  }

  const res = await dispatchOmnichannelAlert({
    workspaceId,
    alertKey: String(body.alertKey || 'furnace_overheat'),
    vars: body.vars || {
      furnaceName: 'Reverberatory Furnace #1',
      tempC: 794,
      limitC: 780,
      heatCode: 'HT-2026-042',
      woNumber: 'WO-TEST-01',
      fxPair: 'USD/GHS',
      changePct: '+2.4',
      liveRate: 16.23,
      bufferPct: 2.5,
      quoteNumber: 'QT-2026-409',
      customerName: 'Accra Extrusions Ltd.',
      quantityKg: 5000,
      alloyCode: 'AL-6063',
      currency: 'GHS',
      totalLocal: '283,000',
      marginPct: 34.3,
      waybillNumber: 'WB-2026-301',
      plateNumber: 'GT 4821-24',
      etaMinutes: 25,
      trackUrl: 'https://foundary-dev.hypertron.ai/track/demo',
      releasePin: '482910',
    },
    recipientName: String(body.recipientName || caller.name),
    recipientPhone: String(body.recipientPhone || '+233244000101'),
    recipientTelegramChatId: body.recipientTelegramChatId ? String(body.recipientTelegramChatId) : undefined,
    recipientUserId: caller.userId,
    forceChannels: body.forceChannels,
  });

  return NextResponse.json({ ok: true, ...res }, { status: 201 });
}
