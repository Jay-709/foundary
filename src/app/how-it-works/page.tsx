'use client';

import React from 'react';
import Link from 'next/link';
import { MonitorSmartphone, Cpu, Smartphone, BellRing, ArrowRight } from 'lucide-react';
import { MarketingNavbar, MarketingFooter } from '@/components/marketing/MarketingNavFooter';
import { FoundryArchitectureGraphic } from '@/components/graphics/FoundryIllustrations';

const SURFACES = [
  {
    id: 'foundary-web',
    badge: 'Foundary OS Web',
    icon: MonitorSmartphone,
    chip: 'bg-red-500/10 border border-red-500/20',
    iconClass: 'text-red-500',
    title: 'The full-foundry management command center',
    tagline: 'Run Smelting MES, CRM (Customer Relationship Management), ERM (Employee Relationship Management), Live FX & Multi-Currency ERP from one browser.',
    steps: [
      ['01', 'Launch your plant workspace', 'Create your isolated multi-tenant foundry workspace as Owner, set your local currency (GHS, NGN, INR, EUR) and FX spread buffer, and invite staff across 5 role portals.'],
      ['02', 'Configure recipes, CRM & ERM', 'Define Alloy Recipes and OES tolerances, onboard metal buyers with credit limit locks in CRM, and schedule 24/7 three-shift furnace crews with PPE tracking in ERM.'],
      ['03', 'Operate in real time', 'Track live furnace heats, approve FX-locked quotes, monitor trucks on the Pulse GPS map, and auto-post ERP tax invoices & realized FX gain/loss the instant cargo delivers.'],
    ],
    highlights: ['Smelting MES', 'Customer CRM', 'Employee ERM', 'Live USD→GHS FX', 'Multi-Currency ERP', 'Compliance CMS'],
    connects: 'Receives live sensor telemetry from Foundary Edge Box, GPS & POD from Foundary Driver App, and dispatches alerts via Foundary Alert Hub.',
  },
  {
    id: 'foundary-edge',
    badge: 'Foundary Edge Box (HaaS)',
    icon: Cpu,
    chip: 'bg-amber-500/10 border border-amber-500/20',
    iconClass: 'text-amber-600',
    title: 'Non-invasive legacy furnace & weighbridge retrofit',
    tagline: 'Clamp sensors onto older analog furnaces and RS-232 scales with zero PLC downtime — buffered locally during power or internet cuts.',
    steps: [
      ['01', 'Clamp & plug in', 'Clip split-core CT power clamps around furnace feeds, drop Sialon thermocouples or IR pyrometers over the bath, and tap RS-232 serial lines on truck/floor scales.'],
      ['02', 'Filter & buffer locally', 'ThingsBoard Gateway, Node-RED, PyModbus, and pySerial smooth scale bounce locally and queue all readings onto DIN-rail flash storage if factory Wi-Fi drops.'],
      ['03', 'Auto-cost & guard safety', 'Encrypted MQTT-TLS / HTTPS sync feeds true kWh & scrap weights into MES heats, while >780°C overheat spikes auto-open CMMS work orders and trigger SMS/Telegram alarms.'],
    ],
    highlights: ['CT Power Clamps', 'Sialon Thermocouples', 'RS-232 Weighbridge', 'Local Flash Buffer', '4G SIM Failover'],
    connects: 'Streams live furnace SCADA, kWh energy, and tamper-proof weighbridge tickets straight into Foundary OS Web.',
  },
  {
    id: 'foundary-driver',
    badge: 'Foundary Driver App',
    icon: Smartphone,
    chip: 'bg-teal-500/10 border border-teal-500/20',
    iconClass: 'text-teal-600',
    title: 'Offline-first GPS tracking & digital POD (Pulse Engine)',
    tagline: 'Turn any third-party hauler’s smartphone into an anti-theft cargo tracker with highway geofences and 6-digit buyer release PINs.',
    steps: [
      ['01', 'Gate pass unlocks on QA + weight match', 'Trucks clear the foundry gate only when OES Lab MTR passes and weighbridge net weight matches the MES finished batch weight.'],
      ['02', 'Store-and-forward highway GPS', 'The Driver App logs breadcrumbs continuously and caches fixes during highway dead zones, alerting security if an unscheduled stop exceeds 15 minutes.'],
      ['03', 'Verify 6-digit PIN & offload POD', 'Buyers track live arrival via SMS link and hand the driver their 6-digit release PIN. Submitting PIN + offload photo confirms POD and auto-generates the ERP invoice.'],
    ],
    highlights: ['Pulse Leaflet Map', 'Offline Store-and-Forward', 'Highway Geofences', '6-Digit Release PIN', 'Photo POD'],
    connects: 'Feeds live truck coordinates into Foundary OS Fleet Map and unlocks instant ERP invoicing upon verified delivery.',
    link: '/driver',
    linkLabel: 'Open Driver App →',
  },
  {
    id: 'foundary-alerts',
    badge: 'Foundary Alert & Bot Hub',
    icon: BellRing,
    chip: 'bg-sky-500/10 border border-sky-500/20',
    iconClass: 'text-sky-600',
    title: 'Pulse SMS & Telegram omnichannel automation',
    tagline: 'Rich interactive Telegram margin approvals paired with automatic West African SMS failover for 2G driver phones and critical furnace alarms.',
    steps: [
      ['01', 'Toggle per-event routing', 'Workspace admins flip SMS, Telegram, and automatic SMS failover switches for every operational event — furnace overheat, FX spikes, quote approvals, and stops.'],
      ['02', 'Act directly inside Telegram', 'Executives tap inline [Approve Margin] / [Reject] buttons on FX-locked CRM quotes or query /spot and /track right from Telegram chat.'],
      ['03', 'Never miss a critical alarm', 'If Telegram delivery fails or recipients use 2G phones, Pulse n8n webhooks automatically fail over to SMS (Hubtel/Arkesel/Twilio) with full audit logging.'],
    ],
    highlights: ['Pulse SMS Engine', 'Telegram Inline Buttons', 'Auto SMS Failover', '/spot & /track Bot', 'Full Audit Log'],
    connects: 'Wires real-time events across Smelting MES, Edge IoT, CRM Quotes, Weighbridge MoMo tickets, and Pulse GPS Fleet.',
  },
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      <MarketingNavbar />

      {/* Hero */}
      <section className="relative pt-28 pb-12 px-6 text-center">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div
            className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[900px] h-[900px] rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(239,35,60,0.12) 0%, transparent 60%)' }}
          />
          <div className="absolute inset-0 grid-bg opacity-40" />
        </div>
        <div className="relative max-w-4xl mx-auto space-y-5">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 bg-primary/10 text-primary text-xs sm:text-sm font-bold">
            How Foundary OS Works
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight leading-[0.98] text-foreground">
            One Operating System.<br />
            <span className="gradient-text">Four connected surfaces.</span>
          </h1>
          <p className="text-base md:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Foundary OS Web, DIN-Rail Edge Hardware, the Offline Driver App, and the Pulse SMS &amp; Telegram Bot Hub operate as one unified industrial nervous system.
          </p>
        </div>
      </section>

      {/* Jump Pills */}
      <section className="px-6 pb-8">
        <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-center gap-2.5">
          {SURFACES.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="px-4 py-2 rounded-full bg-card border border-border text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors"
            >
              {s.badge}
            </a>
          ))}
        </div>
      </section>

      {/* Visual Architecture Diagram */}
      <section className="max-w-6xl mx-auto px-6 pb-16">
        <FoundryArchitectureGraphic />
      </section>

      {/* 4 Product Surface Sections (Pulse Pattern) */}
      {SURFACES.map((p) => {
        const Icon = p.icon;
        return (
          <section key={p.id} id={p.id} className="py-16 px-6 border-t border-border scroll-mt-20">
            <div className="max-w-6xl mx-auto">
              <div className="flex items-center gap-4 mb-3">
                <div className={`w-12 h-12 rounded-xl ${p.chip} flex items-center justify-center flex-shrink-0`}>
                  <Icon className={`w-6 h-6 ${p.iconClass}`} />
                </div>
                <div>
                  <h2 className="text-2xl md:text-3xl font-bold text-foreground">
                    {p.badge} — {p.title}
                  </h2>
                  <p className="text-muted-foreground text-sm mt-0.5">{p.tagline}</p>
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-6 mt-8">
                {p.steps.map(([n, title, desc]) => (
                  <div key={n} className="rounded-2xl p-6 border border-border bg-card shadow-xs">
                    <div className={`w-10 h-10 rounded-xl ${p.chip} flex items-center justify-center font-bold text-sm mb-4 ${p.iconClass}`}>
                      {n}
                    </div>
                    <h3 className="text-base font-bold text-foreground mb-2">{title}</h3>
                    <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed">{desc}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 mt-6">
                {p.highlights.map((h) => (
                  <span key={h} className="text-xs px-2.5 py-1 rounded-md bg-card text-muted-foreground border border-border">
                    {h}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 mt-5">
                <p className="text-xs text-muted-foreground">
                  <strong className="text-foreground">Connects to:</strong> {p.connects}
                </p>
                {p.link && (
                  <Link
                    href={p.link}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-primary text-xs font-semibold shadow-md shadow-primary/20"
                  >
                    {p.linkLabel}
                  </Link>
                )}
              </div>
            </div>
          </section>
        );
      })}

      {/* Final CTA */}
      <section className="py-16 px-6 text-center border-t border-border">
        <div className="max-w-2xl mx-auto space-y-5">
          <h2 className="text-3xl font-bold text-foreground">See Foundary OS live in your own plant</h2>
          <p className="text-sm text-muted-foreground">
            Create a workspace in 2 minutes with pre-loaded smelting heats, CRM buyers, ERM shifts, and Tema–Accra GPS trucks.
          </p>
          <Link
            href="/auth/register"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl gradient-primary text-sm font-bold shadow-xl shadow-primary/25"
          >
            Start Free Workspace <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
