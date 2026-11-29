'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { MarketingNavbar, MarketingFooter } from '@/components/marketing/MarketingNavFooter';

const FAQS = [
  {
    q: 'What does Foundary OS include for full foundry management?',
    a: 'Foundary OS unifies all 13 industrial pillars in one multi-tenant cloud platform: Smelting Operations (MES), Legacy Furnace Edge IoT & SCADA, Live LME & Frankfurter FX Pricing, CRM (Customer Relationship Management), ERM (Employee Relationship Management / 24/7 Shifts & PPE), Multi-Currency ERP & Accounting, Asset Maintenance (CMMS), Energy Management (EMS), Weighbridge Automation, Metallurgy Lab & QR MTRs, Pulse GPS Fleet & Driver App, Omnichannel SMS & Telegram Alerting, and a Paperless OCR Compliance Vault.',
  },
  {
    q: 'How do CRM (Customer Relationship Management) and ERM (Employee Relationship Management) work inside Foundary OS?',
    a: 'CRM tracks every metal buyer, their alloy chemical tolerances, credit limit locks, 24-hour FX-locked quotes, Telegram approvals, and MTR delivery. ERM manages your 24/7 three-shift furnace crews (Morning/Afternoon/Night), biometric check-ins, overtime, high-heat aluminized PPE compliance, and crane/safety certification expiries.',
  },
  {
    q: 'Do we need to replace our older analog furnaces or PLCs to use Edge IoT?',
    a: 'No. Foundary OS uses non-invasive DIN-rail Starter Sensor Kits — split-core CT clamps, Sialon Type K/N thermocouples or IR pyrometers, MEMS vibration sensors, and RS-232 serial taps on existing weighbridges — leaving your existing furnace controls completely untouched.',
  },
  {
    q: 'What happens when factory internet or highway mobile coverage drops?',
    a: 'Both the DIN-rail Edge Box and the Pulse-powered Driver Cell App buffer telemetry locally to flash storage and automatically sync batches over Ethernet or 4G SIM the moment connectivity returns — zero lost heat logs or GPS breadcrumbs.',
  },
  {
    q: 'How does Foundary OS protect margins in volatile FX markets like Ghana (USD→GHS)?',
    a: 'Foundary OS combines live LME metal spot prices with live Frankfurter v2 central-bank exchange rates plus your configurable FX spread buffer (e.g. +2.5%), compares against Edge-verified production cost per kg, locks quotes for 24 hours, fires SMS/Telegram alerts on >2% FX swings, and automatically posts realized FX gain/loss on invoice settlement.',
  },
  {
    q: 'How does the Pulse SMS & Telegram failover engine work?',
    a: 'Rich alerts (like inline [Approve]/[Reject] margin quotes or live truck maps) route via Telegram first. If a recipient is offline or uses a 2G driver phone, Foundary OS automatically fails over to SMS via Pulse n8n webhooks and regional gateways (Hubtel/Arkesel/Twilio).',
  },
];

export default function FaqPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <MarketingNavbar />

      <main className="flex-1 pt-28 pb-20 px-6 max-w-3xl mx-auto w-full space-y-8">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center px-3.5 py-1 rounded-full border border-primary/25 bg-primary/10 text-primary text-xs font-bold">
            Frequently Asked Questions
          </div>
          <h1 className="text-4xl font-bold text-foreground">Everything about Foundary OS</h1>
          <p className="text-sm text-muted-foreground">
            Answers on legacy furnace retrofits, CRM &amp; ERM workflows, USD→GHS FX locks, and Pulse GPS tracking.
          </p>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q} className="rounded-2xl border border-border bg-card overflow-hidden">
                <button
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-bold text-sm text-foreground"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`w-4 h-4 text-primary shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-xs sm:text-sm text-muted-foreground leading-relaxed border-t border-border/60 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl border border-primary/25 bg-card p-6 text-center space-y-3">
          <div className="text-base font-bold text-foreground">Still have questions about your foundry?</div>
          <div className="flex justify-center gap-3">
            <Link href="/contact-sales" className="px-5 py-2.5 rounded-xl gradient-primary text-xs font-bold">
              Talk to Engineering →
            </Link>
            <Link href="/auth/login" className="px-5 py-2.5 rounded-xl border border-border text-xs font-semibold">
              Try Live Demo Plant
            </Link>
          </div>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
