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
  Briefcase,
  Users,
  ShieldCheck,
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
    totalCustomers?: number;
    lockedCustomers?: number;
    quotePipelineUsd?: number;
    totalEmployees?: number;
    checkedInShifts?: number;
    totalShifts?: number;
    validCerts?: number;
    totalCerts?: number;
    ppeCompliancePct?: number;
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

function RadialGaugeSvg({
  value,
  label,
  sublabel,
  color = '#EF233C',
}: {
  value: number;
  label: string;
  sublabel: string;
  color?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const r = 38;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - clamped / 100);

  return (
    <div className="flex items-center gap-4">
      <div className="relative w-24 h-24 shrink-0">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke="currentColor"
            className="text-muted/60"
            strokeWidth="9"
          />
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            className="transition-all duration-700"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-extrabold font-mono text-foreground">{clamped.toFixed(1)}%</span>
          <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider">{label}</span>
        </div>
      </div>
      <div className="min-w-0">
        <div className="text-xs font-bold text-foreground">{sublabel}</div>
        <div className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
          Auto-computed from RS-232 scrap intake weight vs finished bars, ingots &amp; nuggets.
        </div>
      </div>
    </div>
  );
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

  const ppePct = data?.kpis.ppeCompliancePct ?? 100;
  const shiftPct = data?.kpis.totalShifts
    ? Math.min(100, Math.round(((data.kpis.checkedInShifts || 0) / Math.max(1, data.kpis.totalShifts)) * 100))
    : 75;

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

      {/* Foundary OS Executive Visual Health Strip — Melt Gauge + CRM + ERM */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* SVG Melt Recovery Gauge */}
        <Link
          href={`${prefix}/smelting`}
          className="group rounded-2xl border border-border bg-card p-5 hover:border-primary/40 transition-all shadow-xs flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary inline-flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5" /> Smelting Yield Index
            </span>
            <span className="text-[11px] font-semibold text-muted-foreground group-hover:text-primary transition-colors">
              MES Core →
            </span>
          </div>
          <RadialGaugeSvg
            value={data?.kpis.avgRecoveryPct ?? 88.4}
            label="Yield"
            sublabel={`${(data?.kpis.totalOutputKg ?? 0).toLocaleString()} kg cast · ${data?.kpis.activeHeats ?? 0} active`}
            color="#EF233C"
          />
        </Link>

        {/* CRM — Customer Relationship Management Visual Card */}
        <Link
          href={`${prefix}/crm`}
          className="group rounded-2xl border border-border bg-card p-5 hover:border-primary/40 transition-all shadow-xs flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary inline-flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5" /> CRM — Customer Management
            </span>
            <span className="text-[11px] font-semibold text-muted-foreground group-hover:text-primary transition-colors">
              Open CRM →
            </span>
          </div>
          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between">
              <div className="text-2xl font-extrabold font-mono text-foreground">
                ${(data?.kpis.quotePipelineUsd ?? 0).toLocaleString()}
              </div>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 text-[10px] font-bold">
                {data?.kpis.pendingQuotes ?? 0} Pending Quotes
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-muted overflow-hidden flex">
              <div className="h-full bg-primary" style={{ width: '68%' }} />
              <div className="h-full bg-emerald-500" style={{ width: '24%' }} />
            </div>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{data?.kpis.totalCustomers ?? 0} Metal Buyer Accounts</span>
              <span>{data?.kpis.lockedCustomers ?? 0} Credit Locked</span>
            </div>
          </div>
        </Link>

        {/* ERM — Employee Relationship Management Visual Card */}
        <Link
          href={`${prefix}/hrms`}
          className="group rounded-2xl border border-border bg-card p-5 hover:border-primary/40 transition-all shadow-xs flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" /> ERM — Employee Management
            </span>
            <span className="text-[11px] font-semibold text-muted-foreground group-hover:text-primary transition-colors">
              Open ERM →
            </span>
          </div>
          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between">
              <div className="text-2xl font-extrabold font-mono text-foreground">
                {data?.kpis.totalEmployees ?? 0} <span className="text-xs font-sans font-semibold text-muted-foreground">Personnel</span>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 text-[10px] font-bold">
                <ShieldCheck className="w-3 h-3" /> {ppePct}% PPE Valid
              </span>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-[10px] font-semibold text-muted-foreground">
                <span>24/7 Shift Check-In Coverage</span>
                <span className="font-mono text-foreground">{data?.kpis.checkedInShifts ?? 0}/{data?.kpis.totalShifts ?? 0} active</span>
              </div>
              <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${Math.max(18, shiftPct)}%` }} />
              </div>
            </div>
            <div className="text-[11px] text-muted-foreground">
              {data?.kpis.validCerts ?? 0} of {data?.kpis.totalCerts ?? 0} high-heat safety certifications valid
            </div>
          </div>
        </Link>
      </div>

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

      {/* Bottom Row: Active Heats + Quick Launch */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground">Recent Furnace Heats &amp; Edge Unit Costing</h2>
            <Link href={`${prefix}/smelting`} className="text-xs font-semibold text-primary hover:underline">All Heats →</Link>
          </div>
          <div className="divide-y divide-border/60">
            {(data?.recentHeats || []).map((h) => {
              const tempPct = Math.min(100, Math.round(((h.peakTempC || 720) / 900) * 100));
              const isHot = (h.peakTempC || 0) > 780;
              return (
                <div key={h.$id} className="py-2.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-3">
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
                  {/* Thermal visual progress bar */}
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className={`h-full rounded-full ${isHot ? 'bg-red-500' : 'bg-gradient-to-r from-amber-500 to-primary'}`}
                        style={{ width: `${tempPct}%` }}
                      />
                    </div>
                    <span className={`font-mono text-[10px] font-bold ${isHot ? 'text-red-500' : 'text-muted-foreground'}`}>
                      {h.peakTempC || 720}°C
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground">Foundary OS Quick Actions</h2>
            <span className="text-[11px] text-muted-foreground">Press ⌘K anywhere</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { label: 'CRM — Buyer FX Quote', href: `${prefix}/crm`, icon: Briefcase },
              { label: 'ERM — Shifts & PPE', href: `${prefix}/hrms`, icon: Users },
              { label: 'Log RS-232 Scale Ticket', href: `${prefix}/weighbridge`, icon: Scale },
              { label: 'Record OES Lab Assay', href: `${prefix}/lab`, icon: FlaskConical },
              { label: 'Inspect Refractory CMMS', href: `${prefix}/cmms`, icon: Wrench },
              { label: 'Peak Tariff EMS Load', href: `${prefix}/ems`, icon: Zap },
              { label: 'Edge IoT Gateways', href: `${prefix}/edge`, icon: Cpu },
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
