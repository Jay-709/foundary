'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { FoundaryLogo } from '@/components/ui/FoundaryLogo';
import { MoltenMeshCanvas } from '@/components/graphics/MoltenMeshCanvas';
import { account, ID, setClientSession, clearClientSession, clearAppwriteJwt } from '@/lib/appwrite';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || password.length < 8) {
      setError('Provide your name, email, and a password of at least 8 characters.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await account.deleteSession('current').catch(() => {});
      clearClientSession();
      clearAppwriteJwt();

      await account.create(ID.unique(), email.trim(), password, name.trim());
      const session = await account.createEmailPasswordSession(email.trim(), password);
      if (session?.secret) setClientSession(session.secret);
      sessionStorage.removeItem('foundary_signed_out');
      window.location.href = '/onboarding';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
      setLoading(false);
    }
  };

  return (
    <div className="h-screen bg-background text-foreground flex overflow-hidden">
      <div className="hidden lg:flex lg:w-[40%] relative flex-col justify-between p-10 overflow-hidden">
        <div className="absolute inset-0 bg-[#1B070B]" />
        <MoltenMeshCanvas variant="auth" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/50 pointer-events-none" />
        <Link href="/" className="relative flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/95 flex items-center justify-center shadow-lg">
            <FoundaryLogo size={28} />
          </div>
          <span className="font-bold text-xl text-white" style={{ fontFamily: 'Space Grotesk' }}>Foundary OS</span>
        </Link>
        <div className="relative space-y-4">
          <span className="inline-flex px-2.5 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold uppercase tracking-wider text-white">
            Pulse-Grade Industrial SaaS
          </span>
          <h2 className="text-3xl font-bold text-white leading-tight">
            Deploy Foundary OS for your plant in minutes.
          </h2>
          <p className="text-white/85 text-sm max-w-xs leading-relaxed">
            Run full foundry management from day one: smelting heats, CRM buyer quoting, ERM 24/7 shifts &amp; PPE tracking, RS-232 weighbridge tickets, and Pulse GPS cargo tracking.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {['Smelting MES', 'Edge IoT', 'CRM — Customers', 'ERM — Employees', 'Multi-Currency ERP'].map((t) => (
              <span
                key={t}
                className="px-2.5 py-1 rounded-full bg-white/15 text-white text-xs font-medium border border-white/25 whitespace-nowrap"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
        <div className="relative text-white/80 text-xs">© 2026 Foundary OS · Hypertron Technologies</div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-8 bg-background">
        <div className="w-full max-w-sm">
          <Link href="/" className="flex items-center gap-2.5 mb-6 lg:hidden">
            <FoundaryLogo size={28} showWordmark />
          </Link>
          <h1 className="text-xl font-bold text-foreground mb-0.5">Create your Foundary OS account</h1>
          <p className="text-xs text-muted-foreground mb-5">Set up your multi-tenant smelting plant workspace</p>

          {error && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-500 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1 uppercase tracking-wider">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Kwame Mensah"
                className="w-full h-10 px-3.5 rounded-xl border border-border bg-card text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1 uppercase tracking-wider">Work Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="kwame@voltaalloy.com"
                className="w-full h-10 px-3.5 rounded-xl border border-border bg-card text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1 uppercase tracking-wider">Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full h-10 px-3.5 rounded-xl border border-border bg-card text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 rounded-xl gradient-primary font-semibold text-sm hover:opacity-90 disabled:opacity-50"
            >
              {loading ? 'Creating account...' : 'Continue to Plant Setup →'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            Already registered?{' '}
            <Link href="/auth/login" className="text-primary font-semibold hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
