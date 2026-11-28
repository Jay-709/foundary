'use client';

import React from 'react';
import { RoleGuard } from '@/components/RoleGuard';
import { PortalShell } from '@/components/PortalShell';

export default function ManagerLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRoles={['Owner', 'Admin', 'PlantManager']}>
      <PortalShell portalRole="PlantManager">{children}</PortalShell>
    </RoleGuard>
  );
}
