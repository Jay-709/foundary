'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Flame } from 'lucide-react';
import { FoundaryLogo } from '@/components/ui/FoundaryLogo';
import { MoltenMeshCanvas } from '@/components/graphics/MoltenMeshCanvas';
import { account, OAuthProvider, setClientSession, clearClientSession, clearAppwriteJwt } from '@/lib/appwrite';
import { apiGet } from '@/lib/apiClient';

function LoginContent() {
  const searchParams = useSearchParams();
  const isInactive = searchParams?.get('reason') === 'inactive';
  const oauthError = searchParams?.get('error') === 'oauth';
  const isInvited = searchParams?.get('invited') === 'true';
  const invitedEmail = searchParams?.get('email') ?? '';

  const [email, setEmail] = useState(invitedEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(oauthError ? 'OAuth login failed. Please try again.' : '');
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [forgotMessage, setForgotMessage] = useState('');

  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setLoading(false);
    };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  const handleOAuth = async (provider: OAuthProvider) => {
    setLoading(true);
    setError('');
    try {
      await account.deleteSession('current').catch(() => {});
      clearClientSession();
      clearAppwriteJwt();
      sessionStorage.removeItem('foundary_signed_out');
      account.createOAuth2Session(
        provider,
        `${window.location.origin}/auth/callback`,
        `${window.location.origin}/auth/login?error=oauth`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to initialize OAuth login.');
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);
    setError('');
    try {
      await account.deleteSession('current').catch(() => {});
      clearClientSession();
      clearAppwriteJwt();

      const session = await account.createEmailPasswordSession(email.trim(), password);
      clearAppwriteJwt();
      if (session?.secret) setClientSession(session.secret);
      const u = await account.get();

      localStorage.removeItem('foundary_workspace_id');
      sessionStorage.removeItem('foundary_signed_out');

      try {
        const res = await apiGet<{ memberships: unknown[] }>(
          `/api/my-workspaces?userId=${encodeURIComponent(u.$id)}&email=${encodeURIComponent(u.email)}`
        );
        window.location.href = (res.memberships || []).length > 0 ? '/workspace-select' : '/onboarding';
      } catch {
        window.location.href = '/workspace-select';
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid credentials or network error.');
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError('Enter your email address first.');
      return;
    }
    setLoading(true);
    setError('');
    setForgotMessage('');
    try {
      await account.createRecovery(email.trim(), `${window.location.origin}/auth/reset-password`);
      setForgotMessage('Password reset link sent! Check your inbox.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reset link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen bg-background text-foreground flex overflow-hidden">
      {/* Pulse 40% Brand Panel — Foundary OS Animated Molten Mesh */}
      <div className="hidden lg:flex lg:w-[40%] relative flex-col justify-between p-10 overflow-hidden">
        <div className="absolute inset-0 bg-[#1B070B]" />
        <MoltenMeshCanvas variant="auth" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/50 pointer-events-none" />

        <Link href="/" className="relative flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/95 flex items-center justify-center shadow-lg">
            <FoundaryLogo size={28} />
          </div>
          <span className="font-bold text-xl text-white tracking-tight" style={{ fontFamily: 'Space Grotesk' }}>
            Foundary OS
          </span>
        </Link>

        <div className="relative space-y-4">
          <span className="inline-flex px-2.5 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold uppercase tracking-wider text-white">
            Full Foundry Management
          </span>
          <h2 className="text-3xl font-bold text-white leading-tight">
            Foundary OS for full<br />foundry management.
          </h2>
          <p className="text-white/85 text-sm leading-relaxed max-w-xs">
            Unify smelting MES, legacy Edge IoT retrofits, Customer Relationship Management (CRM), Employee Relationship Management (ERM), live USD→GHS FX, and Pulse GPS fleet tracking.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {['Smelting MES', 'Edge Retrofit IoT', 'CRM — Customers', 'ERM — Employees', 'Live USD/GHS FX', 'Pulse GPS Fleet'].map((t) => (
              <span
                key={t}
                className="px-2.5 py-1 rounded-full bg-white/15 text-white text-xs font-medium border border-white/25 whitespace-nowrap backdrop-blur-xs"
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        <div className="relative text-white/80 text-xs">© 2026 Foundary OS · Hypertron Technologies</div>
      </div>

      {/* Right Auth Form */}
      <div className="flex-1 flex flex-col items-center justify-center px-8 bg-background overflow-y-auto">
        <div className="w-full max-w-sm py-6">
          <Link href="/" className="flex items-center gap-2.5 mb-6 lg:hidden">
            <FoundaryLogo size={28} showWordmark />
          </Link>

          <h1 className="text-xl font-bold text-foreground mb-0.5">
            {isForgotPassword ? 'Reset password' : 'Welcome back'}
          </h1>
          <p className="text-muted-foreground text-xs mb-5">
            {isForgotPassword ? 'Enter your email to receive a recovery link' : 'Sign in to your Foundary OS plant workspace'}
          </p>

          {isInvited && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-primary/10 border border-primary/30 text-primary text-xs">
              You have been invited to a Foundary plant workspace. Sign in below.
            </div>
          )}
          {isInactive && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 text-xs">
              Account deactivated — contact your plant administrator.
            </div>
          )}
          {error && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-500 text-xs">
              {error}
            </div>
          )}
          {forgotMessage && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 text-xs">
              {forgotMessage}
            </div>
          )}

          <form onSubmit={isForgotPassword ? handleForgot : handleLogin} className="space-y-3" noValidate>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1 uppercase tracking-wider">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ops@voltaalloy.com"
                className="w-full h-10 px-3.5 rounded-xl border border-border bg-card text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>

            {!isForgotPassword && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider">Password</label>
                  <button
                    type="button"
                    onClick={() => setIsForgotPassword(true)}
                    className="text-xs text-primary hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-10 px-3.5 pr-10 rounded-xl border border-border bg-card text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 rounded-xl gradient-primary font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-50 shadow-md shadow-primary/20"
            >
              {loading ? 'Please wait...' : isForgotPassword ? 'Send Reset Link' : 'Sign in'}
            </button>

            {isForgotPassword && (
              <button
                type="button"
                onClick={() => setIsForgotPassword(false)}
                className="w-full text-xs text-muted-foreground hover:text-foreground py-1"
              >
                ← Back to sign in
              </button>
            )}
          </form>

          {!isForgotPassword && (
            <>
              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-[11px] uppercase">
                  <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleOAuth(OAuthProvider.Google)}
                  className="h-10 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition-colors"
                >
                  Google
                </button>
                <button
                  type="button"
                  onClick={() => handleOAuth(OAuthProvider.Microsoft)}
                  className="h-10 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition-colors"
                >
                  Microsoft
                </button>
              </div>

              {/* Quick Demo Account Helper */}
              <div className="mt-5 p-3 rounded-xl border border-primary/25 bg-primary/[0.05] text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground inline-flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-primary" /> Ghana Foundry Demo Plant
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail('demo@foundary.hypertron.ai');
                      setPassword('Foundary2026!');
                    }}
                    className="text-[11px] font-semibold text-primary hover:underline"
                  >
                    Fill Demo Login
                  </button>
                </div>
                <div className="text-[11px] text-muted-foreground font-mono">
                  demo@foundary.hypertron.ai / Foundary2026!
                </div>
              </div>
            </>
          )}

          <p className="mt-6 text-center text-xs text-muted-foreground">
            New metal foundry?{' '}
            <Link href="/auth/register" className="text-primary font-semibold hover:underline">
              Create plant account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}
