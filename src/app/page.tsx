'use client';

import React from 'react';
import Link from 'next/link';
import {
  Flame,
  Cpu,
  TrendingUp,
  Truck,
  BellRing,
  Scale,
  FlaskConical,
  Wrench,
  Zap,
  Landmark,
  Briefcase,
  Users,
  FileCheck2,
  ArrowRight,
  ShieldCheck,
  Radio,
} from 'lucide-react';
import { FoundaryLogo } from '@/components/ui/FoundaryLogo';

const PILLARS = [
  { num: '01', icon: Flame, title: 'Smelting MES Core', desc: 'Heat batch tracking, alloy recipes, dross loss, melt recovery % and QR bar/ingot stock.' },
  { num: '02', icon: Cpu, title: 'Legacy Edge Retrofit IoT', desc: 'Non-invasive CT clamps, Sialon thermocouples, RS-232 scales & 4G offline-buffered MQTT.' },
  { num: '03', icon: TrendingUp, title: 'LME & FX Pricing Engine', desc: 'Live Frankfurter v2 USD→GHS rates, LME spot feeds, FX spread buffers & spike alarms.' },
  { num: '04', icon: Wrench, title: 'Asset Maintenance (CMMS)', desc: 'Refractory lining heat cycles, crane/mold schedules & Edge-triggered breakdown WOs.' },
  { num: '05', icon: Zap, title: 'Energy Management (EMS)', desc: 'Real-time kWh/heat monitoring, peak-tariff warnings & shift-vs-shift efficiency.' },
  { num: '06', icon: Landmark, title: 'Multi-Currency ERP', desc: 'Waybill-to-invoice automation, realized FX gain/loss & live spot inventory revaluation.' },
  { num: '07', icon: FileCheck2, title: 'Compliance Vault (CMS)', desc: 'Versioned SOPs, MSDS sheets, ISO certificates & environmental audits with OCR search.' },
  { num: '08', icon: Briefcase, title: 'Commodity CRM & Quotes', desc: 'Buyer credit locks, 24h FX-locked quotes, Telegram approval & MTR attachment.' },
  { num: '09', icon: Users, title: '24/7 Shift HRMS', desc: 'Furnace shift rotations, attendance logs, high-heat PPE & safety cert expiry tracking.' },
  { num: '10', icon: Truck, title: 'GPS Fleet & Cargo POD', desc: 'Pulse live truck map, anti-theft highway geofences, 6-digit release PIN & photo POD.' },
  { num: '11', icon: BellRing, title: 'SMS & Telegram Alert Hub', desc: 'Interactive Telegram [Approve]/[Reject] cards with automatic regional SMS failover.' },
  { num: '12', icon: Scale, title: 'Weighbridge Automation', desc: 'Tamper-proof RS-232/RS-485 serial capture, moisture/impurity deductions & MoMo tickets.' },
  { num: '13', icon: FlaskConical, title: 'Metallurgy Lab & MTR', desc: 'OES spectrometer tolerances, dispatch QA gate lock & verifiable QR Mill Test Reports.' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* Pulse-style Glass Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-border">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <FoundaryLogo size={34} showWordmark />
          </Link>

          <div className="hidden md:flex items-center gap-7 text-sm text-muted-foreground">
            <a href="#pillars" className="hover:text-foreground transition-colors">13 Pillars</a>
            <a href="#edge-flow" className="hover:text-foreground transition-colors">Edge-to-ERP Flow</a>
            <Link href="/sms-consent" className="hover:text-foreground transition-colors">SMS Alerts</Link>
            <Link href="/driver" className="hover:text-foreground transition-colors">Driver App</Link>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/auth/login"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-4 py-2"
            >
              Sign in
            </Link>
            <Link
              href="/auth/register"
              className="text-sm font-semibold px-5 py-2.5 rounded-lg gradient-primary hover:opacity-90 transition-opacity shadow-lg shadow-primary/25"
            >
              Launch Plant →
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section (Pulse Layout in Foundary Molten Red) */}
      <section className="relative min-h-[86vh] flex flex-col items-center justify-center pt-28 pb-16 px-6 text-center">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div
            className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[900px] h-[900px] rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(239,35,60,0.12) 0%, transparent 62%)' }}
          />
          <div
            className="absolute bottom-1/4 right-1/4 w-[380px] h-[380px] rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(15,118,110,0.09) 0%, transparent 65%)' }}
          />
          <div className="absolute inset-0 grid-bg opacity-45" />
        </div>

        <div className="relative max-w-5xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 bg-primary/10 text-primary text-xs sm:text-sm font-bold shadow-sm">
            <Radio className="w-4 h-4 animate-pulse" />
            Multi-Tenant Industrial SaaS + Legacy Furnace Edge IoT (HaaS)
          </div>

          <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-[0.95] text-foreground">
            Smelt smarter.<br />
            Price in live FX.<br />
            Track every ingot.<br />
            <span className="gradient-text">Control every furnace.</span>
          </h1>

          <p className="text-base md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Built for iron, aluminum, and non-ferrous metal foundries operating in high-FX-volatility markets.
            Retrofit legacy furnaces with DIN-rail sensors, protect USD→GHS margins in real time, and lock cargo chain of custody to instant ERP invoicing.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link
              href="/auth/login"
              className="px-8 py-4 rounded-xl gradient-primary font-semibold text-base glow hover:opacity-90 transition-all shadow-2xl shadow-primary/30 inline-flex items-center gap-2"
            >
              Enter Foundry Command Center <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/auth/register"
              className="px-8 py-4 rounded-xl bg-card text-foreground font-semibold text-base border border-border shadow-sm hover:shadow-md hover:bg-secondary transition-all"
            >
              Register New Plant
            </Link>
          </div>

          {/* Live Formula Strip */}
          <div className="max-w-3xl mx-auto pt-4">
            <div className="glass rounded-2xl border border-border px-5 py-3.5 text-xs sm:text-sm font-mono text-foreground flex flex-wrap items-center justify-center gap-2">
              <span className="text-primary font-bold">Customer Quote</span>
              <span>=</span>
              <span>(Live LME Spot + Alloy Premium)</span>
              <span>×</span>
              <span>(Live USD/GHS FX + Buffer %)</span>
            </div>
          </div>
        </div>

        {/* Pulse-style Floating Dashboard Mockup */}
        <div className="relative mt-16 max-w-6xl mx-auto w-full animate-float">
          <div className="relative glass rounded-2xl border border-border overflow-hidden shadow-2xl glow">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-foreground/5">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-red-500" />
                <div className="w-3 h-3 rounded-full bg-amber-400" />
                <div className="w-3 h-3 rounded-full bg-emerald-500" />
              </div>
              <div className="flex-1 mx-4 h-6 rounded bg-background/70 border border-border flex items-center px-3 text-xs text-muted-foreground font-mono">
                foundary.hypertron.ai/dashboard
              </div>
              <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> MQTT-TLS Live
              </span>
            </div>

            <div className="bg-background grid grid-cols-1 md:grid-cols-5 min-h-[280px] text-left">
              <div className="hidden md:block col-span-1 border-r border-border px-3 py-3 space-y-1 bg-card">
                <div className="flex items-center gap-2 mb-3 px-1">
                  <FoundaryLogo size={18} />
                  <span className="text-xs font-bold text-foreground">Foundary</span>
                </div>
                {['Command Center', 'Smelting MES', 'Edge IoT & SCADA', 'Commodities & FX', 'Weighbridge', 'Lab & MTR', 'Fleet GPS Map', 'SMS & Telegram'].map(
                  (label, i) => (
                    <div
                      key={label}
                      className={`h-7 rounded-md px-2.5 flex items-center text-[11px] font-medium ${
                        i === 0 ? 'bg-primary/15 text-primary border border-primary/25' : 'text-muted-foreground'
                      }`}
                    >
                      {label}
                    </div>
                  )
                )}
              </div>

              <div className="col-span-4 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-foreground">Volta Alloy Smelters — Tema Free Zone</div>
                    <div className="text-xs text-muted-foreground">LME Aluminum $3,119/MT · USD/GHS 15.85 (+2.5% buffer = 16.25)</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/20 text-primary text-xs font-semibold">
                    3 Furnaces Active · 2 Trucks En Route
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Avg Melt Recovery', value: '88.4%', sub: '11.6% dross loss', color: 'text-emerald-600' },
                    { label: 'Furnace #1 Bath', value: '742°C', sub: 'CT: 412 kW · Melting', color: 'text-primary' },
                    { label: 'Edge Cost / kg', value: '$2.41', sub: 'GHS 39.16/kg true cost', color: 'text-foreground' },
                    { label: 'Active Dispatches', value: '2', sub: 'Tema → Accra Corridor', color: 'text-telemetry' },
                  ].map((k) => (
                    <div key={k.label} className="rounded-xl p-3.5 border border-border bg-card">
                      <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{k.label}</div>
                      <div className={`text-xl font-bold mt-1 ${k.color}`}>{k.value}</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">{k.sub}</div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border bg-card p-3.5">
                    <div className="text-xs font-bold text-foreground mb-2">Cross-Pillar Live Stream</div>
                    <div className="space-y-1.5 text-[11px] text-muted-foreground">
                      <div>• <strong className="text-foreground">HT-2026-041 (Al 6063)</strong> — 4,820 kg charged → 4,265 kg billets (88.5%)</div>
                      <div>• <strong className="text-foreground">MTR-2026-089</strong> — OES Assay Passed · Dispatch Gate Pass Unlocked</div>
                      <div>• <strong className="text-foreground">WB-TRK-118</strong> — RS-232 Net 6,410 kg · MoMo SMS sent to scrap vendor</div>
                    </div>
                  </div>
                  <div className="rounded-xl border border-border bg-card p-3.5">
                    <div className="text-xs font-bold text-foreground mb-2">Pulse SMS & Telegram Failover</div>
                    <div className="space-y-1.5 text-[11px] text-muted-foreground">
                      <div>• <span className="text-sky-600 font-semibold">Telegram</span> — Quote QT-409 (GHS 284,500) sent with [Approve]/[Reject]</div>
                      <div>• <span className="text-emerald-600 font-semibold">SMS Failover</span> — Buyer 30-min ETA + 6-digit PIN 482910 delivered</div>
                      <div>• <span className="text-primary font-semibold">Alert Guard</span> — Furnace #2 thermocouple threshold armed at 780°C</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 13 Pillars Grid */}
      <section id="pillars" className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="text-xs font-bold uppercase tracking-widest text-primary mb-2">Complete Industrial Backbone</div>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground">All 13 Functional Pillars, Unified</h2>
          <p className="text-sm text-muted-foreground mt-2">
            Every operation from scrap weighbridge intake to molten furnace sensors, OES metallurgy lab, highway GPS tracking, and multi-currency ERP invoicing.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PILLARS.map((p) => {
            const Icon = p.icon;
            return (
              <div key={p.num} className="rounded-2xl border border-border bg-card p-5 hover:border-primary/40 transition-all shadow-xs">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-mono font-bold text-muted-foreground">PILLAR {p.num}</span>
                </div>
                <h3 className="text-base font-bold text-foreground">{p.title}</h3>
                <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{p.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Cross-Pillar Data Flows */}
      <section id="edge-flow" className="max-w-7xl mx-auto px-6 pb-24">
        <div className="rounded-3xl border border-border bg-card p-8 sm:p-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: 'Flow 01',
              title: 'Legacy Floor → Live Costing',
              body: 'RS-232 floor scale logs scrap weight → split-core CT clamp detects melt start & kWh → Sialon thermocouple streams bath temperature → MES calculates exact yield % and true GHS/USD unit cost per kg.',
            },
            {
              step: 'Flow 02',
              title: 'Real-Time Margin Quoting',
              body: 'Sales rep quotes bars in Accra → system checks Edge-verified cost vs. live LME Aluminum spot + Frankfurter USD/GHS rate + FX buffer → locks 24h quote → fires Telegram [Approve]/[Reject] + SMS.',
            },
            {
              step: 'Flow 03',
              title: 'Tamper-Proof Dispatch → Invoice',
              body: 'Gate pass unlocks only when weighbridge net weight matches MES bundle weight & MTR QA passes → Pulse GPS map tracks truck → buyer 6-digit PIN + POD photo auto-posts multi-currency ERP tax invoice.',
            },
          ].map((f) => (
            <div key={f.step} className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-primary uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4" /> {f.step}
              </div>
              <h3 className="text-lg font-bold text-foreground">{f.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-10 px-6 bg-card">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <FoundaryLogo size={26} showWordmark />
            <span className="text-xs text-muted-foreground">© 2026 Hypertron Technologies · foundary.hypertron.ai</span>
          </div>
          <div className="flex items-center gap-6 text-xs text-muted-foreground">
            <Link href="/auth/login" className="hover:text-foreground">Sign in</Link>
            <Link href="/sms-consent" className="hover:text-foreground">SMS Terms</Link>
            <Link href="/driver" className="hover:text-foreground">Driver App</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
