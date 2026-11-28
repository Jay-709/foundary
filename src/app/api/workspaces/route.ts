import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { DATABASE_ID, TABLES, getAdminServices, slugify } from '@/lib/appwriteServer';
import { resolveApiCaller } from '@/lib/api/auth';
import { seedFoundryWorkspace } from '@/lib/seedWorkspace';
import { DEFAULT_ALERT_CATALOG } from '@/lib/messaging';

export async function POST(req: NextRequest) {
  const caller = await resolveApiCaller(req, { label: 'api/workspaces:POST' });
  if (!caller) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    if (!name) return NextResponse.json({ error: 'Plant name is required' }, { status: 400 });

    const { tablesDB, ID } = getAdminServices();
    const wsId = ID.unique();
    const slug = `${slugify(name)}-${crypto.randomBytes(2).toString('hex')}`;

    const workspace = await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.workspaces,
      rowId: wsId,
      data: {
        name,
        slug,
        description: String(body.description || 'Multi-tenant industrial metal smelting facility'),
        industry: String(body.industry || 'Secondary Aluminum & Iron Smelting'),
        country: String(body.country || 'Ghana'),
        city: String(body.city || 'Tema'),
        baseCurrency: String(body.baseCurrency || 'GHS'),
        fxBufferPct: Number(body.fxBufferPct ?? 2.5),
        timezone: String(body.timezone || 'Africa/Accra'),
        color: '#EF233C',
        ownerId: caller.userId,
        ownerEmail: caller.email,
        plan: 'enterprise',
        aiCreditsBalance: 500,
        onboardingComplete: true,
        isActive: true,
        isDeleted: false,
      },
    });

    await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.members,
      rowId: ID.unique(),
      data: {
        workspaceId: wsId,
        userId: caller.userId,
        email: caller.email,
        name: caller.name,
        role: 'Owner',
        title: 'Managing Director',
        department: 'Executive',
        avatarColor: '#EF233C',
        status: 'active',
        isActive: true,
        isDeleted: false,
      },
    });

    await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.foundry_settings,
      rowId: ID.unique(),
      data: {
        workspaceId: wsId,
        baseCurrency: String(body.baseCurrency || 'GHS'),
        fxBufferPct: Number(body.fxBufferPct ?? 2.5),
        fxSpikeAlertPct: 2.0,
        furnaceOverheatTempC: Number(body.furnaceOverheatTempC ?? 780),
        unscheduledStopMin: 15,
        defaultQuoteLockHours: 24,
        metalsApiProvider: 'LME Reference + Frankfurter v2',
        smsGatewayProvider: 'n8n-pulse-hubtel',
        smsSenderId: 'FOUNDARY',
        n8nSmsWebhookUrl: process.env.N8N_MESSAGE_WEBHOOK_URL || 'https://dev-n8n.hypertron.ai/webhook/pulse-send-message',
        n8nTelegramWebhookUrl: process.env.N8N_TELEGRAM_WEBHOOK_URL || 'https://dev-n8n.hypertron.ai/webhook/foundary-telegram-alert',
        mqttBrokerUrl: 'mqtts://broker.foundary.hypertron.ai:8883',
        edgeApiKey: `fnd_edge_${crypto.randomBytes(12).toString('hex')}`,
      },
    });

    if (body.seedDemo !== false) {
      await seedFoundryWorkspace(wsId, caller.userId, caller.name);
    } else {
      for (const item of DEFAULT_ALERT_CATALOG) {
        await tablesDB
          .createRow({
            databaseId: DATABASE_ID,
            tableId: TABLES.alert_preferences,
            rowId: ID.unique(),
            data: { workspaceId: wsId, ...item },
          })
          .catch(() => {});
      }
    }

    return NextResponse.json({ workspace }, { status: 201 });
  } catch (err) {
    console.error('[api/workspaces]', err);
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed to create workspace' }, { status: 500 });
  }
}
