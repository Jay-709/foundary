'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { TrendingUp, RefreshCw, AlertTriangle, Calculator, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useSession } from '@/components/SessionProvider';
import { useNotifications } from '@/components/notifications/NotificationsProvider';
import { apiGet, apiPost } from '@/lib/apiClient';
import type { CommodityRate, FxRate } from '@/lib/types';

export function MarketFxView() {
  const { workspace } = useSession();
  const { pushToast } = useNotifications();
  const [fxRates, setFxRates] = useState<FxRate[]>([]);
  const [commodities, setCommodities] = useState<CommodityRate[]>([]);
  const [loading, setLoading] = useState(true);

  const [metal, setMetal] = useState('Aluminum');
  const [currency, setCurrency] = useState('GHS');
  const [quantityKg, setQuantityKg] = useState(5000);
  const [premiumPerKg, setPremiumPerKg] = useState(0.365);
  const [edgeCostPerKg, setEdgeCostPerKg] = useState(2.32);
  const [fxBufferPct, setFxBufferPct] = useState(2.5);

  const load = useCallback(async () => {
    if (!workspace?.$id) return;
    setLoading(true);
    try {
      const res = await apiGet<{ fxRates: FxRate[]; commodities: CommodityRate[]; bufferPct: number; avgAluEdgeCostUsd: number }>(
        `/api/market?workspaceId=${encodeURIComponent(workspace.$id)}`
      );
      setFxRates(res.fxRates || []);
      setCommodities(res.commodities || []);
      if (res.bufferPct) setFxBufferPct(res.bufferPct);
      if (res.avgAluEdgeCostUsd) setEdgeCostPerKg(res.avgAluEdgeCostUsd);
    } finally {
      setLoading(false);
    }
  }, [workspace?.$id]);

  useEffect(() => {
    load();
  }, [load]);

  const selMetal = commodities.find((c) => c.metalType === metal) || commodities[0];
  const selFx = fxRates.find((f) => f.quoteCurrency === currency) || fxRates[0];
  const spotPerKg = selMetal?.spotUsdPerKg ?? 3.119;
  const liveFx = selFx?.liveRate ?? 15.85;
  const effectiveFx = liveFx * (1 + fxBufferPct / 100);
  const unitPriceUsd = spotPerKg + premiumPerKg;
  const unitPriceLocal = unitPriceUsd * effectiveFx;
  const totalLocal = unitPriceLocal * quantityKg;
  const totalUsd = unitPriceUsd * quantityKg;
  const marginPct = unitPriceUsd > 0 ? ((unitPriceUsd - edgeCostPerKg) / unitPriceUsd) * 100 : 0;

  const triggerFxSpike = async () => {
    if (!workspace?.$id) return;
    await apiPost('/api/market', {
      workspaceId: workspace.$id,
      action: 'simulate_fx_spike',
      fxPair: `USD/${currency}`,
      liveRate: Number((liveFx * 1.028).toFixed(4)),
      changePct: 2.8,
      bufferPct: fxBufferPct,
    });
    pushToast({
      title: `FX Volatility Spike Alert Fired (+2.8%)`,
      message: `USD/${currency} spike sent via Pulse SMS & Telegram desk alerts.`,
      tone: 'warning',
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-muted-foreground">
          Live Frankfurter v2 central-bank exchange rates paired with LME/COMEX &amp; West African regional scrap benchmarks.
        </div>
        <div className="flex gap-2">
          <button onClick={triggerFxSpike} className="px-3.5 py-2 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-600 text-xs font-semibold inline-flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" /> Test FX Spike Alert (&gt;2%)
          </button>
          <button onClick={load} className="px-3.5 py-2 rounded-xl gradient-primary text-xs font-semibold inline-flex items-center gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Sync Live Feeds
          </button>
        </div>
      </div>

      {/* Live Metal Benchmarks */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {commodities.map((c) => (
          <div key={c.symbol} className="rounded-2xl border border-border bg-card p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground">{c.metalType}</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground">{c.symbol} · {c.exchange}</span>
            </div>
            <div className="flex items-baseline justify-between pt-1">
              <div className="text-xl font-bold font-mono text-foreground">${c.spotUsdPerMt.toLocaleString()}<span className="text-xs text-muted-foreground font-normal">/MT</span></div>
              <span className={`text-xs font-bold inline-flex items-center ${c.change24hPct >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                {c.change24hPct >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                {c.change24hPct >= 0 ? '+' : ''}{c.change24hPct}%
              </span>
            </div>
            <div className="text-[11px] text-muted-foreground font-mono">${c.spotUsdPerKg.toFixed(3)} / kg · {c.source}</div>
          </div>
        ))}
      </div>

      {/* FX Desk + Dynamic Margin Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-foreground inline-flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" /> Live Frankfurter v2 Multi-Currency FX Desk
          </h3>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-[10px] uppercase text-muted-foreground">
                <th className="text-left py-2">Pair</th>
                <th className="text-right py-2">Live Rate</th>
                <th className="text-right py-2">Buffer</th>
                <th className="text-right py-2">Effective Quote Rate</th>
                <th className="text-right py-2">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {fxRates.map((f) => (
                <tr key={f.quoteCurrency}>
                  <td className="py-2.5 font-mono font-bold text-foreground">USD/{f.quoteCurrency}</td>
                  <td className="py-2.5 text-right font-mono">{f.liveRate.toFixed(4)}</td>
                  <td className="py-2.5 text-right font-mono text-amber-600">+{f.bufferPct}%</td>
                  <td className="py-2.5 text-right font-mono font-bold text-primary">{f.effectiveRate.toFixed(4)}</td>
                  <td className="py-2.5 text-right text-[11px] text-muted-foreground">{f.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-2xl border border-primary/30 bg-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground inline-flex items-center gap-2">
              <Calculator className="w-4 h-4 text-primary" /> Dynamic Margin &amp; Quoting Engine
            </h3>
            <span className="text-[10px] font-mono text-primary font-bold">Edge-Verified Cost Guard</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block text-muted-foreground mb-1">Metal</label>
              <select value={metal} onChange={(e) => setMetal(e.target.value)} className="w-full h-9 px-2.5 rounded-lg border border-border bg-background">
                {commodities.map((c) => <option key={c.symbol} value={c.metalType}>{c.metalType}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-muted-foreground mb-1">Buyer Currency</label>
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-full h-9 px-2.5 rounded-lg border border-border bg-background">
                {fxRates.map((f) => <option key={f.quoteCurrency} value={f.quoteCurrency}>{f.quoteCurrency}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-muted-foreground mb-1">Quantity (kg)</label>
              <input type="number" value={quantityKg} onChange={(e) => setQuantityKg(Number(e.target.value))} className="w-full h-9 px-2.5 rounded-lg border border-border bg-background" />
            </div>
            <div>
              <label className="block text-muted-foreground mb-1">Alloy Premium ($/kg)</label>
              <input type="number" step="0.01" value={premiumPerKg} onChange={(e) => setPremiumPerKg(Number(e.target.value))} className="w-full h-9 px-2.5 rounded-lg border border-border bg-background" />
            </div>
            <div>
              <label className="block text-muted-foreground mb-1">Edge Cost ($/kg)</label>
              <input type="number" step="0.01" value={edgeCostPerKg} onChange={(e) => setEdgeCostPerKg(Number(e.target.value))} className="w-full h-9 px-2.5 rounded-lg border border-border bg-background" />
            </div>
            <div>
              <label className="block text-muted-foreground mb-1">FX Buffer (%)</label>
              <input type="number" step="0.1" value={fxBufferPct} onChange={(e) => setFxBufferPct(Number(e.target.value))} className="w-full h-9 px-2.5 rounded-lg border border-border bg-background" />
            </div>
          </div>

          <div className="rounded-xl bg-background border border-border p-4 grid grid-cols-3 gap-3 text-center">
            <div>
              <div className="text-[10px] uppercase text-muted-foreground">Unit Quote</div>
              <div className="text-base font-bold font-mono text-primary">{currency} {unitPriceLocal.toFixed(2)}/kg</div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-muted-foreground">Total Quote</div>
              <div className="text-base font-bold font-mono text-foreground">{currency} {Math.round(totalLocal).toLocaleString()}</div>
              <div className="text-[10px] text-muted-foreground">≈ ${Math.round(totalUsd).toLocaleString()}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-muted-foreground">Net Margin</div>
              <div className={`text-base font-bold font-mono ${marginPct >= 18 ? 'text-emerald-600' : 'text-red-500'}`}>
                {marginPct.toFixed(1)}%
              </div>
              <div className="text-[10px] text-muted-foreground">vs Edge ${edgeCostPerKg}/kg</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
