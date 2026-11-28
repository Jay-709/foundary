'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { FoundaryLogo } from '@/components/ui/FoundaryLogo';

export default function SmsConsentPage() {
  const [phone, setPhone] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed || !phone.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-border">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <FoundaryLogo size={32} showWordmark />
          </Link>
          <Link href="/auth/login" className="text-sm font-semibold px-4 py-2 rounded-lg gradient-primary">
            Sign in →
          </Link>
        </div>
      </nav>

      <main className="pt-28 pb-20 px-6 max-w-3xl mx-auto space-y-6">
        <div className="inline-flex items-center px-3 py-1 rounded-full border border-primary/25 bg-primary/10 text-primary text-xs font-bold">
          Foundary SMS &amp; Telegram Failover Program
        </div>
        <h1 className="text-4xl font-bold text-foreground">SMS Consent &amp; Industrial Alerting Terms</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Foundary (Hypertron Technologies) provides critical industrial SMS alerting and automatic Telegram-to-SMS failover for furnace overheat alarms (&gt;780°C), USD/GHS FX spike notifications, weighbridge scrap payout tickets, buyer 30-minute ETA updates, and 6-digit cargo release PINs.
        </p>

        <form onSubmit={onSubmit} className="rounded-2xl border border-border bg-card p-6 space-y-4">
          {submitted ? (
            <p className="text-sm font-semibold text-emerald-600">
              Confirmed! {phone} is enrolled in Foundary Industrial SMS Alerts. Reply STOP anytime to opt out.
            </p>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase">
                  Mobile Number (E.164 e.g. +233 24 000 0000)
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+233 24 123 4567"
                  className="w-full h-10 px-3.5 rounded-xl border border-border bg-background text-sm"
                />
              </div>
              <label className="flex items-start gap-2.5 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  required
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 accent-red-600"
                />
                <span>
                  I agree to receive operational foundry, safety, weighbridge, and dispatch SMS notifications from Foundary (Hypertron Technologies). Message frequency varies with plant activity. Reply STOP to cancel or HELP for support.
                </span>
              </label>
              <button
                type="submit"
                disabled={!agreed || !phone.trim()}
                className="px-5 py-2.5 rounded-xl gradient-primary text-xs font-semibold disabled:opacity-50"
              >
                Opt In to Foundary SMS
              </button>
            </>
          )}
        </form>
      </main>
    </div>
  );
}
