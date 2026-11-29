'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FoundaryLogo } from '@/components/ui/FoundaryLogo';

export function MarketingNavbar() {
  const pathname = usePathname();
  const links = [
    { href: '/features', label: 'Features' },
    { href: '/how-it-works', label: 'How it works' },
    { href: '/pricing', label: 'Pricing' },
    { href: '/faq', label: 'FAQ' },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-border bg-card/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <FoundaryLogo size={34} />
          <div className="flex items-center gap-2">
            <span className="font-bold text-lg tracking-tight text-foreground" style={{ fontFamily: 'Space Grotesk' }}>
              Foundary OS
            </span>
            <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/25">
              Full Foundry Suite
            </span>
          </div>
        </Link>

        <div className="hidden md:flex items-center gap-8 text-sm">
          {links.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={active ? 'text-primary font-semibold transition-colors' : 'text-muted-foreground hover:text-foreground transition-colors'}
              >
                {l.label}
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <Link href="/auth/login" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-3 py-2">
            Sign in
          </Link>
          <Link
            href="/auth/register"
            className="text-sm font-semibold px-5 py-2.5 rounded-lg gradient-primary hover:opacity-90 transition-opacity shadow-lg shadow-primary/25"
          >
            Get started →
          </Link>
        </div>
      </div>
    </nav>
  );
}

export function MarketingFooter() {
  return (
    <footer className="border-t border-border py-12 px-6 bg-card">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <Link href="/" className="flex items-center gap-3">
          <FoundaryLogo size={28} />
          <div>
            <span className="font-bold text-foreground" style={{ fontFamily: 'Space Grotesk' }}>
              Foundary OS
            </span>
            <span className="text-muted-foreground text-xs ml-2">
              © 2026 Hypertron Technologies · foundary.hypertron.ai
            </span>
          </div>
        </Link>
        <div className="flex flex-wrap items-center gap-6 text-xs text-muted-foreground">
          <Link href="/features" className="hover:text-foreground transition-colors">Features</Link>
          <Link href="/how-it-works" className="hover:text-foreground transition-colors">How it works</Link>
          <Link href="/pricing" className="hover:text-foreground transition-colors">Pricing</Link>
          <Link href="/contact-sales" className="hover:text-foreground transition-colors">Contact Sales</Link>
          <Link href="/sms-consent" className="hover:text-foreground transition-colors">SMS Terms</Link>
          <Link href="/faq" className="hover:text-foreground transition-colors">FAQ</Link>
          <Link href="/driver" className="hover:text-foreground transition-colors">Driver App</Link>
        </div>
      </div>
    </footer>
  );
}
