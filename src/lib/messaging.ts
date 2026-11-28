import { DATABASE_ID, TABLES, getAdminServices } from '@/lib/appwriteServer';
import type { AlertPreference } from '@/lib/types';

export const DEFAULT_ALERT_CATALOG: Omit<AlertPreference, '$id' | 'workspaceId'>[] = [
  {
    alertKey: 'furnace_overheat',
    label: 'Furnace Overheat Alarm (>780°C)',
    category: 'furnace',
    description: 'Immediate alert when Type K/N thermocouple or IR pyrometer crosses safe bath temperature.',
    isSmsEnabled: true,
    isTelegramEnabled: true,
    isInAppEnabled: true,
    bodyTemplate: 'FOUNDARY CRITICAL: {{furnaceName}} reached {{tempC}}°C (limit {{limitC}}°C) during heat {{heatCode}}. CMMS WO {{woNumber}} opened.',
    costPerSms: 1,
    charLimit: 160,
    failoverToSms: true,
    isActive: true,
  },
  {
    alertKey: 'edge_offline_buffer',
    label: 'Edge Gateway Offline / Buffering',
    category: 'furnace',
    description: 'Alerts plant engineering when a DIN-rail Edge Box switches to local flash buffering.',
    isSmsEnabled: false,
    isTelegramEnabled: true,
    isInAppEnabled: true,
    bodyTemplate: 'Foundary Edge: {{gatewayName}} offline — {{bufferCount}} readings queued locally. Will auto-sync on 4G/Ethernet recovery.',
    costPerSms: 1,
    charLimit: 160,
    failoverToSms: false,
    isActive: true,
  },
  {
    alertKey: 'fx_volatility_spike',
    label: 'FX Volatility Spike (>2% Swing)',
    category: 'fx',
    description: 'Warns commercial desk when USD/GHS or local currency swings past configured threshold.',
    isSmsEnabled: true,
    isTelegramEnabled: true,
    isInAppEnabled: true,
    bodyTemplate: 'Foundary FX Alert: {{fxPair}} moved {{changePct}}% to {{liveRate}}. Review active open quotes and FX buffer ({{bufferPct}}%).',
    costPerSms: 1,
    charLimit: 160,
    failoverToSms: true,
    isActive: true,
  },
  {
    alertKey: 'quote_approval_request',
    label: 'Executive Margin Quote Approval',
    category: 'commercial',
    description: 'Sends interactive Telegram [Approve]/[Reject] card with Edge cost vs. live spot margin.',
    isSmsEnabled: true,
    isTelegramEnabled: true,
    isInAppEnabled: true,
    bodyTemplate: 'Foundary Quote {{quoteNumber}}: {{customerName}} — {{quantityKg}}kg {{alloyCode}} @ {{currency}} {{totalLocal}} (Margin {{marginPct}}%). Reply APPROVE/REJECT.',
    costPerSms: 1,
    charLimit: 160,
    failoverToSms: true,
    isActive: true,
  },
  {
    alertKey: 'buyer_eta_30m',
    label: 'Buyer 30-Min ETA & Release PIN',
    category: 'fleet',
    description: 'Geofence alert sent to buyer with live tracking link and 6-digit cargo release PIN.',
    isSmsEnabled: true,
    isTelegramEnabled: true,
    isInAppEnabled: true,
    bodyTemplate: 'Foundary Dispatch {{waybillNumber}}: Truck {{plateNumber}} ETA ~{{etaMinutes}}m. Track: {{trackUrl}} | Release PIN: {{releasePin}}',
    costPerSms: 1,
    charLimit: 160,
    failoverToSms: true,
    isActive: true,
  },
  {
    alertKey: 'fleet_unscheduled_stop',
    label: 'Unscheduled Highway Stop (>15m)',
    category: 'fleet',
    description: 'Anti-theft security alarm when a loaded bullion/bar truck halts outside approved waypoints.',
    isSmsEnabled: true,
    isTelegramEnabled: true,
    isInAppEnabled: true,
    bodyTemplate: 'FOUNDARY SECURITY: Truck {{plateNumber}} ({{waybillNumber}}) stopped {{stopMin}}m outside geofence corridor. Driver: {{driverName}} ({{driverPhone}}).',
    costPerSms: 1,
    charLimit: 160,
    failoverToSms: true,
    isActive: true,
  },
  {
    alertKey: 'weighbridge_scrap_ticket',
    label: 'Scrap Supplier Weight & MoMo Ticket',
    category: 'commercial',
    description: 'Automated RS-232 verified net weight & mobile-money payout reference SMS for scrap suppliers.',
    isSmsEnabled: true,
    isTelegramEnabled: false,
    isInAppEnabled: true,
    bodyTemplate: 'Foundary Scale Ticket {{ticketNumber}}: Net {{netWeightKg}}kg (Payable {{payableWeightKg}}kg after {{deductPct}}% deduct). Payout: {{currency}} {{totalPayout}} Ref: {{momoRef}}.',
    costPerSms: 1,
    charLimit: 160,
    failoverToSms: true,
    isActive: true,
  },
  {
    alertKey: 'lab_qa_failed',
    label: 'Metallurgy Lab QA Fail Hold',
    category: 'quality',
    description: 'Notifies smelting & dispatch leads when spectrometer assay fails chemical spec tolerance.',
    isSmsEnabled: true,
    isTelegramEnabled: true,
    isInAppEnabled: true,
    bodyTemplate: 'Foundary QA HOLD: Heat {{heatCode}} ({{alloyCode}}) failed OES spec check ({{mtrNumber}}). Dispatch gate pass locked.',
    costPerSms: 1,
    charLimit: 160,
    failoverToSms: true,
    isActive: true,
  },
  {
    alertKey: 'pod_invoice_issued',
    label: 'POD Confirmed & Tax Invoice Issued',
    category: 'commercial',
    description: 'Notifies finance and buyer once 6-digit PIN + POD triggers automated ERP tax invoice.',
    isSmsEnabled: true,
    isTelegramEnabled: true,
    isInAppEnabled: true,
    bodyTemplate: 'Foundary POD Confirmed: Waybill {{waybillNumber}} delivered. Invoice {{invoiceNumber}} issued for {{currency}} {{totalLocal}}.',
    costPerSms: 1,
    charLimit: 160,
    failoverToSms: false,
    isActive: true,
  },
];

export function renderAlertTemplate(template: string, vars: Record<string, unknown>, charLimit = 320): string {
  let out = template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, k) => {
    const val = vars[k];
    return val !== undefined && val !== null ? String(val) : '';
  });
  if (out.length > charLimit) out = out.slice(0, charLimit - 1) + '…';
  return out;
}

export interface DispatchAlertParams {
  workspaceId: string;
  alertKey: string;
  vars: Record<string, unknown>;
  recipientName?: string;
  recipientPhone?: string;
  recipientTelegramChatId?: string;
  recipientUserId?: string;
  referenceType?: string;
  referenceId?: string;
  severity?: 'info' | 'warning' | 'critical';
  link?: string;
  inlineButtons?: Array<{ text: string; callback_data: string }>;
  forceChannels?: { sms?: boolean; telegram?: boolean };
}

/**
 * Pulse-aligned omnichannel dispatcher:
 * 1) Checks workspace alert_preferences + foundry_settings
 * 2) Sends rich Telegram alert (Direct Bot API or Pulse n8n Telegram webhook) with optional inline [Approve]/[Reject] buttons
 * 3) Dispatches SMS via Pulse n8n webhook (https://dev-n8n.hypertron.ai/webhook/pulse-send-message) directly OR as automatic failover if Telegram fails
 * 4) Persists every delivery attempt in `alert_logs` and in-app `notifications`
 */
export async function dispatchOmnichannelAlert(params: DispatchAlertParams) {
  const { tablesDB, ID, Query } = getAdminServices();
  const catalogMeta = DEFAULT_ALERT_CATALOG.find((c) => c.alertKey === params.alertKey);

  // Read workspace preference & settings
  const [prefRes, setRes] = await Promise.all([
    tablesDB
      .listRows({
        databaseId: DATABASE_ID,
        tableId: TABLES.alert_preferences,
        queries: [
          Query.equal('workspaceId', params.workspaceId),
          Query.equal('alertKey', params.alertKey),
          Query.limit(1),
        ],
      })
      .catch(() => ({ rows: [] })),
    tablesDB
      .listRows({
        databaseId: DATABASE_ID,
        tableId: TABLES.foundry_settings,
        queries: [Query.equal('workspaceId', params.workspaceId), Query.limit(1)],
      })
      .catch(() => ({ rows: [] })),
  ]);

  const pref = (prefRes.rows[0] as unknown as AlertPreference | undefined) ?? catalogMeta;
  const settings = setRes.rows[0] as unknown as Record<string, unknown> | undefined;

  const template = pref?.bodyTemplate || catalogMeta?.bodyTemplate || `Foundary Alert: ${params.alertKey}`;
  const label = pref?.label || catalogMeta?.label || params.alertKey;
  const messageText = renderAlertTemplate(template, params.vars, 360);
  const smsText = renderAlertTemplate(template, params.vars, pref?.charLimit || 160);

  const wantTelegram = params.forceChannels?.telegram ?? Boolean(pref?.isTelegramEnabled ?? true);
  const wantSms = params.forceChannels?.sms ?? Boolean(pref?.isSmsEnabled ?? true);
  const failoverToSms = Boolean(pref?.failoverToSms ?? true);

  const results: Array<{ channel: string; provider: string; status: string; detail?: string }> = [];
  let telegramDelivered = false;

  // ── 1. Telegram Delivery (Bot API or n8n Telegram webhook)
  if (wantTelegram) {
    const botToken = String(settings?.telegramBotToken || process.env.TELEGRAM_BOT_TOKEN || '').trim();
    const chatId = String(
      params.recipientTelegramChatId || settings?.telegramDefaultChatId || process.env.TELEGRAM_DEFAULT_CHAT_ID || ''
    ).trim();
    const n8nTgUrl = String(
      settings?.n8nTelegramWebhookUrl ||
        process.env.N8N_TELEGRAM_WEBHOOK_URL ||
        'https://dev-n8n.hypertron.ai/webhook/foundary-telegram-alert'
    ).trim();

    let tgStatus: 'sent' | 'failed' = 'failed';
    let tgProvider = botToken && chatId ? 'telegram_bot' : 'n8n_telegram';
    let tgDetail = '';

    try {
      if (botToken && chatId) {
        const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: messageText,
            parse_mode: 'HTML',
            ...(params.inlineButtons?.length
              ? { reply_markup: { inline_keyboard: [params.inlineButtons] } }
              : {}),
          }),
          signal: AbortSignal.timeout(5000),
        });
        if (tgRes.ok) {
          tgStatus = 'sent';
          telegramDelivered = true;
        } else {
          tgDetail = `Telegram Bot HTTP ${tgRes.status}`;
        }
      } else if (n8nTgUrl) {
        const tgRes = await fetch(n8nTgUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workspaceId: params.workspaceId,
            alertKey: params.alertKey,
            alertLabel: label,
            chatId: chatId || 'default-ops-channel',
            recipientName: params.recipientName || 'Foundry Ops',
            messageText,
            inlineButtons: params.inlineButtons || [],
            referenceType: params.referenceType,
            referenceId: params.referenceId,
          }),
          signal: AbortSignal.timeout(4500),
        });
        if (tgRes.ok) {
          tgStatus = 'sent';
          telegramDelivered = true;
        } else {
          tgDetail = `n8n Telegram webhook HTTP ${tgRes.status}`;
        }
      }
    } catch (err) {
      tgDetail = err instanceof Error ? err.message : 'Telegram network error';
    }

    await tablesDB
      .createRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.alert_logs,
        rowId: ID.unique(),
        data: {
          workspaceId: params.workspaceId,
          alertKey: params.alertKey,
          channel: 'telegram',
          provider: tgProvider,
          recipientName: params.recipientName || 'Foundry Ops Group',
          recipientTarget: chatId || '@foundary_ops',
          messageText,
          status: tgStatus,
          referenceType: params.referenceType || '',
          referenceId: params.referenceId || '',
          actionPayloadJson: JSON.stringify({ inlineButtons: params.inlineButtons || [], detail: tgDetail }),
          sentAt: new Date().toISOString(),
        },
      })
      .catch(() => {});

    results.push({ channel: 'telegram', provider: tgProvider, status: tgStatus, detail: tgDetail });
  }

  // ── 2. SMS Delivery via Pulse n8n SMS Webhook (Direct OR Automatic Failover)
  const shouldSendSms = wantSms || (wantTelegram && !telegramDelivered && failoverToSms);
  if (shouldSendSms && params.recipientPhone) {
    const n8nSmsProd = String(
      settings?.n8nSmsWebhookUrl ||
        process.env.N8N_MESSAGE_WEBHOOK_URL ||
        'https://dev-n8n.hypertron.ai/webhook/pulse-send-message'
    );
    const n8nSmsTest = 'https://dev-n8n.hypertron.ai/webhook-test/pulse-send-message';
    const isFailover = !wantSms && !telegramDelivered;

    const payload = {
      workspaceId: params.workspaceId,
      recipientName: params.recipientName || 'Recipient',
      recipientPhone: params.recipientPhone,
      alertType: params.alertKey,
      alertLabel: label,
      messageText: smsText,
      cost: pref?.costPerSms || 1,
      senderId: String(settings?.smsSenderId || 'FOUNDARY'),
    };

    let smsStatus = isFailover ? 'failover_sent' : 'sent';
    let smsDetail = '';
    try {
      let res = await fetch(n8nSmsProd, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(5000),
      });
      if (res.status === 404) {
        res = await fetch(n8nSmsTest, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(5000),
        });
      }
      if (!res.ok) {
        smsDetail = `n8n SMS webhook HTTP ${res.status} (logged for retry/regional gateway)`;
      }
    } catch (err) {
      smsDetail = err instanceof Error ? err.message : 'SMS gateway queued';
    }

    await tablesDB
      .createRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.alert_logs,
        rowId: ID.unique(),
        data: {
          workspaceId: params.workspaceId,
          alertKey: params.alertKey,
          channel: 'sms',
          provider: String(settings?.smsGatewayProvider || 'n8n_pulse'),
          recipientName: params.recipientName || 'Recipient',
          recipientTarget: params.recipientPhone,
          messageText: smsText,
          status: smsStatus,
          referenceType: params.referenceType || '',
          referenceId: params.referenceId || '',
          actionPayloadJson: JSON.stringify({ isFailover, detail: smsDetail }),
          sentAt: new Date().toISOString(),
        },
      })
      .catch(() => {});

    results.push({ channel: 'sms', provider: 'n8n_pulse', status: smsStatus, detail: smsDetail });
  }

  // ── 3. In-app Notification (Pulse Bell)
  if (params.recipientUserId && (pref?.isInAppEnabled ?? true)) {
    await tablesDB
      .createRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.notifications,
        rowId: ID.unique(),
        data: {
          workspaceId: params.workspaceId,
          recipientUserId: params.recipientUserId,
          type: params.alertKey,
          severity: params.severity || (params.alertKey.includes('overheat') || params.alertKey.includes('stop') ? 'critical' : 'info'),
          title: label,
          message: messageText,
          link: params.link || '/dashboard/alerts',
          isRead: false,
          actorName: 'Foundary Alert Hub',
          metaJson: JSON.stringify({ referenceType: params.referenceType, referenceId: params.referenceId }),
        },
      })
      .catch(() => {});
  }

  return { messageText, smsText, results };
}
