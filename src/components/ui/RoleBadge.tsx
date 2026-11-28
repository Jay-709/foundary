'use client';

import React from 'react';
import { FoundryRole, ROLE_META } from '@/lib/roles';

export function RoleBadge({ role }: { role: FoundryRole | string | null | undefined }) {
  const key = (role || 'Operator') as FoundryRole;
  const meta = ROLE_META[key] || ROLE_META.Operator;
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider border ${meta.badgeClass}`}
    >
      {meta.shortLabel}
    </span>
  );
}
