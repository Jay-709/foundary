'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Flame,
  Cpu,
  TrendingUp,
  Truck,
  Wrench,
  AlertTriangle,
  Zap,
  FlaskConical,
  Scale,
  ArrowUpRight,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useSession } from '@/components/SessionProvider';
import { apiGet } from '@/lib/apiClient';
import { ROLE_PORTAL } from '@/lib/roles';
import { timeAgo } from '@/lib/avatarColor';
import type { AlertLog, CommodityRate, Dispatch, FurnaceHeat, FxRate, SensorTelemetry } from '@/lib/types';

interface DashboardPayload {
  kpis: {
    activeHeats: number;
    totalHeats: number;
    avgRecoveryPct: number;
    totalOutputKg: number;
    totalEnergyKwh: number;
    stockKg: number;
    invValueUsd: number;
    onlineGateways: number;
    totalGateways: number;
    openWorkOrders: number;
    pendingQuotes: number;
    activeDispatches: number;
    stopAlerts: number;
    onlineVehicles: number;
    weighbridgeTickets: number;
    mtrPassed: number;
    realizedFxUsd: number;
  };
  fxRates: FxRate[];
  commodities: CommodityRate[];
  recentHeats: FurnaceHeat[];
  recentTelemetry: SensorTelemetry[];
  recentAlerts: AlertLog[];
  activeDispatches: Dispatch[];
}

export function CommandCenterView() {
  const { workspace, role } = useSession();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const prefix = role ? ROLE_PORTAL[role] : '/dashboard';

  const load = useCallback(async () => {
    if (!workspace?.$id) return;
    setLoading(true);
    try {
      const res = await apiGet<DashboardPayload>(`/api/dashboard?workspaceId=${encodeURIComponent(workspace.$id)}`);
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [workspace?.$id]);

  useEffect(() => {
    load();
  }, [load]);

  const ghs = data?.fxRates.find((f) => f.quoteCurrency === (workspace?.baseCurrency || 'GHS')) || data?.fxRates[0];
  const alu = data?.commodities.find((c) => c.metalType === 'Aluminum');
  const cu = data?.commodities.find((c) => c.metalType === 'Copper');

  const chartData = (data?.recentTelemetry || [])
    .slice()
    .reverse()
    .map((t, i) => ({
      name: t.recordedAt ? new Date(t.recordedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : `T${i}`,
      tempC: t.tempC,
      powerKw: t.powerKw,
    }));

  return (
    <div className="space-y-5">
      {/* Live Commodity & FX Ticker Ribbon (Pillar 3) */}
      <div className="rounded-2xl border border-primary/25 bg-card p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-primary uppercase tracking-wider">
            <TrendingUp className="w-4 h-4" /> Live LME &amp; Frankfurter FX
          </span>
          <span className="font-mono text-foreground">
            <strong>ALU:</strong> ${alu?.spotUsdPerMt?.toLocaleString() || '3,119'}/MT
          </span>
          <span className="font-mono text-foreground">
            <strong>CU:</strong> ${cu?.spotUsdPerMt?.toLocaleString() || '12,034'}/MT
          </span>
          <span className="font-mono px-2.5 py-1 rounded-lg bg-primary/10 text-primary font-semibold">
            USD/{ghs?.quoteCurrency || 'GHS'}: {ghs?.liveRate?.toFixed(2) || '15.85'} → Effective w/ {ghs?.bufferPct ?? 2.5}% buffer: {ghs?.effectiveRate?.toFixed(2) || '16.25'}
          </span>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-secondary text-xs font-semibold"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Live Feeds
        </button>
      </div>

      {/* Security / Overheat Critical Banner */}
      {(data?.kpis.stopAlerts || 0) > 0 && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-red-600 dark:text-red-400 font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0 animate-pulse" />
            <span>
              {data?.kpis.stopAlerts} active cargo truck(s) flagged with an unscheduled highway stop (&gt;15 min) outside geofence waypoints.
            </span>
          </div>
          <Link href={`${prefix}/fleet`} className="text-xs font-bold text-red-600 dark:text-red-400 underline">
            Open Live Fleet Map →
          </Link>
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Smelting Yield & Heats',
            value: `${data?.kpis.avgRecoveryPct ?? 88.4}%`,
            sub: `${data?.kpis.activeHeats ?? 0} active · ${(data?.kpis.totalOutputKg ?? 0).toLocaleString()} kg cast`,
            icon: Flame,
            href: `${prefix}/smelting`,
            accent: 'text-primary bg-primary/10',
          },
          {
            label: 'Edge IoT Gateways',
            value: `${data?.kpis.onlineGateways ?? 0} / ${data?.kpis.totalGateways ?? 0}`,
            sub: `${(data?.kpis.totalEnergyKwh ?? 0).toLocaleString()} kWh metered via CT`,
            icon: Cpu,
            href: `${prefix}/edge`,
            accent: 'text-telemetry bg-telemetry/10',
          },
          {
            label: 'Stock Revalued (LME)',
            value: `$${(data?.kpis.invValueUsd ?? 0).toLocaleString()}`,
            sub: `${(data?.kpis.stockKg ?? 0).toLocaleString()} kg · ${data?.kpis.mtrPassed ?? 0} MTRs passed`,
            icon: FlaskConical,
            href: `${prefix}/erp`,
            accent: 'text-emerald-600 bg-emerald-500/10',
          },
          {
            label: 'Live Cargo & Fleet',
            value: `${data?.kpis.activeDispatches ?? 0} Active`,
            sub: `${data?.kpis.onlineVehicles ?? 0} GPS trucks online · ${data?.kpis.openWorkOrders ?? 0} CMMS WOs`,
            icon: Truck,
            href: `${prefix}/fleet`,
            accent: 'text-amber-600 bg-amber-500/10',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="group rounded-2xl border border-border bg-card p-5 hover:border-primary/40 transition-all shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground">{card.label}</span>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${card.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-bold text-foreground mt-2 flex items-baseline gap-2">
                {card.value}
                <ArrowUpRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <div className="text-xs text-muted-foreground mt-1">{card.sub}</div>
            </Link>
          );
        })}
      </div>

      {/* Main Telemetry Chart + Omnichannel Alert Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-2xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-foreground">Live Furnace Bath Temp (°C) &amp; CT Power Draw (kW)</h2>
              <p className="text-xs text-muted-foreground">Ingested from DIN-rail Sialon thermocouples &amp; split-core CT clamps</p>
            </div>
            <Link href={`${prefix}/edge`} className="text-xs font-semibold text-primary hover:underline">
              Open SCADA →
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData.length ? chartData : [{ name: 'Now', tempC: 730, powerKw: 410 }]}>
                <defs>
                  <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EF233C" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#EF233C" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="kwGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0F766E" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0F766E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="tempC" name="Bath Temp (°C)" stroke="#EF233C" fill="url(#tempGrad)" strokeWidth={2} />
                <Area type="monotone" dataKey="powerKw" name="CT Power (kW)" stroke="#0F766E" fill="url(#kwGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-foreground">Pulse SMS &amp; Telegram Stream</h2>
            <Link href={`${prefix}/alerts`} className="text-xs font-semibold text-primary hover:underline">
              Manage →
            </Link>
          </div>
          <div className="flex-1 space-y-2.5 overflow-y-auto max-h-64 scrollbar-visible">
            {(data?.recentAlerts || []).map((a) => (
              <div key={a.$id} className="p-3 rounded-xl border border-border bg-background/60 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                      a.channel === 'telegram'
                        ? 'bg-sky-500/15 text-sky-600'
                        : 'bg-emerald-500/15 text-emerald-600'
                    }`}
                  >
                    {a.channel} · {a.status}
                  </span>
                  <span className="text-[10px] text-muted-foreground">{timeAgo(a.sentAt)}</span>
                </div>
                <p className="text-xs text-foreground leading-snug">{a.messageText}</p>
              </div>
            ))}
            {(!data?.recentAlerts || data.recentAlerts.length === 0) && (
              <div className="text-xs text-muted-foreground py-8 text-center">No SMS/Telegram alerts dispatched yet.</div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Active Heats + Active Dispatches + Quick Launch */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground">Recent Furnace Heats &amp; Edge Unit Costing</h2>
            <Link href={`${prefix}/smelting`} className="text-xs font-semibold text-primary hover:underline">All Heats →</Link>
          </div>
          <div className="divide-y divide-border/60">
            {(data?.recentHeats || []).map((h) => (
              <div key={h.$id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-semibold text-foreground">
                    {h.heatCode} · {h.alloyCode} ({h.outputForm})
                  </div>
                  <div className="text-muted-foreground">
                    {h.furnaceName} · {h.scrapChargedKg}kg → {h.goodOutputKg || 'melting'}kg · {h.energyKwh} kWh
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono font-bold text-foreground">${h.unitCostUsdPerKg}/kg</div>
                  <div className="text-[11px] text-emerald-600 font-semibold">
                    {h.recoveryPct ? `${h.recoveryPct}% yield` : h.status}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground">Quick Industrial Actions</h2>
            <span className="text-[11px] text-muted-foreground">Press ⌘K anywhere</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { label: 'Log RS-232 Scale Ticket', href: `${prefix}/weighbridge`, icon: Scale },
              { label: 'Generate FX-Locked Quote', href: `${prefix}/crm`, icon: TrendingUp },
              { label: 'Record OES Lab Assay', href: `${prefix}/lab`, icon: FlaskConical },
              { label: 'Inspect Refractory CMMS', href: `${prefix}/cmms`, icon: Wrench },
              { label: 'Peak Tariff EMS Load', href: `${prefix}/ems`, icon: Zap },
              { label: 'Driver Cell App PWA', href: '/driver', icon: Truck },
            ].map((act) => {
              const Icon = act.icon;
              return (
                <Link
                  key={act.label}
                  href={act.href}
                  className="p-3 rounded-xl border border-border bg-background hover:border-primary/40 hover:bg-primary/5 flex items-center gap-2.5 text-xs font-semibold text-foreground transition-colors"
                >
                  <Icon className="w-4 h-4 text-primary shrink-0" />
                  <span className="truncate">{act.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
