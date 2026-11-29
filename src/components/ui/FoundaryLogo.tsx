'use client';

import React from 'react';

export function FoundaryLogo({
  size = 32,
  showWordmark = false,
  showOs = true,
  wordmarkClassName = 'text-foreground',
  className = '',
}: {
  size?: number;
  showWordmark?: boolean;
  showOs?: boolean;
  wordmarkClassName?: string;
  className?: string;
}) {
  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <img
        src="/logo.svg"
        alt="Foundary OS"
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className="select-none shrink-0 object-contain drop-shadow-[0_0_8px_rgba(239,35,60,0.45)]"
      />
      {showWordmark && (
        <span
          className={`font-bold tracking-[-0.03em] inline-flex items-baseline gap-1 ${wordmarkClassName}`}
          style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: Math.max(17, Math.round(size * 0.58)) }}
        >
          <span>Foundary</span>
          {showOs && <span className="text-primary">OS</span>}
        </span>
      )}
    </div>
  );
}

export function FoundarySpinner({ size = 24, className = '' }: { size?: number; className?: string }) {
  return (
    <div
      style={{ width: size, height: size }}
      className={`inline-block rounded-full border-2 border-primary/25 border-t-primary animate-spin ${className}`}
      aria-label="Loading"
    />
  );
}

export function LoadingScreen({ label = 'Loading Foundary OS...' }: { label?: string }) {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center gap-4 bg-background text-foreground">
      <div className="relative flex items-center justify-center">
        <div className="absolute inset-0 rounded-2xl bg-primary/25 blur-xl animate-pulse" />
        <FoundaryLogo size={52} className="relative" />
      </div>
      <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
        <FoundarySpinner size={16} />
        <span>{label}</span>
      </div>
    </div>
  );
}

export default FoundaryLogo;
