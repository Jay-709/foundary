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
    tableId: TABLES.foundry_settings,
    queries: [Query.equal('workspaceId', workspaceId), Query.limit(1)],
  });
  return NextResponse.json({ settings: res.rows[0] || null });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || req.nextUrl.searchParams.get('workspaceId') || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, ID, Query } = getAdminServices();
  const allowed = [
    'baseCurrency', 'fxBufferPct', 'fxSpikeAlertPct', 'furnaceOverheatTempC', 'unscheduledStopMin',
    'defaultQuoteLockHours', 'metalsApiProvider', 'metalsApiKey', 'telegramBotToken', 'telegramDefaultChatId',
    'smsGatewayProvider', 'smsSenderId', 'n8nSmsWebhookUrl', 'n8nTelegramWebhookUrl', 'mqttBrokerUrl', 'edgeApiKey',
  ];
  const patch: Record<string, unknown> = {};
  for (const k of allowed) {
    if (body[k] !== undefined) patch[k] = body[k];
  }

  const existing = await tablesDB.listRows({
    databaseId: DATABASE_ID,
    tableId: TABLES.foundry_settings,
    queries: [Query.equal('workspaceId', workspaceId), Query.limit(1)],
  });

  let saved;
  if (existing.rows[0]) {
    saved = await tablesDB.updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.foundry_settings,
      rowId: String((existing.rows[0] as unknown as Record<string, unknown>).$id),
      data: patch,
    });
  } else {
    saved = await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.foundry_settings,
      rowId: ID.unique(),
      data: { workspaceId, ...patch },
    });
  }

  if (patch.baseCurrency || patch.fxBufferPct !== undefined) {
    await tablesDB
      .updateRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.workspaces,
        rowId: workspaceId,
        data: {
          ...(patch.baseCurrency ? { baseCurrency: patch.baseCurrency } : {}),
          ...(patch.fxBufferPct !== undefined ? { fxBufferPct: Number(patch.fxBufferPct) } : {}),
        },
      })
      .catch(() => {});
  }

  return NextResponse.json({ settings: saved });
}
