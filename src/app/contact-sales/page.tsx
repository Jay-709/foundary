'use client';

import React, { useState } from 'react';
import { CheckCircle2, Flame, Cpu, ShieldCheck } from 'lucide-react';
import { MarketingNavbar, MarketingFooter } from '@/components/marketing/MarketingNavFooter';

export default function ContactSalesPage() {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    country: 'Ghana',
    furnaces: '2-4 Furnaces',
    notes: '',
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <MarketingNavbar />

      <main className="flex-1 pt-28 pb-20 px-6 max-w-5xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-5 space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-primary/25 bg-primary/10 text-primary text-xs font-bold">
            Foundary OS Enterprise &amp; HaaS Desk
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground leading-tight">
            Scope your smart foundry retrofit &amp; rollout.
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Tell our metallurgical and Edge IoT engineering team about your furnaces, weighbridge indicators, OES lab, CRM/ERM team size, and local currency markets.
          </p>
          <div className="space-y-3 pt-2 text-xs">
            {[
              { icon: Flame, title: 'Zero Furnace Downtime', desc: 'Non-invasive split-core CT clamps & thermocouple probes install without altering furnace PLCs.' },
              { icon: Cpu, title: 'Pre-Flashed DIN-Rail Gateways', desc: 'Shipped ready with ThingsBoard Gateway, Node-RED, PyModbus, pySerial & 4G SIM failover.' },
              { icon: ShieldCheck, title: 'Full CRM, ERM & Multi-Currency ERP', desc: 'Go live with USD→GHS quote locking, 24/7 shift rosters, and Pulse GPS cargo POD.' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3 p-3.5 rounded-xl border border-border bg-card">
                  <Icon className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-foreground">{item.title}</div>
                    <div className="text-muted-foreground mt-0.5">{item.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-3xl border border-border bg-card p-7 sm:p-8 shadow-sm">
          {submitted ? (
            <div className="py-12 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <h2 className="text-xl font-bold text-foreground">Retrofit &amp; Demo Request Received</h2>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Thank you, {form.name || 'partner'}. Our Foundary OS industrial engineering team will reach out to <strong>{form.email}</strong> within 4 business hours with a tailored Edge Kit + SaaS proposal.
              </p>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4 text-xs">
              <h2 className="text-lg font-bold text-foreground">Request Enterprise Quote or Edge Sensor Kit</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-muted-foreground mb-1">Full Name</label>
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Kwame Mensah" className="w-full h-10 px-3 rounded-xl border border-border bg-background" />
                </div>
                <div>
                  <label className="block font-semibold text-muted-foreground mb-1">Foundry / Company</label>
                  <input required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Volta Alloy Smelters Ltd." className="w-full h-10 px-3 rounded-xl border border-border bg-background" />
                </div>
                <div>
                  <label className="block font-semibold text-muted-foreground mb-1">Work Email</label>
                  <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="ops@foundry.com" className="w-full h-10 px-3 rounded-xl border border-border bg-background" />
                </div>
                <div>
                  <label className="block font-semibold text-muted-foreground mb-1">Phone / WhatsApp / Telegram</label>
                  <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+233 24 000 0000" className="w-full h-10 px-3 rounded-xl border border-border bg-background" />
                </div>
                <div>
                  <label className="block font-semibold text-muted-foreground mb-1">Country / Primary FX Market</label>
                  <input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="w-full h-10 px-3 rounded-xl border border-border bg-background" />
                </div>
                <div>
                  <label className="block font-semibold text-muted-foreground mb-1">Furnace Count</label>
                  <select value={form.furnaces} onChange={(e) => setForm({ ...form, furnaces: e.target.value })} className="w-full h-10 px-3 rounded-xl border border-border bg-background">
                    <option>1 Furnace (Starter Retrofit)</option>
                    <option>2-4 Furnaces</option>
                    <option>5-10 Furnaces</option>
                    <option>Multi-Plant Enterprise Group</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-muted-foreground mb-1">Plant Equipment &amp; Requirements</label>
                <textarea rows={4} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Metals smelted (Al, Cu, Fe), weighbridge indicator model, OES spectrometer, CRM/ERM user count..." className="w-full p-3 rounded-xl border border-border bg-background" />
              </div>
              <button type="submit" className="w-full h-11 rounded-xl gradient-primary font-bold text-sm shadow-lg shadow-primary/25">
                Submit Request →
              </button>
            </form>
          )}
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
