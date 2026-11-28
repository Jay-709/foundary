'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageSquare, Send, Search, CheckCircle2, XCircle, Terminal, Radio } from 'lucide-react';
import { useSession } from '@/components/SessionProvider';
import { useNotifications } from '@/components/notifications/NotificationsProvider';
import { apiGet, apiPatch, apiPost } from '@/lib/apiClient';
import { timeAgo } from '@/lib/avatarColor';
import type { AlertLog, AlertPreference } from '@/lib/types';

function CompactSwitch({
  checked,
  onChange,
  activeColor = 'bg-emerald-500',
  title,
}: {
  checked: boolean;
  onChange: () => void;
  activeColor?: string;
  title: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      title={title}
      onClick={onChange}
      className={`relative inline-flex h-4 w-7 shrink-0 cursor-pointer rounded-full transition-colors ${
        checked ? activeColor : 'bg-muted-foreground/30'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow-sm mt-[2px] transition-transform ${
          checked ? 'translate-x-3.5' : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}

/**
 * Ported directly from Pulse's SMS + Telegram Alert Matrix (`EmailNotificationsTab.tsx`),
 * extended with live SMS failover audit log, interactive Telegram [Approve]/[Reject] actions,
 * and /spot + /track command runner.
 */
export function AlertsHubView() {
  const { workspace } = useSession();
  const { pushToast } = useNotifications();
  const [prefs, setPrefs] = useState<AlertPreference[]>([]);
  const [logs, setLogs] = useState<AlertLog[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'sms' | 'telegram'>('all');
  const [testPhone, setTestPhone] = useState('+233244000101');
  const [testKey, setTestKey] = useState('furnace_overheat');
  const [botCmd, setBotCmd] = useState('/spot');
  const [botReply, setBotReply] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    if (!workspace?.$id) return;
    const res = await apiGet<{ preferences: AlertPreference[]; logs: AlertLog[] }>(
      `/api/alerts?workspaceId=${encodeURIComponent(workspace.$id)}`
    );
    setPrefs(res.preferences || []);
    setLogs(res.logs || []);
  }, [workspace?.$id]);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = async (row: AlertPreference, field: 'isSmsEnabled' | 'isTelegramEnabled' | 'failoverToSms') => {
    if (!workspace?.$id || !row.$id) return;
    const next = !row[field];
    setPrefs((prev) => prev.map((p) => (p.$id === row.$id ? { ...p, [field]: next } : p)));
    await apiPatch('/api/alerts', { workspaceId: workspace.$id, id: row.$id, [field]: next });
  };

  const toggleAll = async (field: 'isSmsEnabled' | 'isTelegramEnabled', on: boolean) => {
    if (!workspace?.$id) return;
    setPrefs((prev) => prev.map((p) => ({ ...p, [field]: on })));
    await Promise.all(
      prefs
        .filter((p) => p.$id && p[field] !== on)
        .map((p) => apiPatch('/api/alerts', { workspaceId: workspace.$id, id: p.$id, [field]: on }))
    );
  };

  const sendTest = async () => {
    if (!workspace?.$id) return;
    setSending(true);
    try {
      await apiPost('/api/alerts', {
        workspaceId: workspace.$id,
        alertKey: testKey,
        recipientPhone: testPhone,
      });
      pushToast({ title: 'Omnichannel Alert Dispatched', message: 'Routed via Pulse n8n SMS & Telegram engine.', tone: 'success' });
      load();
    } finally {
      setSending(false);
    }
  };

  const runBotCommand = async (cmd: string) => {
    const res = await fetch('/api/telegram/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: { text: cmd } }),
    });
    const d = await res.json();
    setBotReply(d.reply || JSON.stringify(d));
  };

  const handleInlineAction = async (log: AlertLog, callbackData: string) => {
    if (!workspace?.$id) return;
    await apiPost('/api/alerts', {
      workspaceId: workspace.$id,
      action: 'telegram_callback',
      callbackData,
      logId: log.$id,
    });
    pushToast({ title: 'Telegram Inline Decision Applied', message: callbackData, tone: 'success' });
    load();
  };

  const visiblePrefs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return prefs.filter((p) => {
      if (filter === 'sms' && !p.isSmsEnabled) return false;
      if (filter === 'telegram' && !p.isTelegramEnabled) return false;
      if (!q) return true;
      return p.label.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
    });
  }, [prefs, filter, search]);

  const smsActiveCount = prefs.filter((p) => p.isSmsEnabled).length;
  const tgActiveCount = prefs.filter((p) => p.isTelegramEnabled).length;
  const smsAllOn = prefs.length > 0 && smsActiveCount === prefs.length;
  const tgAllOn = prefs.length > 0 && tgActiveCount === prefs.length;

  return (
    <div className="space-y-5">
      {/* Pulse-Identical Channel Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl border border-border bg-card flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-emerald-500" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-foreground">Pulse SMS Delivery &amp; Failover</h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                  {smsActiveCount} / {prefs.length} Active
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                n8n Pulse SMS Webhook + West Africa Hubtel/Arkesel/Twilio 2G failover
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 pl-3 border-l border-border">
            <span className="text-xs font-medium text-foreground">All</span>
            <CompactSwitch checked={smsAllOn} onChange={() => toggleAll('isSmsEnabled', !smsAllOn)} activeColor="bg-emerald-500" title="Toggle all SMS" />
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border bg-card flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center">
              <Send className="w-5 h-5 text-sky-500" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-foreground">Telegram Bot &amp; Inline Approvals</h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                  {tgActiveCount} / {prefs.length} Active
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Rich cards with [Approve]/[Reject] margin buttons, /spot &amp; /track commands
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 pl-3 border-l border-border">
            <span className="text-xs font-medium text-foreground">All</span>
            <CompactSwitch checked={tgAllOn} onChange={() => toggleAll('isTelegramEnabled', !tgAllOn)} activeColor="bg-sky-500" title="Toggle all Telegram" />
          </div>
        </div>
      </div>

      {/* Pulse Alert Routing Matrix */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="p-3.5 border-b border-border flex flex-wrap items-center justify-between gap-3 bg-muted/20">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search foundry alert rule..."
              className="w-full h-8 pl-8 pr-3 rounded-lg border border-border bg-background text-xs"
            />
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            {(['all', 'sms', 'telegram'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-2.5 py-1 rounded-md font-semibold ${
                  filter === f ? 'gradient-primary' : 'bg-foreground/5 text-muted-foreground'
                }`}
              >
                {f === 'all' ? `All (${prefs.length})` : f === 'sms' ? `SMS On (${smsActiveCount})` : `Telegram On (${tgActiveCount})`}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-[10px] uppercase text-muted-foreground bg-muted/20">
                <th className="text-left px-4 py-2.5">Alert Event</th>
                <th className="text-left px-4 py-2.5">Category</th>
                <th className="text-center px-4 py-2.5">SMS</th>
                <th className="text-center px-4 py-2.5">Telegram</th>
                <th className="text-center px-4 py-2.5">Auto SMS Failover</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {visiblePrefs.map((row) => (
                <tr key={row.$id || row.alertKey} className="hover:bg-foreground/[0.02]">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-foreground">{row.label}</div>
                    <div className="text-[11px] text-muted-foreground">{row.description}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded bg-muted text-[10px] font-bold uppercase text-muted-foreground">{row.category}</span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <CompactSwitch checked={row.isSmsEnabled} onChange={() => toggle(row, 'isSmsEnabled')} activeColor="bg-emerald-500" title="SMS" />
                  </td>
                  <td className="px-4 py-3 text-center">
                    <CompactSwitch checked={row.isTelegramEnabled} onChange={() => toggle(row, 'isTelegramEnabled')} activeColor="bg-sky-500" title="Telegram" />
                  </td>
                  <td className="px-4 py-3 text-center">
                    <CompactSwitch checked={row.failoverToSms} onChange={() => toggle(row, 'failoverToSms')} activeColor="bg-primary" title="Auto Failover" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom: Test Dispatcher + Telegram Bot Console + Live Delivery Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <h3 className="text-sm font-bold text-foreground inline-flex items-center gap-2">
            <Radio className="w-4 h-4 text-primary" /> Dispatch Test Alert &amp; Telegram Bot Console
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <select value={testKey} onChange={(e) => setTestKey(e.target.value)} className="h-9 px-3 rounded-lg border border-border bg-background">
              {prefs.map((p) => <option key={p.alertKey} value={p.alertKey}>{p.label}</option>)}
            </select>
            <input value={testPhone} onChange={(e) => setTestPhone(e.target.value)} placeholder="+233..." className="h-9 px-3 rounded-lg border border-border bg-background" />
          </div>
          <button onClick={sendTest} disabled={sending} className="w-full h-9 rounded-xl gradient-primary text-xs font-semibold">
            {sending ? 'Dispatching...' : 'Send Live SMS + Telegram Alert'}
          </button>

          <div className="pt-3 border-t border-border space-y-2">
            <div className="text-xs font-bold text-foreground inline-flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-sky-500" /> Interactive Telegram Bot Command Tester
            </div>
            <div className="flex gap-2">
              <input value={botCmd} onChange={(e) => setBotCmd(e.target.value)} className="flex-1 h-9 px-3 rounded-lg border border-border bg-background font-mono text-xs" />
              <button onClick={() => runBotCommand('/spot')} className="px-3 h-9 rounded-lg border border-border text-xs font-semibold">/spot</button>
              <button onClick={() => runBotCommand('/track')} className="px-3 h-9 rounded-lg border border-border text-xs font-semibold">/track</button>
              <button onClick={() => runBotCommand(botCmd)} className="px-3 h-9 rounded-lg bg-sky-600 text-white text-xs font-semibold">Run</button>
            </div>
            {botReply && (
              <pre className="p-3 rounded-xl bg-slate-950 text-sky-200 text-[11px] font-mono whitespace-pre-wrap">{botReply}</pre>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-foreground">Live Delivery &amp; Failover Audit Log</h3>
          <div className="space-y-2.5 max-h-80 overflow-y-auto scrollbar-visible">
            {logs.map((l) => {
              let buttons: Array<{ text: string; callback_data: string }> = [];
              try {
                const parsed = JSON.parse(l.actionPayloadJson || '{}');
                buttons = parsed.inlineButtons || [];
              } catch {
                buttons = [];
              }
              return (
                <div key={l.$id} className="p-3 rounded-xl border border-border bg-background space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${l.channel === 'telegram' ? 'bg-sky-500/15 text-sky-600' : 'bg-emerald-500/15 text-emerald-600'}`}>
                        {l.channel}
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">{l.provider} · {l.status}</span>
                    </div>
                    <span className="text-[10px] text-muted-foreground">{timeAgo(l.sentAt)}</span>
                  </div>
                  <p className="text-foreground">{l.messageText}</p>
                  {buttons.length > 0 && l.status === 'sent' && (
                    <div className="flex gap-2 pt-1">
                      {buttons.map((b) => (
                        <button
                          key={b.callback_data}
                          onClick={() => handleInlineAction(l, b.callback_data)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 ${
                            b.callback_data.startsWith('approve')
                              ? 'bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/25'
                              : 'bg-red-500/15 text-red-500 hover:bg-red-500/25'
                          }`}
                        >
                          {b.callback_data.startsWith('approve') ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          {b.text}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
