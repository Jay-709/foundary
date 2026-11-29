'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Lock,
  Unlock,
  Clock,
  Plus,
  CheckCircle2,
  XCircle,
  Users,
  TrendingUp,
  ShieldAlert,
  DollarSign,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useSession } from '@/components/SessionProvider';
import { useNotifications } from '@/components/notifications/NotificationsProvider';
import { apiGet, apiPatch, apiPost } from '@/lib/apiClient';
import { SlidePanel } from '@/components/ui/SlidePanel';
import type { Customer, Quote } from '@/lib/types';

function remainingLock(expiresAt?: string): string {
  if (!expiresAt) return '24h lock';
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return 'EXPIRED';
  const hrs = Math.floor(ms / 3600_000);
  const mins = Math.floor((ms % 3600_000) / 60_000);
  return `${hrs}h ${mins}m left`;
}

export function CrmQuotesView() {
  const { workspace } = useSession();
  const { pushToast } = useNotifications();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [openQuote, setOpenQuote] = useState(false);
  const [openCust, setOpenCust] = useState(false);

  const [qForm, setQForm] = useState({ customerId: '', alloyCode: 'AL-6063', metalType: 'Aluminum', productForm: 'Billet', quantityKg: 4000, currency: 'GHS', lockHours: 24 });
  const [cForm, setCForm] = useState({ companyName: '', contactName: '', phone: '+23324', email: '', city: 'Accra', currency: 'GHS', creditLimitUsd: 75000, preferredAlloys: 'AL-6063', toleranceNotes: '' });

  const load = useCallback(async () => {
    if (!workspace?.$id) return;
    const res = await apiGet<{ customers: Customer[]; quotes: Quote[] }>(`/api/crm?workspaceId=${encodeURIComponent(workspace.$id)}`);
    setCustomers(res.customers || []);
    setQuotes(res.quotes || []);
  }, [workspace?.$id]);

  useEffect(() => {
    load();
  }, [load]);

  const metrics = useMemo(() => {
    const pipelineUsd = quotes.reduce((s, q) => s + Number(q.totalUsd || 0), 0);
    const avgMargin = quotes.length
      ? quotes.reduce((s, q) => s + Number(q.marginPct || 0), 0) / quotes.length
      : 0;
    const totalLimit = customers.reduce((s, c) => s + Number(c.creditLimitUsd || 0), 0);
    const totalBalance = customers.reduce((s, c) => s + Number(c.currentBalanceUsd || 0), 0);
    const creditUtilPct = totalLimit > 0 ? Math.round((totalBalance / totalLimit) * 100) : 0;
    const lockedCount = customers.filter((c) => c.creditLocked).length;
    return { pipelineUsd, avgMargin, creditUtilPct, lockedCount };
  }, [customers, quotes]);

  const pipelineChartData = useMemo(() => {
    const byBuyer = new Map<string, { name: string; usd: number; marginPct: number }>();
    for (const q of quotes) {
      const key = (q.customerName || 'Buyer').split(' ').slice(0, 2).join(' ');
      const prev = byBuyer.get(key);
      byBuyer.set(key, {
        name: key,
        usd: Math.round((prev?.usd || 0) + Number(q.totalUsd || 0)),
        marginPct: Number(q.marginPct || 0),
      });
    }
    const list = Array.from(byBuyer.values());
    return list.length ? list : [{ name: 'No Quotes', usd: 0, marginPct: 0 }];
  }, [quotes]);

  const toggleCreditLock = async (c: Customer) => {
    if (!workspace?.$id) return;
    await apiPatch('/api/crm', { workspaceId: workspace.$id, kind: 'customer_lock', id: c.$id, creditLocked: !c.creditLocked });
    pushToast({ title: `${c.companyName} credit ${!c.creditLocked ? 'LOCKED' : 'unlocked'}`, tone: !c.creditLocked ? 'warning' : 'success' });
    load();
  };

  const updateQuoteStatus = async (q: Quote, status: string) => {
    if (!workspace?.$id) return;
    await apiPatch('/api/crm', { workspaceId: workspace.$id, id: q.$id, status });
    pushToast({ title: `${q.quoteNumber} marked ${status.toUpperCase()}`, tone: 'success' });
    load();
  };

  const createQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace?.$id) return;
    try {
      const res = await apiPost<{ quote: Quote }>('/api/crm', {
        workspaceId: workspace.$id,
        ...qForm,
        customerId: qForm.customerId || customers[0]?.$id || '',
      });
      pushToast({
        title: `FX-Locked Quote ${res.quote.quoteNumber} Created`,
        message: `Telegram [Approve]/[Reject] card + SMS sent (Margin ${res.quote.marginPct}%).`,
        tone: 'success',
      });
      setOpenQuote(false);
      load();
    } catch (err) {
      pushToast({ title: 'Quote Blocked', message: err instanceof Error ? err.message : '', tone: 'error' });
    }
  };

  const createCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace?.$id) return;
    await apiPost('/api/crm', { workspaceId: workspace.$id, kind: 'customer', ...cForm });
    pushToast({ title: 'Buyer Account Created', tone: 'success' });
    setOpenCust(false);
    setCForm({ companyName: '', contactName: '', phone: '+23324', email: '', city: 'Accra', currency: 'GHS', creditLimitUsd: 75000, preferredAlloys: 'AL-6063', toleranceNotes: '' });
    load();
  };

  return (
    <div className="space-y-5">
      {/* CRM Header Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-muted-foreground">
          <strong className="text-foreground">CRM — Customer Relationship Management:</strong> Metal buyer accounts, alloy chemical tolerances, credit guardrails, 24h FX-locked quotes &amp; Telegram approval.
        </div>
        <div className="flex gap-2">
          <button onClick={() => setOpenCust(true)} className="px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold transition-colors">
            + Buyer Account
          </button>
          <button onClick={() => setOpenQuote(true)} className="px-4 py-2 rounded-xl gradient-primary text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm shadow-primary/20">
            <Plus className="w-3.5 h-3.5" /> New FX-Locked Quote
          </button>
        </div>
      </div>

      {/* CRM Executive KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Active Metal Buyers', value: String(customers.length), sub: `${metrics.lockedCount} credit locked`, icon: Users, accent: 'text-primary bg-primary/10' },
          { label: 'FX-Locked Pipeline', value: `$${Math.round(metrics.pipelineUsd).toLocaleString()}`, sub: `${quotes.length} commodity-indexed quotes`, icon: DollarSign, accent: 'text-emerald-600 bg-emerald-500/10' },
          { label: 'Avg Margin vs Edge', value: `${metrics.avgMargin.toFixed(1)}%`, sub: 'Compared against CT/scrap batch cost', icon: TrendingUp, accent: 'text-telemetry bg-telemetry/10' },
          { label: 'Portfolio Credit Used', value: `${metrics.creditUtilPct}%`, sub: 'Auto-blocks quotes over limit', icon: ShieldAlert, accent: 'text-amber-600 bg-amber-500/10' },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rounded-2xl border border-border bg-card p-4 flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold text-muted-foreground">{k.label}</div>
                <div className="text-2xl font-extrabold font-mono text-foreground mt-1">{k.value}</div>
                <div className="text-[11px] text-muted-foreground mt-0.5">{k.sub}</div>
              </div>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${k.accent}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
          );
        })}
      </div>

      {/* CRM Visual Graphics: Pipeline Chart + Credit Utilization Gauges */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 rounded-2xl border border-border bg-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-foreground">Quote Pipeline Value by Buyer (USD)</h2>
              <p className="text-[11px] text-muted-foreground">Live commodity-indexed quote exposure across regional foundries &amp; distributors</p>
            </div>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipelineChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="usd" name="Quote Value (USD)" fill="#EF233C" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-2 rounded-2xl border border-border bg-card p-5 space-y-3">
          <div>
            <h2 className="text-sm font-bold text-foreground">Buyer Credit Utilization Meters</h2>
            <p className="text-[11px] text-muted-foreground">Live balance vs credit ceiling with instant lock toggle</p>
          </div>
          <div className="space-y-3 max-h-52 overflow-y-auto scrollbar-visible pr-1">
            {customers.map((c) => {
              const pct = c.creditLimitUsd > 0 ? Math.min(100, Math.round((c.currentBalanceUsd / c.creditLimitUsd) * 100)) : 0;
              return (
                <div key={c.$id} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground truncate">{c.companyName}</span>
                    <span className={`font-mono text-[11px] font-bold ${c.creditLocked || pct >= 85 ? 'text-red-500' : 'text-emerald-600'}`}>
                      {pct}% · ${c.currentBalanceUsd.toLocaleString()}/${c.creditLimitUsd.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        c.creditLocked ? 'bg-red-500' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.max(5, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {customers.length === 0 && (
              <div className="text-xs text-muted-foreground py-8 text-center">Add a buyer account to track credit exposure.</div>
            )}
          </div>
        </div>
      </div>

      {/* Quotes Table */}
      <div className="rounded-2xl border border-border bg-card overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-border text-sm font-bold text-foreground flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-primary" /> Commodity-Indexed Quotes ({quotes.length})
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/30 text-[10px] uppercase text-muted-foreground">
              <th className="text-left px-4 py-2.5">Quote / Buyer</th>
              <th className="text-left px-4 py-2.5">Alloy &amp; Qty</th>
              <th className="text-right px-4 py-2.5">FX Lock Rate</th>
              <th className="text-right px-4 py-2.5">Total Quote</th>
              <th className="text-right px-4 py-2.5">Margin vs Edge</th>
              <th className="text-left px-4 py-2.5">Expiry Countdown</th>
              <th className="text-right px-4 py-2.5">Decision</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {quotes.map((q) => (
              <tr key={q.$id}>
                <td className="px-4 py-3">
                  <div className="font-mono font-bold text-primary">{q.quoteNumber}</div>
                  <div className="font-semibold text-foreground">{q.customerName}</div>
                </td>
                <td className="px-4 py-3">
                  <div className="font-semibold">{q.alloyCode} ({q.productForm})</div>
                  <div className="text-muted-foreground">{q.quantityKg.toLocaleString()} kg · MTR Attached</div>
                </td>
                <td className="px-4 py-3 text-right font-mono">
                  <div>{q.fxPair} {q.fxRate}</div>
                  <div className="text-[10px] text-amber-600">+{q.fxBufferPct}% buffer</div>
                </td>
                <td className="px-4 py-3 text-right font-mono">
                  <div className="font-bold text-foreground">{q.currency} {q.totalLocal.toLocaleString()}</div>
                  <div className="text-[10px] text-muted-foreground">≈ ${q.totalUsd.toLocaleString()}</div>
                </td>
                <td className="px-4 py-3 text-right font-mono font-bold text-emerald-600">{q.marginPct}%</td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 font-semibold">
                    <Clock className="w-3 h-3" /> {remainingLock(q.expiresAt)}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  {q.status === 'pending_approval' ? (
                    <div className="inline-flex gap-1.5">
                      <button onClick={() => updateQuoteStatus(q, 'accepted')} className="px-2 py-1 rounded bg-emerald-500/15 text-emerald-600 font-semibold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Approve
                      </button>
                      <button onClick={() => updateQuoteStatus(q, 'rejected')} className="px-2 py-1 rounded bg-red-500/15 text-red-500 font-semibold inline-flex items-center gap-1">
                        <XCircle className="w-3 h-3" /> Reject
                      </button>
                    </div>
                  ) : (
                    <span className="uppercase text-[10px] font-bold text-muted-foreground">{q.status}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Buyer Accounts & Credit Locks */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {customers.map((c) => (
          <div key={c.$id} className="rounded-2xl border border-border bg-card p-5 space-y-2.5 text-xs">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-bold text-foreground">{c.companyName}</h3>
                <div className="text-muted-foreground">{c.contactName} · {c.city}, {c.country} · {c.phone}</div>
              </div>
              <button
                onClick={() => toggleCreditLock(c)}
                className={`px-2.5 py-1 rounded-lg font-semibold inline-flex items-center gap-1 ${
                  c.creditLocked ? 'bg-red-500/15 text-red-500' : 'bg-emerald-500/15 text-emerald-600'
                }`}
              >
                {c.creditLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                {c.creditLocked ? 'Credit Locked' : 'Active Credit'}
              </button>
            </div>
            <div className="text-muted-foreground">{c.toleranceNotes || `Preferred alloys: ${c.preferredAlloys || 'AL-6063'}`}</div>
            <div className="flex justify-between pt-2 border-t border-border/60 font-mono">
              <span>Limit: ${c.creditLimitUsd.toLocaleString()}</span>
              <span>Balance: ${c.currentBalanceUsd.toLocaleString()}</span>
              <span>Currency: {c.currency}</span>
            </div>
          </div>
        ))}
      </div>

      <SlidePanel open={openQuote} onClose={() => setOpenQuote(false)} title="Create Commodity-Indexed FX-Locked Quote">
        <form onSubmit={createQuote} className="space-y-3 text-xs">
          <select value={qForm.customerId} onChange={(e) => setQForm({ ...qForm, customerId: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-border bg-background">
            {customers.map((c) => <option key={c.$id} value={c.$id}>{c.companyName} ({c.currency})</option>)}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input value={qForm.alloyCode} onChange={(e) => setQForm({ ...qForm, alloyCode: e.target.value })} placeholder="Alloy Code" className="h-9 px-3 rounded-lg border border-border bg-background" />
            <select value={qForm.metalType} onChange={(e) => setQForm({ ...qForm, metalType: e.target.value })} className="h-9 px-3 rounded-lg border border-border bg-background">
              <option>Aluminum</option><option>Copper</option><option>Zinc</option><option>Iron</option>
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input type="number" value={qForm.quantityKg} onChange={(e) => setQForm({ ...qForm, quantityKg: Number(e.target.value) })} placeholder="Qty kg" className="h-9 px-2.5 rounded-lg border border-border bg-background" />
            <select value={qForm.currency} onChange={(e) => setQForm({ ...qForm, currency: e.target.value })} className="h-9 px-2.5 rounded-lg border border-border bg-background">
              <option value="GHS">GHS</option><option value="NGN">NGN</option><option value="USD">USD</option><option value="EUR">EUR</option>
            </select>
            <input type="number" value={qForm.lockHours} onChange={(e) => setQForm({ ...qForm, lockHours: Number(e.target.value) })} placeholder="Lock Hrs" className="h-9 px-2.5 rounded-lg border border-border bg-background" />
          </div>
          <button type="submit" className="w-full h-10 rounded-xl gradient-primary font-semibold">Compute Live FX Quote &amp; Send Telegram Approval</button>
        </form>
      </SlidePanel>

      <SlidePanel open={openCust} onClose={() => setOpenCust(false)} title="Add Metal Buyer Account">
        <form onSubmit={createCustomer} className="space-y-3 text-xs">
          <input required value={cForm.companyName} onChange={(e) => setCForm({ ...cForm, companyName: e.target.value })} placeholder="Company Name" className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
          <div className="grid grid-cols-2 gap-3">
            <input value={cForm.contactName} onChange={(e) => setCForm({ ...cForm, contactName: e.target.value })} placeholder="Buyer Contact" className="h-9 px-3 rounded-lg border border-border bg-background" />
            <input value={cForm.phone} onChange={(e) => setCForm({ ...cForm, phone: e.target.value })} placeholder="Phone (+233...)" className="h-9 px-3 rounded-lg border border-border bg-background" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input value={cForm.city} onChange={(e) => setCForm({ ...cForm, city: e.target.value })} placeholder="City" className="h-9 px-3 rounded-lg border border-border bg-background" />
            <input type="number" value={cForm.creditLimitUsd} onChange={(e) => setCForm({ ...cForm, creditLimitUsd: Number(e.target.value) })} placeholder="Credit Limit USD" className="h-9 px-3 rounded-lg border border-border bg-background" />
          </div>
          <input value={cForm.toleranceNotes} onChange={(e) => setCForm({ ...cForm, toleranceNotes: e.target.value })} placeholder="Alloy Chemical Spec / Tolerance Notes" className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
          <button type="submit" className="w-full h-10 rounded-xl gradient-primary font-semibold">Create Buyer Account</button>
        </form>
      </SlidePanel>
    </div>
  );
}
