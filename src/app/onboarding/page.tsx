'use client';

import React, { useState } from 'react';
import { Flame, Globe2, Cpu, CheckCircle2 } from 'lucide-react';
import { FoundaryLogo } from '@/components/ui/FoundaryLogo';
import { apiPost } from '@/lib/apiClient';
import { useSession } from '@/components/SessionProvider';

export default function OnboardingPage() {
  const { user } = useSession();
  const [step, setStep] = useState(1);
  const [name, setName] = useState('Volta Alloy Smelters Ltd.');
  const [industry, setIndustry] = useState('Secondary Aluminum & Iron Smelting');
  const [country, setCountry] = useState('Ghana');
  const [city, setCity] = useState('Tema Free Zone');
  const [baseCurrency, setBaseCurrency] = useState('GHS');
  const [fxBufferPct, setFxBufferPct] = useState(2.5);
  const [furnaceOverheatTempC, setFurnaceOverheatTempC] = useState(780);
  const [seedDemo, setSeedDemo] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (goToPricing = false) => {
    setSaving(true);
    setError('');
    try {
      const res = await apiPost<{ workspace: { $id: string } }>('/api/workspaces', {
        name,
        industry,
        country,
        city,
        baseCurrency,
        fxBufferPct,
        furnaceOverheatTempC,
        seedDemo,
      });
      localStorage.setItem('foundary_workspace_id', res.workspace.$id);
      localStorage.setItem(`foundary_last_role_${res.workspace.$id}`, 'Owner');
      window.location.href = goToPricing
        ? `/pricing?workspaceId=${encodeURIComponent(res.workspace.$id)}`
        : '/dashboard';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create plant workspace.');
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-xl rounded-3xl border border-border bg-card p-8 shadow-xl space-y-6">
        <div className="flex items-center justify-between">
          <FoundaryLogo size={32} showWordmark />
          <span className="text-xs font-semibold text-muted-foreground">Step {step} of 3</span>
        </div>

        <div className="flex gap-2">
          {[1, 2, 3].map((s) => (
            <div key={s} className={`h-1.5 flex-1 rounded-full ${s <= step ? 'bg-primary' : 'bg-muted'}`} />
          ))}
        </div>

        {error && (
          <div className="px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-500 text-xs">{error}</div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-primary text-xs font-bold uppercase tracking-wider">
              <Flame className="w-4 h-4" /> Foundry Identity
            </div>
            <h1 className="text-2xl font-bold text-foreground">Configure your metal smelting plant</h1>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">Plant / Company Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">Smelting Focus</label>
                <select
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-border bg-background text-sm"
                >
                  <option>Secondary Aluminum & Iron Smelting</option>
                  <option>Non-Ferrous Copper, Brass & Zinc Ingots</option>
                  <option>Steel & Rebar Induction Foundry</option>
                  <option>Multi-Metal Scrap Smelter & Billet Caster</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">Country</label>
                  <input
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">Industrial Zone / City</label>
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-border bg-background text-sm"
                  />
                </div>
              </div>
            </div>
            <button onClick={() => setStep(2)} className="w-full h-10 rounded-xl gradient-primary font-semibold text-sm">
              Next: Currency & FX Buffer →
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-primary text-xs font-bold uppercase tracking-wider">
              <Globe2 className="w-4 h-4" /> FX Volatility Guardrails
            </div>
            <h1 className="text-2xl font-bold text-foreground">Set local currency & FX spread buffer</h1>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">Local Currency</label>
                <select
                  value={baseCurrency}
                  onChange={(e) => setBaseCurrency(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-border bg-background text-sm"
                >
                  <option value="GHS">GHS — Ghanaian Cedi</option>
                  <option value="NGN">NGN — Nigerian Naira</option>
                  <option value="INR">INR — Indian Rupee</option>
                  <option value="EUR">EUR — Euro</option>
                  <option value="USD">USD — US Dollar</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">FX Spread Buffer (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={fxBufferPct}
                  onChange={(e) => setFxBufferPct(Number(e.target.value))}
                  className="w-full h-10 px-3.5 rounded-xl border border-border bg-background text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                Furnace Overheat Alarm Limit (°C — SMS + Telegram)
              </label>
              <input
                type="number"
                value={furnaceOverheatTempC}
                onChange={(e) => setFurnaceOverheatTempC(Number(e.target.value))}
                className="w-full h-10 px-3.5 rounded-xl border border-border bg-background text-sm"
              />
            </div>
            <div className="flex gap-3">
              <button onClick={() => setStep(1)} className="px-5 h-10 rounded-xl border border-border text-sm font-semibold">
                Back
              </button>
              <button onClick={() => setStep(3)} className="flex-1 h-10 rounded-xl gradient-primary font-semibold text-sm">
                Next: Edge Retrofit & Launch →
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-primary text-xs font-bold uppercase tracking-wider">
              <Cpu className="w-4 h-4" /> Foundary OS Provisioning
            </div>
            <h1 className="text-2xl font-bold text-foreground">Provision all 13 Pillars of Foundary OS</h1>
            <div className="rounded-xl border border-border bg-background p-4 text-xs space-y-1.5">
              <div><strong>Plant:</strong> {name} ({city}, {country})</div>
              <div><strong>Pricing Desk:</strong> LME Spot + Frankfurter v2 USD/{baseCurrency} (+{fxBufferPct}% buffer)</div>
              <div><strong>Included Suites:</strong> Smelting MES, Edge IoT, CRM (Customers), ERM (Employees), ERP, Lab MTR &amp; GPS Fleet</div>
              <div><strong>Safety Guard:</strong> Overheat SMS/Telegram alert at {furnaceOverheatTempC}°C</div>
              <div><strong>Owner:</strong> {user?.email || 'Current User'}</div>
            </div>
            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-primary/25 bg-primary/[0.04] cursor-pointer">
              <input
                type="checkbox"
                checked={seedDemo}
                onChange={(e) => setSeedDemo(e.target.checked)}
                className="mt-0.5 accent-red-600"
              />
              <div className="text-xs">
                <div className="font-semibold text-foreground inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-primary" /> Pre-load realistic Foundary OS starter data
                </div>
                <p className="text-muted-foreground mt-0.5">
                  Seeds Alloy Recipes (Al 6063, ADC12, Cast Iron), active heats, Edge Gateways, CRM metal buyers, ERM 24/7 shift crews, Tema–Accra trucks, and Pulse SMS/Telegram templates.
                </p>
              </div>
            </label>
            <div className="flex flex-wrap gap-2.5">
              <button onClick={() => setStep(2)} className="px-4 h-10 rounded-xl border border-border text-sm font-semibold">
                Back
              </button>
              <button
                onClick={() => handleCreate(true)}
                disabled={saving}
                className="flex-1 h-10 rounded-xl gradient-primary font-semibold text-sm disabled:opacity-50"
              >
                {saving ? 'Provisioning Plant...' : 'Choose Plan & Launch →'}
              </button>
              <button
                onClick={() => handleCreate(false)}
                disabled={saving}
                className="w-full h-9 rounded-xl border border-border bg-background hover:bg-secondary text-xs font-semibold text-muted-foreground hover:text-foreground disabled:opacity-50"
              >
                Skip plan selection &amp; open Foundary OS Command Center →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
