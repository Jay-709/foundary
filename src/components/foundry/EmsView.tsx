'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Zap, AlertTriangle, Gauge } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useSession } from '@/components/SessionProvider';
import { apiGet } from '@/lib/apiClient';

interface EmsPayload {
  currentLoadKw: number;
  peakDemandLimitKw: number;
  peakWarning: boolean;
  tariffs: Array<Record<string, unknown>>;
  shiftEfficiency: Array<{ shift: string; kwh: number; tons: number; kwhPerMt: number; costPerMt: number }>;
}

export function EmsView() {
  const { workspace } = useSession();
  const [data, setData] = useState<EmsPayload | null>(null);

  const load = useCallback(async () => {
    if (!workspace?.$id) return;
    const res = await apiGet<EmsPayload>(`/api/ems?workspaceId=${encodeURIComponent(workspace.$id)}`);
    setData(res);
  }, [workspace?.$id]);

  useEffect(() => {
    load();
  }, [load]);

  const loadPct = Math.min(100, Math.round(((data?.currentLoadKw || 0) / Math.max(1, data?.peakDemandLimitKw || 850)) * 100));
  const tariff = data?.tariffs?.[0];

  return (
    <div className="space-y-5">
      {data?.peakWarning && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs font-semibold text-red-500 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 animate-pulse shrink-0" />
          Peak Tariff Demand Warning: Current furnace load ({data.currentLoadKw} kW) exceeds 85% of your {data.peakDemandLimitKw} kW utility ceiling. Stagger induction furnace startup to avoid demand surcharges!
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Live Plant Power Load (CT Clamps)</span>
            <Gauge className="w-4 h-4 text-primary" />
          </div>
          <div className="text-3xl font-bold font-mono text-foreground">{data?.currentLoadKw ?? 0} kW</div>
          <div className="h-2.5 rounded-full bg-muted overflow-hidden">
            <div className={`h-full rounded-full ${loadPct >= 85 ? 'bg-red-500' : 'bg-telemetry'}`} style={{ width: `${loadPct}%` }} />
          </div>
          <div className="text-[11px] text-muted-foreground">{loadPct}% of {data?.peakDemandLimitKw ?? 850} kW peak limit</div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-1.5 text-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Active Utility Tariff</span>
            <Zap className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-sm font-bold text-foreground">{String(tariff?.name || 'ECG Ghana Industrial')}</div>
          <div className="grid grid-cols-3 gap-2 pt-2 font-mono text-center">
            <div className="p-2 rounded-lg bg-background border border-border">
              <div className="text-[10px] text-muted-foreground">Off-Peak</div>
              <div className="font-bold text-emerald-600">${String(tariff?.offPeakRate ?? 0.145)}</div>
            </div>
            <div className="p-2 rounded-lg bg-background border border-border">
              <div className="text-[10px] text-muted-foreground">Standard</div>
              <div className="font-bold text-foreground">${String(tariff?.standardRate ?? 0.195)}</div>
            </div>
            <div className="p-2 rounded-lg bg-background border border-border">
              <div className="text-[10px] text-muted-foreground">Peak</div>
              <div className="font-bold text-red-500">${String(tariff?.peakRate ?? 0.285)}</div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-1.5 text-xs">
          <div className="text-muted-foreground">Backup Fuel &amp; Thermal Source</div>
          <div className="text-sm font-bold text-foreground">{String(tariff?.fuelType || 'HFO / Diesel Backup')}</div>
          <div className="text-2xl font-bold font-mono text-primary pt-1">${String(tariff?.fuelUnitCost ?? 1.15)}<span className="text-xs text-muted-foreground font-normal"> / L</span></div>
          <div className="text-[11px] text-muted-foreground">Allocated automatically into furnace heat cost/kg</div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-foreground">Shift-vs-Shift Smelting Efficiency (kWh per Metric Ton Cast)</h3>
          <p className="text-xs text-muted-foreground">Lower kWh/MT indicates tighter scrap pre-heating and furnace charging discipline</p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.shiftEfficiency?.length ? data.shiftEfficiency : [{ shift: 'Morning 06-14', kwhPerMt: 615 }, { shift: 'Afternoon 14-22', kwhPerMt: 658 }]}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="shift" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="kwhPerMt" name="kWh / MT" fill="#EF233C" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
