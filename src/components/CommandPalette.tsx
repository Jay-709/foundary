'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, ArrowRight, X } from 'lucide-react';

export interface CommandItem {
  label: string;
  group: string;
  href: string;
  keywords?: string;
}

export function CommandPalette({
  open,
  onClose,
  items,
}: {
  open: boolean;
  onClose: () => void;
  items: CommandItem[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.group.toLowerCase().includes(q) ||
        (i.keywords || '').toLowerCase().includes(q)
    );
  }, [items, query]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1200] flex items-start justify-center pt-24 px-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border">
          <Search className="w-4 h-4 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to any foundry pillar, furnace, FX quote, truck or MTR..."
            className="flex-1 bg-transparent text-sm text-foreground focus:outline-none placeholder:text-muted-foreground"
          />
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-80 overflow-y-auto divide-y divide-border/50 scrollbar-visible">
          {filtered.map((item) => (
            <button
              key={item.href + item.label}
              onClick={() => {
                onClose();
                setQuery('');
                router.push(item.href);
              }}
              className="w-full px-4 py-2.5 text-left flex items-center justify-between hover:bg-primary/10 transition-colors"
            >
              <div>
                <div className="text-sm font-medium text-foreground">{item.label}</div>
                <div className="text-[11px] text-muted-foreground">{item.group}</div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-muted-foreground" />
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="p-6 text-center text-xs text-muted-foreground">No matching foundry modules.</div>
          )}
        </div>
      </div>
    </div>
  );
}
