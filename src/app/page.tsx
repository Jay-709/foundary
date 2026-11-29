'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Flame,
  Briefcase,
  Users,
  Truck,
  TrendingUp,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Cpu,
  Radio,
} from 'lucide-react';
import { MarketingNavbar, MarketingFooter } from '@/components/marketing/MarketingNavFooter';
import { MoltenMeshCanvas } from '@/components/graphics/MoltenMeshCanvas';
import { FoundaryOsLiveSimulator, FoundryArchitectureGraphic } from '@/components/graphics/FoundryIllustrations';
import { RevealOnScroll, AnimatedCounter } from '@/components/ui/MotionPrimitives';
import { FOUNDRY_CAPABILITIES } from '@/lib/capabilities';

const SUITE_SPOTLIGHTS = [
  {
    id: 'mes-edge',
    label: 'Smelting MES & Edge IoT',
    icon: Flame,
    eyebrow: 'PILLARS 01, 02, 05, 11 & 12',
    headline: 'Turn legacy analog furnaces and weighbridges into real-time digital profit centers.',
    summary:
      'Clamp split-core CT sensors, Sialon thermocouples, and RS-232 weighbridge serial taps onto existing equipment without touching furnace controls. Foundary OS buffers offline on DIN-rail flash and automatically computes melt recovery %, dross loss, and exact USD/GHS cost per kg.',
    metric: '88.5% Avg Yield',
    metricSub: 'Edge-verified per heat with auto overheat WOs',
    bullets: [
      'Furnace heat recipes, scrap charge logs & QR-tagged bar/ingot/billet batches',
      'DIN-rail ThingsBoard Gateway / Node-RED / PyModbus & pySerial offline sync',
      'Live CT kWh energy metering, peak-tariff alerts & refractory lining wear CMMS',
      'Tamper-proof RS-232 truck & floor scale capture with impurity/moisture deductions',
    ],
  },
  {
    id: 'crm-fx',
    label: 'CRM — Customer Relationship Management',
    icon: Briefcase,
    eyebrow: 'CUSTOMER RELATIONSHIP MANAGEMENT + LIVE LME & FX',
    headline: 'Manage every metal buyer, alloy tolerance, credit lock, and FX-protected quote in one CRM.',
    summary:
      'Built specifically for metal sales desks navigating rapid currency swings (USD→GHS, NGN, INR, EUR). Protect margins using live LME spot rates, Frankfurter v2 exchange feeds, automatic 24-hour quote expiration locks, buyer credit limits, and interactive Telegram approvals.',
    metric: '24h FX Lock',
    metricSub: 'Zero unhedged quote leakage across volatile FX markets',
    bullets: [
      'Complete metal buyer CRM with alloy chemical spec tolerances & order history',
      'One-click buyer credit limit lock guardrails before quotes or dispatches issue',
      'Dynamic formula: (Live Metal Spot + Alloy Premium) × (Live FX + Spread Buffer)',
      'Automatic EN 10204 3.1 Mill Test Report (MTR) attachment & Telegram [Approve]/[Reject]',
    ],
  },
  {
    id: 'erm-hrms',
    label: 'ERM — Employee Relationship Management',
    icon: Users,
    eyebrow: 'EMPLOYEE RELATIONSHIP MANAGEMENT & 24/7 SAFETY',
    headline: 'Run 24/7 three-shift furnace crews, biometric attendance, high-heat PPE, and certifications effortlessly.',
    summary:
      'Foundary OS includes full Employee Relationship Management (ERM / HRMS) tailored to heavy smelting plants — ensuring only certified, PPE-verified technicians operate high-temperature furnaces and overhead ladle cranes across Morning, Afternoon, and Night rotations.',
    metric: '24/7 Rosters',
    metricSub: 'Shift handovers, PPE verification & cert expiry alerts',
    bullets: [
      'Full employee directory with role-based portals (Owner, Admin, Manager, Operator, Driver)',
      '24/7 Morning / Afternoon / Night furnace zone scheduling & clock-in/out attendance',
      'High-heat aluminized PPE issuance logs & OSHA/crane license expiration alerts',
      'Overtime tracking, hourly rate management & shift-vs-shift smelting efficiency metrics',
    ],
  },
  {
    id: 'fleet-erp',
    label: 'Pulse GPS Fleet, Alerts & Multi-Currency ERP',
    icon: Truck,
    eyebrow: 'CHAIN OF CUSTODY TO INSTANT TAX INVOICING',
    headline: 'Lock cargo dispatch to QA approval, track haulers live, and auto-post ERP invoices on POD.',
    summary:
      'Powered by Pulse’s battle-tested spatial tracking and SMS/Telegram alerting engine. Gate passes unlock only when OES lab QA passes and weighbridge weights match — then drivers stream offline-capable GPS until the buyer’s 6-digit release PIN auto-issues the final tax invoice.',
    metric: '100% Traceable',
    metricSub: 'Gate pass → GPS highway corridor → 6-digit PIN → ERP GL',
    bullets: [
      'Pulse Leaflet live map with gliding directional markers & approved highway geofences',
      'Anti-theft >15m unscheduled stop alarms routed via Pulse SMS + Telegram failover',
      'Public buyer live tracking page (/track/[token]) & QR MTR verification (/verify/[code])',
      'Automated waybill-to-invoice conversion, realized FX gain/loss & LME stock revaluation',
    ],
  },
];

export default function LandingPage() {
  const [activeSuite, setActiveSuite] = useState('crm-fx');
  const spotlight = SUITE_SPOTLIGHTS.find((s) => s.id === activeSuite) || SUITE_SPOTLIGHTS[0];
  const SpotIcon = spotlight.icon;

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      <MarketingNavbar />

      {/* ── HERO WITH ANIMATED MOLTEN WEBGL RIBBON + LIVE OS SIMULATOR ── */}
      <section className="relative pt-24 pb-20 px-6 overflow-hidden">
        <div
          className="absolute inset-x-0 top-0 h-[560px] sm:h-[600px] overflow-hidden pointer-events-none"
          style={{ clipPath: 'polygon(0 0, 100% 0, 100% 80%, 0 100%)' }}
        >
          <MoltenMeshCanvas variant="hero" speed={1.1} />
          <div className="absolute inset-0 bg-gradient-to-br from-slate-950/45 via-red-950/25 to-transparent" />
          <div className="absolute inset-0 grid-bg opacity-20" />
        </div>

        <div className="relative max-w-7xl mx-auto pt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Executive Copy */}
          <div className="lg:col-span-6 space-y-6 text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 text-slate-900 text-xs font-bold shadow-lg">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              Foundary OS · Full Foundry Management Platform (SaaS + HaaS)
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight leading-[1.03] text-white drop-shadow-[0_2px_18px_rgba(15,23,42,0.35)]">
              Foundary OS for full foundry management.
            </h1>

            <p className="text-base sm:text-lg text-white/92 leading-relaxed max-w-xl drop-shadow-[0_1px_10px_rgba(15,23,42,0.28)]">
              One unified industrial operating system combining <strong>Smelting MES</strong>,{' '}
              <strong>Legacy Edge IoT</strong>, <strong>Live LME &amp; USD/GHS FX</strong>,{' '}
              <strong>CRM (Customer Relationship Management)</strong>,{' '}
              <strong>ERM (Employee Relationship Management)</strong>,{' '}
              <strong>Pulse GPS Fleet Tracking</strong>, and <strong>Multi-Currency ERP</strong>.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                href="/auth/register"
                className="px-7 py-3.5 rounded-xl bg-white text-slate-950 hover:bg-slate-100 font-bold text-sm shadow-2xl inline-flex items-center gap-2 transition-all"
              >
                Launch Your Foundry OS <ArrowRight className="w-4 h-4 text-primary" />
              </Link>
              <Link
                href="/auth/login"
                className="px-7 py-3.5 rounded-xl bg-slate-950/45 backdrop-blur-md text-white border border-white/25 hover:bg-slate-950/65 font-semibold text-sm transition-all"
              >
                Sign in to Demo Plant →
              </Link>
            </div>

            {/* Trust & Live Feature Strip */}
            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-white/90 font-medium">
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-emerald-300" /> Multi-Tenant Appwrite Cloud</span>
              <span className="inline-flex items-center gap-1.5"><Cpu className="w-4 h-4 text-amber-300" /> Non-Invasive DIN-Rail Edge Kits</span>
              <span className="inline-flex items-center gap-1.5"><Radio className="w-4 h-4 text-sky-300" /> Pulse SMS + Telegram Failover</span>
            </div>
          </div>

          {/* Right Live Interactive Foundary OS Simulator Graphic */}
          <div className="lg:col-span-6">
            <FoundaryOsLiveSimulator />
          </div>
        </div>
      </section>

      {/* ── PULSE METRICS BAND WITH ANIMATED COUNTERS ── */}
      <section className="py-14 border-y border-border bg-card">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          <div>
            <div className="text-4xl font-bold gradient-text" style={{ fontFamily: 'Space Grotesk' }}>
              <AnimatedCounter target={13} />
            </div>
            <div className="text-xs sm:text-sm text-muted-foreground mt-1 font-medium">Unified Foundry Modules (incl. CRM &amp; ERM)</div>
          </div>
          <div>
            <div className="text-4xl font-bold gradient-text" style={{ fontFamily: 'Space Grotesk' }}>
              <AnimatedCounter target={99.9} decimals={1} suffix="%" />
            </div>
            <div className="text-xs sm:text-sm text-muted-foreground mt-1 font-medium">Plant Uptime &amp; Offline Flash Buffering</div>
          </div>
          <div>
            <div className="text-4xl font-bold gradient-text" style={{ fontFamily: 'Space Grotesk' }}>
              &lt; <AnimatedCounter target={50} suffix="ms" />
            </div>
            <div className="text-xs sm:text-sm text-muted-foreground mt-1 font-medium">MQTT-TLS Edge &amp; GPS Telemetry Sync</div>
          </div>
          <div>
            <div className="text-4xl font-bold gradient-text" style={{ fontFamily: 'Space Grotesk' }}>
              <AnimatedCounter target={24} suffix="h" />
            </div>
            <div className="text-xs sm:text-sm text-muted-foreground mt-1 font-medium">Auto-Expiring USD→GHS FX Quote Lock</div>
          </div>
        </div>
      </section>

      {/* ── INTERACTIVE SUITE SPOTLIGHT (SPOTLIGHTING CRM, ERM, MES/EDGE, FLEET/ERP) ── */}
      <section className="max-w-7xl mx-auto px-6 py-20 space-y-10">
        <RevealOnScroll>
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-primary/25 bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider">
              Complete Operating System
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground">
              Every department inside your foundry — engineered to work as one.
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Replace disconnected spreadsheets, WhatsApp quotes, and manual weighbridge tickets with a single Pulse-powered SaaS operating system.
            </p>
          </div>
        </RevealOnScroll>

        {/* Interactive Suite Tabs */}
        <div className="flex flex-wrap justify-center gap-2">
          {SUITE_SPOTLIGHTS.map((s) => {
            const Icon = s.icon;
            const active = s.id === activeSuite;
            return (
              <button
                key={s.id}
                onClick={() => setActiveSuite(s.id)}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-all border ${
                  active
                    ? 'gradient-primary border-transparent shadow-lg shadow-primary/25'
                    : 'bg-card border-border text-muted-foreground hover:text-foreground hover:border-primary/40'
                }`}
              >
                <Icon className="w-4 h-4" />
                {s.label}
              </button>
            );
          })}
        </div>

        {/* Spotlight Detail Card */}
        <div className="rounded-3xl border border-border bg-card p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-sm">
          <div className="lg:col-span-7 space-y-4">
            <div className="text-xs font-bold uppercase tracking-widest text-primary">{spotlight.eyebrow}</div>
            <h3 className="text-2xl sm:text-3xl font-bold text-foreground leading-tight">{spotlight.headline}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{spotlight.summary}</p>
            <ul className="space-y-2.5 pt-2">
              {spotlight.bullets.map((b) => (
                <li key={b} className="flex items-start gap-2.5 text-xs sm:text-sm text-foreground">
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
            <div className="pt-3 flex flex-wrap gap-3">
              <Link href="/features" className="px-5 py-2.5 rounded-xl gradient-primary text-xs font-semibold inline-flex items-center gap-1.5">
                Explore All 13 Modules <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link href="/how-it-works" className="px-5 py-2.5 rounded-xl border border-border bg-background hover:bg-secondary text-xs font-semibold">
                See How Foundary OS Works
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-primary/25 bg-background p-6 space-y-5 relative overflow-hidden">
              <div
                className="absolute -right-12 -top-12 w-44 h-44 rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(239,35,60,0.18) 0%, transparent 70%)' }}
              />
              <div className="w-12 h-12 rounded-2xl gradient-primary flex items-center justify-center shadow-lg shadow-primary/25">
                <SpotIcon className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="text-3xl font-bold text-foreground" style={{ fontFamily: 'Space Grotesk' }}>
                  {spotlight.metric}
                </div>
                <div className="text-xs text-muted-foreground mt-1">{spotlight.metricSub}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-card border border-border font-mono text-[11px] space-y-1 text-muted-foreground">
                <div className="text-primary font-bold">LIVE FORMULA GUARD</div>
                <div className="text-foreground">Quote = (LME Spot + Premium) × (Live FX + Buffer)</div>
                <div className="text-emerald-600">✓ Verified against Edge CT + Scrap Cost/kg</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── ARCHITECTURE SCHEMATIC GRAPHIC ── */}
      <section className="max-w-7xl mx-auto px-6 pb-20">
        <RevealOnScroll>
          <FoundryArchitectureGraphic />
        </RevealOnScroll>
      </section>

      {/* ── ALL 13 MODULES OVERVIEW (EXPLICIT CRM & ERM LISTED) ── */}
      <section className="max-w-7xl mx-auto px-6 pb-20 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-primary">13 Integrated Pillars</div>
            <h2 className="text-3xl font-bold text-foreground mt-1">
              Full-Stack Foundry OS — Including CRM &amp; ERM
            </h2>
          </div>
          <Link href="/features" className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1">
            Detailed Feature Breakdown <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FOUNDRY_CAPABILITIES.map((c) => {
            const Icon = c.icon;
            const highlight = c.key === 'crm' || c.key === 'erm';
            return (
              <div
                key={c.key}
                className={`rounded-2xl border p-5 transition-all hover:shadow-md ${
                  highlight
                    ? 'border-primary/40 bg-card ring-1 ring-primary/15'
                    : 'border-border bg-card hover:border-primary/35'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${c.accentClass}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-muted text-muted-foreground uppercase">
                    {c.pillar} · {c.badge}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-foreground">{c.title}</h3>
                <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{c.desc}</p>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {c.tags.map((t) => (
                    <span key={t} className="text-[10px] px-2 py-0.5 rounded bg-background border border-border text-muted-foreground">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── PULSE-STYLE GLOWING CTA SECTION ── */}
      <section className="py-20 px-6 text-center">
        <div className="max-w-4xl mx-auto">
          <div className="relative rounded-3xl p-10 sm:p-14 border border-primary/30 overflow-hidden shadow-2xl glow">
            <div className="absolute inset-0 pointer-events-none">
              <MoltenMeshCanvas variant="cta" speed={0.8} />
              <div className="absolute inset-0 bg-slate-950/50" />
            </div>
            <div className="relative space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/15 border border-white/25 text-white text-xs font-bold">
                <TrendingUp className="w-3.5 h-3.5" /> Ready in Days — No Furnace PLC Overhaul Required
              </div>
              <h2 className="text-3xl sm:text-5xl font-bold text-white leading-tight">
                Ready to run your plant on<br />Foundary OS?
              </h2>
              <p className="text-white/85 text-sm sm:text-base max-w-xl mx-auto">
                Unify Smelting MES, Legacy Edge IoT, CRM, ERM, Pulse GPS Cargo Tracking, SMS/Telegram Alerts, and Multi-Currency ERP in one cloud platform.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  href="/auth/register"
                  className="px-8 py-4 rounded-xl bg-white text-slate-950 font-bold text-sm hover:bg-slate-100 shadow-2xl inline-flex items-center gap-2"
                >
                  Start Free Plant Workspace <ArrowRight className="w-4 h-4 text-primary" />
                </Link>
                <Link
                  href="/pricing"
                  className="px-8 py-4 rounded-xl bg-white/15 backdrop-blur-md text-white border border-white/25 font-semibold text-sm hover:bg-white/25"
                >
                  View Plans &amp; Edge Kits →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
