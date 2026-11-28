'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Landmark, CheckCircle2, TrendingUp } from 'lucide-react';
import { useSession } from '@/components/SessionProvider';
import { useNotifications } from '@/components/notifications/NotificationsProvider';
import { apiGet, apiPatch } from '@/lib/apiClient';
import type { Invoice, LedgerEntry } from '@/lib/types';

interface RevalRow {
  $id: string;
  batchCode: string;
  alloyCode: string;
  weightKg: number;
  unitCostUsdPerKg: number;
  liveSpotUsdPerKg: number;
  bookValueUsd: number;
  marketValueUsd: number;
  unrealizedGainUsd: number;
}

export function ErpAccountingView() {
  const { workspace } = useSession();
  const { pushToast } = useNotifications();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [reval, setReval] = useState<RevalRow[]>([]);
  const [settleFx, setSettleFx] = useState(16.12);

  const load = useCallback(async () => {
    if (!workspace?.$id) return;
    const res = await apiGet<{ invoices: Invoice[]; ledger: LedgerEntry[]; revaluedInventory: RevalRow[] }>(
      `/api/erp?workspaceId=${encodeURIComponent(workspace.$id)}`
    );
    setInvoices(res.invoices || []);
    setLedger(res.ledger || []);
    setReval(res.revaluedInventory || []);
  }, [workspace?.$id]);

  useEffect(() => {
    load();
  }, [load]);

  const settleInvoice = async (inv: Invoice) => {
    if (!workspace?.$id) return;
    const res = await apiPatch<{ invoice: Invoice }>('/api/erp', {
      workspaceId: workspace.$id,
      id: inv.$id,
      settlementFxRate: settleFx,
    });
    pushToast({
      title: `${inv.invoiceNumber} Settled @ ${settleFx}`,
      message: `Realized FX Gain/Loss: $${res.invoice.realizedFxGainLossUsd} posted to General Ledger.`,
      tone: 'success',
    });
    load();
  };

  const totalBookUsd = reval.reduce((s, r) => s + r.bookValueUsd, 0);
  const totalMarketUsd = reval.reduce((s, r) => s + r.marketValueUsd, 0);

  return (
    <div className="space-y-5">
      {/* Live Balance-Sheet Inventory Revaluation Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="text-xs text-muted-foreground">Inventory Book Cost (Edge Verified)</div>
          <div className="text-2xl font-bold font-mono text-foreground mt-1">${totalBookUsd.toLocaleString()}</div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="text-xs text-muted-foreground">Live LME Spot Revaluation</div>
          <div className="text-2xl font-bold font-mono text-primary mt-1">${totalMarketUsd.toLocaleString()}</div>
        </div>
        <div className="rounded-2xl border border-emerald-500/30 bg-card p-5">
          <div className="text-xs text-muted-foreground flex items-center gap-1"><TrendingUp className="w-3.5 h-3.5 text-emerald-500" /> Unrealized Metal Mark-to-Market</div>
          <div className="text-2xl font-bold font-mono text-emerald-600 mt-1">+${(totalMarketUsd - totalBookUsd).toLocaleString()}</div>
        </div>
      </div>

      {/* Multi-Currency Tax Invoices */}
      <div className="rounded-2xl border border-border bg-card overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-foreground inline-flex items-center gap-2">
            <Landmark className="w-4 h-4 text-primary" /> Multi-Currency Tax Invoices &amp; Realized FX Gain/Loss
          </h3>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground">Settlement USD/GHS FX:</span>
            <input type="number" step="0.01" value={settleFx} onChange={(e) => setSettleFx(Number(e.target.value))} className="w-20 h-8 px-2 rounded-lg border border-border bg-background font-mono" />
          </div>
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/30 text-[10px] uppercase text-muted-foreground">
              <th className="text-left px-4 py-2.5">Invoice / Buyer</th>
              <th className="text-right px-4 py-2.5">Local Total (incl. VAT)</th>
              <th className="text-right px-4 py-2.5">Booked vs Settled FX</th>
              <th className="text-right px-4 py-2.5">Realized FX Gain/Loss</th>
              <th className="text-left px-4 py-2.5">Status</th>
              <th className="text-right px-4 py-2.5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {invoices.map((inv) => (
              <tr key={inv.$id}>
                <td className="px-4 py-3">
                  <div className="font-mono font-bold text-primary">{inv.invoiceNumber}</div>
                  <div className="font-semibold text-foreground">{inv.customerName}</div>
                </td>
                <td className="px-4 py-3 text-right font-mono font-bold">
                  {inv.currency} {inv.totalLocal.toLocaleString()}
                </td>
                <td className="px-4 py-3 text-right font-mono text-muted-foreground">
                  {inv.bookingFxRate} → {inv.settlementFxRate}
                </td>
                <td className={`px-4 py-3 text-right font-mono font-bold ${inv.realizedFxGainLossUsd >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                  {inv.realizedFxGainLossUsd >= 0 ? '+' : ''}${inv.realizedFxGainLossUsd}
                </td>
                <td className="px-4 py-3 uppercase text-[10px] font-bold">{inv.status}</td>
                <td className="px-4 py-3 text-right">
                  {inv.status !== 'paid' ? (
                    <button onClick={() => settleInvoice(inv)} className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-600 font-semibold inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Settle @ {settleFx}
                    </button>
                  ) : (
                    <span className="text-emerald-600 font-semibold">Paid &amp; Posted</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* General Ledger */}
      <div className="rounded-2xl border border-border bg-card overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-border text-sm font-bold text-foreground">
          Multi-Currency General Ledger ({ledger.length} entries)
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/30 text-[10px] uppercase text-muted-foreground">
              <th className="text-left px-4 py-2.5">Entry / Account</th>
              <th className="text-left px-4 py-2.5">Category &amp; Memo</th>
              <th className="text-right px-4 py-2.5">Debit (USD)</th>
              <th className="text-right px-4 py-2.5">Credit (USD)</th>
              <th className="text-right px-4 py-2.5">Local Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {ledger.map((g) => (
              <tr key={g.$id}>
                <td className="px-4 py-2.5">
                  <div className="font-mono font-bold text-foreground">{g.entryNumber} · {g.accountCode}</div>
                  <div className="text-muted-foreground">{g.accountName}</div>
                </td>
                <td className="px-4 py-2.5">
                  <span className="px-1.5 py-0.5 rounded bg-muted text-[10px] font-bold">{g.category}</span>
                  <div className="text-muted-foreground mt-0.5">{g.memo}</div>
                </td>
                <td className="px-4 py-2.5 text-right font-mono">{g.debitUsd ? `$${g.debitUsd.toLocaleString()}` : '—'}</td>
                <td className="px-4 py-2.5 text-right font-mono text-emerald-600">{g.creditUsd ? `$${g.creditUsd.toLocaleString()}` : '—'}</td>
                <td className="px-4 py-2.5 text-right font-mono">{g.currency} {g.localAmount.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
