'use client';

import React from 'react';
import { RoleGuard } from '@/components/RoleGuard';
import { PortalShell } from '@/components/PortalShell';

export default function OperatorLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRoles={['Owner', 'Admin', 'PlantManager', 'Operator']}>
      <PortalShell portalRole="Operator">{children}</PortalShell>
    </RoleGuard>
  );
}
