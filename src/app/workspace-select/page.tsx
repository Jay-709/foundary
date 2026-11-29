'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Building2, Plus, ArrowRight, Globe2 } from 'lucide-react';
import { useSession } from '@/components/SessionProvider';
import { FoundaryLogo, LoadingScreen } from '@/components/ui/FoundaryLogo';
import { RoleBadge } from '@/components/ui/RoleBadge';
import { ROLE_META } from '@/lib/roles';

export default function WorkspaceSelectPage() {
  const router = useRouter();
  const { loading, user, allWorkspaces, switchWorkspace, signOut } = useSession();

  useEffect(() => {
    if (!loading && !user) router.replace('/auth/login');
  }, [loading, user, router]);

  if (loading) return <LoadingScreen label="Loading your foundry plants..." />;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="h-16 border-b border-border bg-card px-6 flex items-center justify-between">
        <FoundaryLogo size={30} showWordmark />
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">{user?.email}</span>
          <button onClick={signOut} className="text-xs font-semibold text-red-500 hover:underline">
            Sign out
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-12 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Select Foundary OS Plant Workspace</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Choose a smelting facility and role portal to launch full foundry management.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href="/pricing"
              className="px-3.5 py-2.5 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition-colors"
            >
              Plans &amp; HaaS Kits
            </Link>
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl gradient-primary text-xs font-semibold shadow-md shadow-primary/20"
            >
              <Plus className="w-4 h-4" /> New Foundry Plant
            </Link>
          </div>
        </div>

        {allWorkspaces.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-10 text-center space-y-4">
            <Building2 className="w-10 h-10 text-primary mx-auto" />
            <div className="text-base font-bold text-foreground">No foundry plants configured yet</div>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Create your first multi-tenant smelting facility with live USD→GHS FX rates, Edge IoT gateways, and demo operations.
            </p>
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-primary text-sm font-semibold"
            >
              Launch Setup Wizard <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {allWorkspaces.map((m) => (
              <div
                key={m.workspace.$id}
                className="rounded-2xl border border-border bg-card p-5 hover:border-primary/40 transition-all flex flex-col justify-between gap-4 shadow-xs"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-base font-bold text-white shrink-0"
                    style={{ backgroundColor: m.workspace.color || '#EF233C' }}
                  >
                    {m.workspace.name?.[0]?.toUpperCase() || 'F'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-base font-bold text-foreground truncate">{m.workspace.name}</h2>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                      <Globe2 className="w-3.5 h-3.5" />
                      <span>
                        {m.workspace.city || 'Tema'}, {m.workspace.country || 'Ghana'} · {m.workspace.baseCurrency || 'GHS'}
                      </span>
                    </div>
                  </div>
                  <RoleBadge role={m.role} />
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    Enter Portal As
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {m.roles.map((rl) => (
                      <button
                        key={rl}
                        onClick={() => switchWorkspace(m.workspace.$id, rl)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-background hover:border-primary hover:bg-primary/10 text-xs font-semibold text-foreground transition-colors"
                      >
                        {ROLE_META[rl]?.label || rl} <ArrowRight className="w-3 h-3 text-primary" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
