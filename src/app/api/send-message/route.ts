import { NextRequest, NextResponse } from 'next/server';
import { dispatchOmnichannelAlert } from '@/lib/messaging';

/**
 * Pulse-compatible SMS & Message Dispatch Route
 * Mirrors pulse/src/app/api/send-message/route.ts (dispatches via n8n pulse-send-message + Telegram failover).
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      workspaceId,
      recipientName,
      recipientPhone,
      recipientTelegramChatId,
      alertType,
      messageText,
      vars,
    } = body;

    if (!recipientPhone && !recipientTelegramChatId) {
      return NextResponse.json({ skipped: true, reason: 'Recipient has no phone or Telegram chat ID' });
    }

    if (workspaceId && alertType) {
      const result = await dispatchOmnichannelAlert({
        workspaceId,
        alertKey: alertType,
        vars: vars || {},
        recipientName,
        recipientPhone,
        recipientTelegramChatId,
      });
      return NextResponse.json({ ok: true, ...result });
    }

    // Direct Pulse n8n SMS webhook pass-through
    const N8N_PROD_URL = process.env.N8N_MESSAGE_WEBHOOK_URL || 'https://dev-n8n.hypertron.ai/webhook/pulse-send-message';
    const N8N_TEST_URL = 'https://dev-n8n.hypertron.ai/webhook-test/pulse-send-message';
    const payload = {
      workspaceId: workspaceId || 'foundary',
      recipientName: recipientName || 'Operator',
      recipientPhone,
      alertType: alertType || 'custom',
      alertLabel: 'Foundary Alert',
      messageText: messageText || 'Foundary Operational Alert',
      cost: 1,
    };

    let res = await fetch(N8N_PROD_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.status === 404) {
      res = await fetch(N8N_TEST_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    }
    const data = await res.json().catch(() => ({}));
    return NextResponse.json({ ok: res.ok, status: res.status, data });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'SMS dispatch error' }, { status: 500 });
  }
}
