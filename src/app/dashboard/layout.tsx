'use client';

import React from 'react';
import { RoleGuard } from '@/components/RoleGuard';
import { PortalShell } from '@/components/PortalShell';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRoles={['Owner', 'Admin', 'PlantManager', 'Operator']}>
      <PortalShell portalRole="Owner">{children}</PortalShell>
    </RoleGuard>
  );
}
