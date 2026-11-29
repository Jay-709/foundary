'use client';

import React from 'react';
import Link from 'next/link';
import { MarketingNavbar, MarketingFooter } from '@/components/marketing/MarketingNavFooter';
import { FOUNDRY_CAPABILITIES } from '@/lib/capabilities';

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      <MarketingNavbar />

      {/* Pulse-style Hero */}
      <section className="relative pt-28 pb-16 px-6 text-center">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div
            className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[900px] h-[900px] rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(239,35,60,0.12) 0%, transparent 60%)' }}
          />
          <div className="absolute inset-0 grid-bg opacity-40" />
        </div>

        <div className="relative max-w-4xl mx-auto space-y-5">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 bg-primary/10 text-primary text-xs sm:text-sm font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            Foundary OS Feature Suite
          </div>

          <h1 className="text-4xl md:text-6xl font-bold tracking-tight leading-[0.98] text-foreground">
            Every foundry capability.<br />
            <span className="gradient-text">One operating system.</span>
          </h1>

          <p className="text-base md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Thirteen tightly integrated modules spanning Smelting MES, Legacy Edge IoT, Customer Relationship Management (CRM), Employee Relationship Management (ERM), Pulse GPS Fleet, SMS/Telegram, and Multi-Currency ERP.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link
              href="/auth/register"
              className="px-8 py-4 rounded-xl gradient-primary font-semibold text-sm sm:text-base glow hover:opacity-90 shadow-xl shadow-primary/25"
            >
              Launch Foundary OS Free →
            </Link>
            <Link
              href="/pricing"
              className="px-8 py-4 rounded-xl bg-card text-foreground font-semibold text-sm sm:text-base border border-border hover:bg-secondary"
            >
              View Plans &amp; Edge Kits →
            </Link>
          </div>
        </div>
      </section>

      {/* Pulse-style Capabilities 2-Column Grid */}
      <section className="py-12 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-6">
            {FOUNDRY_CAPABILITIES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.key}
                  className="glass rounded-2xl p-7 border border-border hover:border-primary/40 transition-all duration-300 group hover:glow-sm bg-card"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div
                      className={`w-12 h-12 rounded-xl mb-5 flex items-center justify-center border group-hover:scale-105 transition-transform flex-shrink-0 ${f.accentClass}`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-foreground/5 text-muted-foreground border border-border whitespace-nowrap">
                      PILLAR {f.pillar} · {f.badge}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-foreground mb-2">{f.title}</h2>
                  <p className="text-muted-foreground text-sm leading-relaxed mb-4">{f.desc}</p>
                  <ul className="space-y-1.5 mb-5">
                    {f.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2 text-xs sm:text-sm text-muted-foreground">
                        <span className="text-primary font-bold flex-shrink-0 mt-0.5">✓</span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-2">
                    {f.tags.map((t) => (
                      <span
                        key={t}
                        className="text-xs px-2.5 py-1 rounded-md bg-foreground/5 text-muted-foreground border border-border"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pulse-style Custom Feature Requests Section */}
      <section className="py-16 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="relative glass rounded-3xl p-10 md:p-14 border border-border bg-card overflow-hidden glow">
            <div className="relative grid md:grid-cols-2 gap-10 items-center">
              <div>
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/25 bg-primary/10 text-primary text-xs font-bold mb-4">
                  Custom Foundry Integrations
                </div>
                <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
                  Running custom spectrometers, scales, or ERP connectors?
                </h2>
                <p className="text-muted-foreground text-sm sm:text-base leading-relaxed mb-6">
                  We build custom serial drivers, Modbus register maps, regional SMS/MoMo gateways, and white-label workflows tailored to your plant floor.
                </p>
                <Link
                  href="/contact-sales"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl gradient-primary font-semibold text-sm shadow-xl shadow-primary/25"
                >
                  Request Custom Retrofit →
                </Link>
              </div>
              <div className="space-y-4">
                {[
                  ['01', 'Share your furnace & scale specs', 'Tell us your furnace models, weighbridge indicators, OES spectrometer, and local FX markets.'],
                  ['02', 'We scope & pre-flash your Edge Kit', 'Receive a transparent SaaS + HaaS quote and pre-configured DIN-rail gateway boxes.'],
                  ['03', 'Clamp on & go live', 'Zero furnace downtime — telemetry, CRM quoting, ERM rosters, and GPS dispatch go live in days.'],
                ].map(([n, t, d]) => (
                  <div key={n} className="rounded-2xl border border-border bg-background/70 p-5 flex items-start gap-4">
                    <span className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/25 flex items-center justify-center text-primary font-bold text-sm flex-shrink-0">
                      {n}
                    </span>
                    <div>
                      <h3 className="font-bold text-foreground text-sm mb-1">{t}</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">{d}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
