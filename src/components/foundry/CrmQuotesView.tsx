'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Briefcase, Lock, Unlock, Clock, Plus, CheckCircle2, XCircle } from 'lucide-react';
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
  const [cForm, setCForm] = useState({ companyName: '', contactName: '', phone: '+23324', email: '', city: 'Accra', currency: 'GHS', creditLimitUsd: 75000, preferredAlloys: 'AL-6063' });

  const load = useCallback(async () => {
    if (!workspace?.$id) return;
    const res = await apiGet<{ customers: Customer[]; quotes: Quote[] }>(`/api/crm?workspaceId=${encodeURIComponent(workspace.$id)}`);
    setCustomers(res.customers || []);
    setQuotes(res.quotes || []);
  }, [workspace?.$id]);

  useEffect(() => {
    load();
  }, [load]);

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
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-muted-foreground">
          Commodity-indexed metal quoting with live Frankfurter USD→GHS FX locks, credit guardrails &amp; Telegram approval.
        </div>
        <div className="flex gap-2">
          <button onClick={() => setOpenCust(true)} className="px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold">
            + Buyer Account
          </button>
          <button onClick={() => setOpenQuote(true)} className="px-4 py-2 rounded-xl gradient-primary text-xs font-semibold inline-flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5" /> New FX-Locked Quote
          </button>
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
            <div className="text-muted-foreground">{c.toleranceNotes}</div>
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
          <button type="submit" className="w-full h-10 rounded-xl gradient-primary font-semibold">Create Buyer Account</button>
        </form>
      </SlidePanel>
    </div>
  );
}
