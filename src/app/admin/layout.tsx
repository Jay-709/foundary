'use client';

import React from 'react';
import { RoleGuard } from '@/components/RoleGuard';
import { PortalShell } from '@/components/PortalShell';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRoles={['Owner', 'Admin']}>
      <PortalShell portalRole="Admin">{children}</PortalShell>
    </RoleGuard>
  );
}
