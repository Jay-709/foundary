'use client';

import React, { useEffect, useState } from 'react';
import { Flame, TrendingUp, Users, Truck, CheckCircle2, ShieldCheck, Radio } from 'lucide-react';
import { FoundaryLogo } from '@/components/ui/FoundaryLogo';

/**
 * Interactive Hero OS Simulator (4 auto-cycling & clickable stages):
 *   1. Smelting Floor & Legacy Edge IoT SCADA
 *   2. CRM — Customer Relationship Management & Live USD/GHS FX Quote
 *   3. ERM — Employee Relationship Management, 24/7 Shifts & High-Heat PPE
 *   4. Pulse GPS Cargo Telemetry & Auto-Invoicing
 */
const STAGES = [
  { id: 'scada', badge: '01 Smelting & Edge', icon: Flame, subtitle: 'Legacy furnace CT clamps, thermocouples & yield costing' },
  { id: 'crm', badge: '02 CRM & FX Desk', icon: TrendingUp, subtitle: 'Customer Relationship Management + LME & USD/GHS quotes' },
  { id: 'erm', badge: '03 ERM & Shifts', icon: Users, subtitle: 'Employee Relationship Management, 24/7 rosters & PPE' },
  { id: 'fleet', badge: '04 Fleet & POD', icon: Truck, subtitle: 'Pulse GPS highway geofences, 6-digit PIN & ERP invoice' },
];

export function FoundaryOsLiveSimulator() {
  const [stage, setStage] = useState(0);
  const [temp, setTemp] = useState(742);

  useEffect(() => {
    const id = setInterval(() => setStage((s) => (s + 1) % STAGES.length), 5500);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const id = setInterval(() => setTemp((t) => (t >= 752 ? 738 : t + 2)), 1400);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="rounded-2xl border border-border bg-card shadow-2xl overflow-hidden text-left">
      {/* Window Chrome */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-foreground/[0.03]">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          </div>
          <div className="ml-2 flex items-center gap-1.5">
            <FoundaryLogo size={15} />
            <span className="text-[11px] font-mono font-semibold text-muted-foreground">foundary.hypertron.ai / os</span>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-600 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
          <Radio className="w-3 h-3 animate-pulse" /> MQTT-TLS Live
        </span>
      </div>

      {/* Stage Tabs */}
      <div className="grid grid-cols-4 border-b border-border bg-muted/20">
        {STAGES.map((st, idx) => {
          const Icon = st.icon;
          const active = stage === idx;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setStage(idx)}
              className={`px-2 py-2.5 text-center border-b-2 transition-all flex items-center justify-center gap-1.5 ${
                active
                  ? 'border-primary bg-primary/[0.07] text-primary font-bold'
                  : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-foreground/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[10px] uppercase tracking-wider truncate">{st.badge}</span>
            </button>
          );
        })}
      </div>

      {/* Interactive Graphic Body */}
      <div className="p-5 min-h-[296px] flex flex-col justify-between bg-card">
        {stage === 0 && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-foreground">Reverberatory Furnace #1 · Live SCADA</div>
                <div className="text-[11px] text-muted-foreground">DIN-Rail Edge Box · Type-K Thermocouple + 600A CT Clamp</div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-primary/15 text-primary text-[10px] font-bold font-mono">
                HT-2026-041 · MELTING
              </span>
            </div>

            {/* Live Thermal Gauge + Waveform SVG */}
            <div className="grid grid-cols-3 gap-3 items-center">
              <div className="rounded-xl border border-border bg-background p-3 flex flex-col items-center justify-center">
                <svg viewBox="0 0 120 74" className="w-24 h-16">
                  <path d="M 12 64 A 48 48 0 0 1 108 64" fill="none" stroke="rgba(148,163,184,0.22)" strokeWidth="10" strokeLinecap="round" />
                  <path
                    d="M 12 64 A 48 48 0 0 1 97 34"
                    fill="none"
                    stroke="url(#moltenArc)"
                    strokeWidth="10"
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="moltenArc" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#f59e0b" />
                      <stop offset="60%" stopColor="#ef233c" />
                      <stop offset="100%" stopColor="#b91c1c" />
                    </linearGradient>
                  </defs>
                  <text x="60" y="54" textAnchor="middle" className="fill-foreground font-mono font-bold text-[16px]">
                    {temp}°C
                  </text>
                  <text x="60" y="68" textAnchor="middle" className="fill-muted-foreground text-[8px]">
                    LIMIT 780°C
                  </text>
                </svg>
              </div>
              <div className="col-span-2 rounded-xl border border-border bg-background p-3 space-y-2">
                <div className="flex justify-between text-[11px]">
                  <span className="text-muted-foreground font-medium">CT Power &amp; Yield Curve</span>
                  <span className="font-mono font-bold text-telemetry">418 kW · 88.5% Recovery</span>
                </div>
                <svg viewBox="0 0 260 56" className="w-full h-14">
                  <defs>
                    <linearGradient id="areaRed" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#EF233C" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#EF233C" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d="M0 44 Q 35 38, 65 26 T 135 20 T 205 14 T 260 18 L 260 56 L 0 56 Z" fill="url(#areaRed)" />
                  <path d="M0 44 Q 35 38, 65 26 T 135 20 T 205 14 T 260 18" fill="none" stroke="#EF233C" strokeWidth="2.5" />
                  <circle cx="205" cy="14" r="4" fill="#EF233C" />
                  <circle cx="205" cy="14" r="8" fill="#EF233C" opacity="0.25" />
                </svg>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[11px]">
              <div className="rounded-lg bg-background border border-border p-2.5">
                <div className="text-[9px] uppercase text-muted-foreground">Scrap Charged</div>
                <div className="font-mono font-bold text-foreground">4,820 kg</div>
              </div>
              <div className="rounded-lg bg-background border border-border p-2.5">
                <div className="text-[9px] uppercase text-muted-foreground">Good Billets</div>
                <div className="font-mono font-bold text-emerald-600">4,265 kg</div>
              </div>
              <div className="rounded-lg bg-background border border-border p-2.5">
                <div className="text-[9px] uppercase text-muted-foreground">Edge Cost/kg</div>
                <div className="font-mono font-bold text-primary">$2.29 USD</div>
              </div>
            </div>
          </div>
        )}

        {stage === 1 && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-foreground">CRM — Customer Relationship Management</div>
                <div className="text-[11px] text-muted-foreground">Live LME Spot + Frankfurter USD/GHS FX Quote Pipeline</div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 text-[10px] font-bold">
                34.3% Margin Locked
              </span>
            </div>

            {[
              { buyer: 'Accra Extrusions & Profiles', alloy: '5,000kg AL-6063 Billet', total: 'GHS 283,000', status: 'Telegram [Approve]', accent: 'bg-sky-500/15 text-sky-600' },
              { buyer: 'West Coast Cables Ltd.', alloy: '1,740kg CU-C110 Busbar', total: 'USD $21,840', status: 'MTR Attached ✓', accent: 'bg-emerald-500/15 text-emerald-600' },
              { buyer: 'Kumasi Foundry Supplies', alloy: '8,200kg FE-GG25 Ingot', total: 'GHS 148,900', status: 'Credit Guard Active', accent: 'bg-primary/15 text-primary' },
            ].map((row) => (
              <div key={row.buyer} className="rounded-xl border border-border bg-background p-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-foreground truncate">{row.buyer}</div>
                  <div className="text-[11px] text-muted-foreground truncate">{row.alloy} · <span className="font-mono font-semibold text-foreground">{row.total}</span></div>
                </div>
                <span className={`shrink-0 px-2 py-1 rounded-lg text-[10px] font-bold ${row.accent}`}>{row.status}</span>
              </div>
            ))}
          </div>
        )}

        {stage === 2 && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-foreground">ERM — Employee Relationship Management</div>
                <div className="text-[11px] text-muted-foreground">24/7 3-Shift Smelting Rosters, High-Heat PPE &amp; Certifications</div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-600 text-[10px] font-bold">
                98% PPE Compliant
              </span>
            </div>

            <div className="space-y-2.5">
              {[
                { shift: 'Morning Shift (06:00–14:00)', crew: '18 / 18 Checked In · Furnace #1 & Casting Bay', pct: 100, color: 'bg-emerald-500' },
                { shift: 'Afternoon Shift (14:00–22:00)', crew: '16 / 16 Checked In · Induction #2 & Lab OES', pct: 100, color: 'bg-primary' },
                { shift: 'Night Shift (22:00–06:00)', crew: '14 / 15 Scheduled · 1 Crane Cert Renewing', pct: 93, color: 'bg-amber-500' },
              ].map((s) => (
                <div key={s.shift} className="rounded-xl border border-border bg-background p-3 space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-foreground">{s.shift}</span>
                    <span className="font-mono font-bold text-foreground">{s.pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div className={`h-full rounded-full ${s.color}`} style={{ width: `${s.pct}%` }} />
                  </div>
                  <div className="text-[10px] text-muted-foreground">{s.crew}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {stage === 3 && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-foreground">Pulse GPS Cargo Telemetry &amp; Chain of Custody</div>
                <div className="text-[11px] text-muted-foreground">Tema Free Zone → Accra Motorway Approved Corridor</div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 text-[10px] font-bold">
                Gate Pass Unlocked
              </span>
            </div>

            {/* Stylized Highway Corridor SVG Map Graphic */}
            <div className="rounded-xl border border-border bg-slate-950 p-3 relative overflow-hidden">
              <svg viewBox="0 0 360 110" className="w-full h-28">
                {/* Grid */}
                <g stroke="rgba(148,163,184,0.12)" strokeWidth="1">
                  <line x1="0" y1="28" x2="360" y2="28" />
                  <line x1="0" y1="56" x2="360" y2="56" />
                  <line x1="0" y1="84" x2="360" y2="84" />
                  <line x1="90" y1="0" x2="90" y2="110" />
                  <line x1="180" y1="0" x2="180" y2="110" />
                  <line x1="270" y1="0" x2="270" y2="110" />
                </g>
                {/* Geofence Corridor Halo */}
                <path d="M 38 78 Q 130 68, 192 48 T 322 32" fill="none" stroke="rgba(15,118,110,0.28)" strokeWidth="20" strokeLinecap="round" />
                <path d="M 38 78 Q 130 68, 192 48 T 322 32" fill="none" stroke="#14b8a6" strokeWidth="2.5" strokeDasharray="6 5" />
                {/* Origin & Dest Nodes */}
                <circle cx="38" cy="78" r="7" fill="#EF233C" stroke="#fff" strokeWidth="2" />
                <text x="38" y="98" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontWeight="700">TEMA PLANT</text>
                <circle cx="322" cy="32" r="7" fill="#10b981" stroke="#fff" strokeWidth="2" />
                <text x="315" y="18" textAnchor="middle" fill="#a7f3d0" fontSize="9" fontWeight="700">ACCRA BUYER</text>
                {/* Live Truck Marker */}
                <circle cx="192" cy="48" r="14" fill="#EF233C" opacity="0.25" />
                <polygon points="192,38 200,54 192,50 184,54" fill="#EF233C" stroke="#fff" strokeWidth="1.5" transform="rotate(68 192 48)" />
                <rect x="132" y="12" width="128" height="22" rx="6" fill="#ffffff" />
                <text x="196" y="26" textAnchor="middle" fill="#0f172a" fontSize="8.5" fontWeight="700">GT 4821-24 · 58 km/h · ETA 22m</text>
              </svg>
            </div>

            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Buyer Release PIN 482910 → Auto ERP Tax Invoice
              </span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            </div>
          </div>
        )}

        {/* Footer Progress */}
        <div className="pt-3 mt-3 border-t border-border flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="truncate">{STAGES[stage].subtitle}</span>
          <span className="font-mono font-bold text-primary shrink-0 ml-2">{stage + 1} / {STAGES.length}</span>
        </div>
      </div>
    </div>
  );
}

/**
 * Full-width Animated Foundary OS Hardware-to-Cloud Architecture Schematic SVG
 * (Used on Landing Page & How It Works)
 */
export function FoundryArchitectureGraphic() {
  return (
    <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-sm overflow-x-auto">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-primary">Foundary OS End-to-End Architecture</span>
          <h3 className="text-lg font-bold text-foreground">From Legacy Analog Furnaces to Multi-Currency ERP &amp; Buyer POD</h3>
        </div>
        <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-primary/10 text-primary font-semibold">
          HaaS Edge Retrofit + Cloud SaaS
        </span>
      </div>

      <svg viewBox="0 0 960 220" className="w-full min-w-[700px] h-auto">
        <defs>
          <linearGradient id="flowRed" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#EF233C" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#0F766E" />
          </linearGradient>
        </defs>

        {/* Connecting Data Flow Lines */}
        <path d="M 168 106 L 236 106" stroke="url(#flowRed)" strokeWidth="3" strokeDasharray="6 4" />
        <path d="M 388 106 L 456 106" stroke="url(#flowRed)" strokeWidth="3" strokeDasharray="6 4" />
        <path d="M 608 106 L 676 106" stroke="url(#flowRed)" strokeWidth="3" strokeDasharray="6 4" />
        <path d="M 828 106 L 876 106" stroke="#10b981" strokeWidth="3" />

        {/* Stage 1: Legacy Floor */}
        <g transform="translate(16, 26)">
          <rect width="152" height="162" rx="16" className="fill-background stroke-border" strokeWidth="1.5" />
          <rect x="12" y="12" width="128" height="24" rx="8" fill="rgba(239,35,60,0.12)" />
          <text x="76" y="28" textAnchor="middle" fill="#EF233C" fontSize="10" fontWeight="800">01 · PLANT FLOOR</text>
          <text x="76" y="60" textAnchor="middle" className="fill-foreground" fontSize="12" fontWeight="700">Legacy Furnace</text>
          <text x="76" y="76" textAnchor="middle" className="fill-muted-foreground" fontSize="9.5">&amp; 60T Weighbridge</text>
          <rect x="14" y="92" width="124" height="22" rx="6" className="fill-card stroke-border" />
          <text x="76" y="106" textAnchor="middle" className="fill-foreground" fontSize="9">CT Clamp + Type-K °C</text>
          <rect x="14" y="120" width="124" height="22" rx="6" className="fill-card stroke-border" />
          <text x="76" y="134" textAnchor="middle" className="fill-foreground" fontSize="9">RS-232 Scale + OES Lab</text>
        </g>

        {/* Stage 2: DIN-Rail Edge Box */}
        <g transform="translate(236, 26)">
          <rect width="152" height="162" rx="16" className="fill-background stroke-primary/40" strokeWidth="1.8" />
          <rect x="12" y="12" width="128" height="24" rx="8" fill="rgba(239,35,60,0.16)" />
          <text x="76" y="28" textAnchor="middle" fill="#EF233C" fontSize="10" fontWeight="800">02 · EDGE HaaS</text>
          <text x="76" y="60" textAnchor="middle" className="fill-foreground" fontSize="12" fontWeight="700">DIN-Rail Gateway</text>
          <text x="76" y="76" textAnchor="middle" className="fill-muted-foreground" fontSize="9.5">Modbus · Node-RED</text>
          <rect x="14" y="92" width="124" height="22" rx="6" className="fill-card stroke-border" />
          <text x="76" y="106" textAnchor="middle" className="fill-foreground" fontSize="9">Offline Flash Buffer</text>
          <rect x="14" y="120" width="124" height="22" rx="6" className="fill-card stroke-border" />
          <text x="76" y="134" textAnchor="middle" className="fill-foreground" fontSize="9">4G SIM + MQTT-TLS</text>
        </g>

        {/* Stage 3: Foundary OS Core */}
        <g transform="translate(456, 16)">
          <rect width="152" height="182" rx="18" fill="#EF233C" />
          <text x="76" y="42" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="800" opacity="0.9">03 · CLOUD ENGINE</text>
          <text x="76" y="64" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="800">Foundary OS</text>
          <text x="76" y="82" textAnchor="middle" fill="#ffe4e6" fontSize="9.5">Smelting MES · EMS · CMMS</text>
          <rect x="14" y="96" width="124" height="22" rx="6" fill="rgba(255,255,255,0.18)" />
          <text x="76" y="110" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="700">CRM + Live USD/GHS FX</text>
          <rect x="14" y="124" width="124" height="22" rx="6" fill="rgba(255,255,255,0.18)" />
          <text x="76" y="138" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="700">ERM Shifts, PPE &amp; Payroll</text>
          <rect x="14" y="152" width="124" height="20" rx="6" fill="rgba(255,255,255,0.18)" />
          <text x="76" y="165" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="700">Multi-Currency ERP &amp; CMS</text>
        </g>

        {/* Stage 4: Fleet & Omnichannel */}
        <g transform="translate(676, 26)">
          <rect width="152" height="162" rx="16" className="fill-background stroke-border" strokeWidth="1.5" />
          <rect x="12" y="12" width="128" height="24" rx="8" fill="rgba(15,118,110,0.15)" />
          <text x="76" y="28" textAnchor="middle" fill="#0F766E" fontSize="10" fontWeight="800">04 · PULSE DELIVERY</text>
          <text x="76" y="60" textAnchor="middle" className="fill-foreground" fontSize="12" fontWeight="700">Fleet &amp; Alert Hub</text>
          <text x="76" y="76" textAnchor="middle" className="fill-muted-foreground" fontSize="9.5">Pulse GPS + SMS/Telegram</text>
          <rect x="14" y="92" width="124" height="22" rx="6" className="fill-card stroke-border" />
          <text x="76" y="106" textAnchor="middle" className="fill-foreground" fontSize="9">Driver Offline GPS App</text>
          <rect x="14" y="120" width="124" height="22" rx="6" className="fill-card stroke-border" />
          <text x="76" y="134" textAnchor="middle" className="fill-foreground" fontSize="9">6-Digit PIN &amp; Photo POD</text>
        </g>

        {/* Stage 5: Verified Outcome */}
        <g transform="translate(876, 56)">
          <rect width="72" height="100" rx="14" fill="rgba(16,185,129,0.12)" stroke="#10b981" strokeWidth="1.5" />
          <text x="36" y="42" textAnchor="middle" fill="#059669" fontSize="18" fontWeight="800">✓</text>
          <text x="36" y="64" textAnchor="middle" fill="#059669" fontSize="9.5" fontWeight="700">Auto ERP</text>
          <text x="36" y="78" textAnchor="middle" fill="#059669" fontSize="9.5" fontWeight="700">Tax Invoice</text>
        </g>
      </svg>
    </div>
  );
}
