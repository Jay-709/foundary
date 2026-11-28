'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Save, KeyRound, Radio } from 'lucide-react';
import { useSession } from '@/components/SessionProvider';
import { useNotifications } from '@/components/notifications/NotificationsProvider';
import { apiGet, apiPatch } from '@/lib/apiClient';
import type { FoundrySettings } from '@/lib/types';

export function SettingsView() {
  const { workspace } = useSession();
  const { pushToast } = useNotifications();
  const [form, setForm] = useState<Partial<FoundrySettings>>({
    baseCurrency: 'GHS',
    fxBufferPct: 2.5,
    fxSpikeAlertPct: 2.0,
    furnaceOverheatTempC: 780,
    unscheduledStopMin: 15,
    defaultQuoteLockHours: 24,
    smsGatewayProvider: 'n8n-pulse-hubtel',
    smsSenderId: 'FOUNDARY',
    n8nSmsWebhookUrl: 'https://dev-n8n.hypertron.ai/webhook/pulse-send-message',
    n8nTelegramWebhookUrl: 'https://dev-n8n.hypertron.ai/webhook/foundary-telegram-alert',
    mqttBrokerUrl: 'mqtts://broker.foundary.hypertron.ai:8883',
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!workspace?.$id) return;
    const res = await apiGet<{ settings: FoundrySettings | null }>(`/api/settings?workspaceId=${encodeURIComponent(workspace.$id)}`);
    if (res.settings) setForm(res.settings);
  }, [workspace?.$id]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace?.$id) return;
    setSaving(true);
    try {
      await apiPatch('/api/settings', { workspaceId: workspace.$id, ...form });
      pushToast({ title: 'Foundry Settings Saved', message: 'FX buffer, safety thresholds & webhooks updated.', tone: 'success' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="max-w-3xl space-y-5 text-xs">
      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <h3 className="text-sm font-bold text-foreground">Commercial FX &amp; Safety Thresholds</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-muted-foreground mb-1">Base Currency</label>
            <select value={form.baseCurrency || 'GHS'} onChange={(e) => setForm({ ...form, baseCurrency: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-border bg-background">
              <option value="GHS">GHS</option><option value="NGN">NGN</option><option value="INR">INR</option><option value="EUR">EUR</option><option value="USD">USD</option>
            </select>
          </div>
          <div>
            <label className="block text-muted-foreground mb-1">FX Spread Buffer (%)</label>
            <input type="number" step="0.1" value={form.fxBufferPct ?? 2.5} onChange={(e) => setForm({ ...form, fxBufferPct: Number(e.target.value) })} className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
          </div>
          <div>
            <label className="block text-muted-foreground mb-1">FX Spike Alert (%)</label>
            <input type="number" step="0.1" value={form.fxSpikeAlertPct ?? 2.0} onChange={(e) => setForm({ ...form, fxSpikeAlertPct: Number(e.target.value) })} className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
          </div>
          <div>
            <label className="block text-muted-foreground mb-1">Furnace Overheat Limit (°C)</label>
            <input type="number" value={form.furnaceOverheatTempC ?? 780} onChange={(e) => setForm({ ...form, furnaceOverheatTempC: Number(e.target.value) })} className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
          </div>
          <div>
            <label className="block text-muted-foreground mb-1">Unscheduled Stop Alert (min)</label>
            <input type="number" value={form.unscheduledStopMin ?? 15} onChange={(e) => setForm({ ...form, unscheduledStopMin: Number(e.target.value) })} className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
          </div>
          <div>
            <label className="block text-muted-foreground mb-1">Default Quote Lock (hrs)</label>
            <input type="number" value={form.defaultQuoteLockHours ?? 24} onChange={(e) => setForm({ ...form, defaultQuoteLockHours: Number(e.target.value) })} className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <h3 className="text-sm font-bold text-foreground inline-flex items-center gap-2">
          <Radio className="w-4 h-4 text-primary" /> Pulse SMS, Telegram &amp; Edge IoT Integrations
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-muted-foreground mb-1">Pulse n8n SMS Webhook</label>
            <input value={form.n8nSmsWebhookUrl || ''} onChange={(e) => setForm({ ...form, n8nSmsWebhookUrl: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-border bg-background font-mono" />
          </div>
          <div>
            <label className="block text-muted-foreground mb-1">n8n Telegram Webhook</label>
            <input value={form.n8nTelegramWebhookUrl || ''} onChange={(e) => setForm({ ...form, n8nTelegramWebhookUrl: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-border bg-background font-mono" />
          </div>
          <div>
            <label className="block text-muted-foreground mb-1">Telegram Bot Token (Optional Direct)</label>
            <input type="password" value={form.telegramBotToken || ''} onChange={(e) => setForm({ ...form, telegramBotToken: e.target.value })} placeholder="123456:ABC..." className="w-full h-9 px-3 rounded-lg border border-border bg-background font-mono" />
          </div>
          <div>
            <label className="block text-muted-foreground mb-1">Default Telegram Ops Chat ID</label>
            <input value={form.telegramDefaultChatId || ''} onChange={(e) => setForm({ ...form, telegramDefaultChatId: e.target.value })} placeholder="-1001234567890" className="w-full h-9 px-3 rounded-lg border border-border bg-background font-mono" />
          </div>
          <div>
            <label className="block text-muted-foreground mb-1">MQTT-TLS Broker URL</label>
            <input value={form.mqttBrokerUrl || ''} onChange={(e) => setForm({ ...form, mqttBrokerUrl: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-border bg-background font-mono" />
          </div>
          <div>
            <label className="block text-muted-foreground mb-1 inline-flex items-center gap-1"><KeyRound className="w-3 h-3" /> DIN-Rail Edge API Key</label>
            <input value={form.edgeApiKey || ''} readOnly className="w-full h-9 px-3 rounded-lg border border-border bg-muted font-mono text-muted-foreground" />
          </div>
        </div>
      </div>

      <button type="submit" disabled={saving} className="px-6 h-10 rounded-xl gradient-primary font-semibold inline-flex items-center gap-2">
        <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Workspace Configuration'}
      </button>
    </form>
  );
}
