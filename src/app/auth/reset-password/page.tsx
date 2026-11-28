'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { account } from '@/lib/appwrite';
import { FoundaryLogo } from '@/components/ui/FoundaryLogo';

function ResetContent() {
  const sp = useSearchParams();
  const userId = sp?.get('userId') || '';
  const secret = sp?.get('secret') || '';
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !secret || password.length < 8) {
      setError('Invalid recovery link or password under 8 characters.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await account.updateRecovery(userId, secret, password);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 space-y-4">
        <FoundaryLogo size={32} showWordmark />
        <h1 className="text-lg font-bold text-foreground">Set new password</h1>
        {done ? (
          <div className="space-y-3 text-xs text-emerald-600">
            <p>Password updated successfully.</p>
            <Link href="/auth/login" className="inline-block px-4 py-2 rounded-lg gradient-primary font-semibold">
              Sign in →
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-3">
            {error && <div className="text-xs text-red-500">{error}</div>}
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New password (min 8 chars)"
              className="w-full h-10 px-3 rounded-xl border border-border bg-background text-sm"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 rounded-xl gradient-primary font-semibold text-sm"
            >
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetContent />
    </Suspense>
  );
}
