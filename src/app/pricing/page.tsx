'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Cpu } from 'lucide-react';
import { MarketingNavbar, MarketingFooter } from '@/components/marketing/MarketingNavFooter';
import { FOUNDRY_PLANS } from '@/lib/capabilities';

export default function PricingPage() {
  const [isYearly, setIsYearly] = useState(true);
  const [workspaceId, setWorkspaceId] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    setWorkspaceId(params.get('workspaceId') || '');
  }, []);

  const isPostOnboarding = Boolean(workspaceId);

  const getHref = (planName: string) => {
    if (planName.includes('Enterprise')) return '/contact-sales';
    if (isPostOnboarding) return `/dashboard?workspace=${workspaceId}`;
    return `/auth/register?plan=${encodeURIComponent(planName.toLowerCase())}&billing=${isYearly ? 'yearly' : 'monthly'}`;
  };

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      <MarketingNavbar />

      <section className="relative pt-28 pb-12 px-6 text-center">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div
            className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[900px] h-[900px] rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(239,35,60,0.12) 0%, transparent 60%)' }}
          />
          <div className="absolute inset-0 grid-bg opacity-40" />
        </div>

        <div className="relative max-w-4xl mx-auto space-y-5">
          {isPostOnboarding ? (
            <>
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 text-emerald-600 text-xs font-bold">
                ✓ Plant Workspace Ready — Choose Your Foundary OS Tier
              </div>
              <h1 className="text-4xl md:text-6xl font-bold tracking-tight leading-[0.98] text-foreground">
                Activate your plant<br />
                <span className="gradient-text">on Foundary OS.</span>
              </h1>
            </>
          ) : (
            <>
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/25 bg-primary/10 text-primary text-xs font-bold">
                Transparent SaaS + HaaS Pricing
              </div>
              <h1 className="text-4xl md:text-6xl font-bold tracking-tight leading-[0.98] text-foreground">
                Pricing that scales<br />
                <span className="gradient-text">with every furnace &amp; shift.</span>
              </h1>
            </>
          )}

          <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto">
            Every tier includes Smelting MES, CRM (Customer Relationship Management), ERM (Employee Relationship Management), Live Frankfurter FX, and the offline Driver Cell App.
          </p>

          {/* Pulse Monthly / Yearly Toggle */}
          <div className="flex justify-center pt-2">
            <div className="glass flex items-center p-1 rounded-full border border-border bg-card">
              <button
                onClick={() => setIsYearly(false)}
                className={`px-6 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all ${
                  !isYearly ? 'gradient-primary shadow' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setIsYearly(true)}
                className={`px-6 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all ${
                  isYearly ? 'gradient-primary shadow' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Yearly <span className="text-[11px] ml-1 opacity-90">-10%</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Plans Grid */}
      <section className="py-8 px-6">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {FOUNDRY_PLANS.map((p) => (
            <div
              key={p.name}
              className={`rounded-2xl p-7 border bg-card relative flex flex-col justify-between ${p.color} ${
                p.tag ? 'glow shadow-xl' : 'shadow-xs'
              }`}
            >
              {p.tag && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full gradient-primary text-[11px] font-bold shadow-md whitespace-nowrap">
                  {p.tag}
                </div>
              )}

              <div>
                <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">{p.name}</div>
                <div className="flex items-end gap-1 mb-1">
                  <span className="text-4xl font-bold text-foreground" style={{ fontFamily: 'Space Grotesk' }}>
                    {isYearly ? p.priceYearly : p.priceMonthly}
                  </span>
                  {p.priceMonthly !== 'Custom' && (
                    <span className="text-xs text-muted-foreground mb-1">
                      USD{isYearly ? '/mo billed yearly' : '/mo'}
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mb-6">{p.tagline}</p>

                <Link
                  href={getHref(p.name)}
                  className={`w-full py-2.5 rounded-xl text-center text-xs font-semibold transition-all shadow-sm block mb-6 ${p.btnClass}`}
                >
                  {p.priceMonthly === 'Custom'
                    ? 'Contact Sales →'
                    : isPostOnboarding
                      ? 'Continue to Plant →'
                      : 'Get started →'}
                </Link>

                <ul className="space-y-2.5">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-xs text-muted-foreground">
                      <span className="text-primary font-bold flex-shrink-0">✓</span>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>

        {/* Starter Sensor Kit HaaS Banner */}
        <div className="max-w-7xl mx-auto mt-10 rounded-2xl border border-primary/25 bg-card p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center shrink-0">
              <Cpu className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-primary">Hardware-as-a-Service (HaaS) Add-On</div>
              <h3 className="text-lg font-bold text-foreground">Starter Sensor Kit — Legacy Furnace Retrofit ($149/mo per furnace)</h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-2xl">
                Includes pre-flashed DIN-rail Edge Box (4G SIM + Ethernet + offline flash), 1× split-core 600A CT power clamp, 1× Sialon-sheathed Type-K thermocouple probe, and 1× RS-232 weighbridge/floor-scale serial tap.
              </p>
            </div>
          </div>
          <Link
            href="/contact-sales"
            className="shrink-0 px-6 py-3 rounded-xl gradient-primary text-xs font-bold shadow-lg shadow-primary/20"
          >
            Order Edge Kits →
          </Link>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
