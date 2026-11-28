'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/components/SessionProvider';
import { LoadingScreen } from '@/components/ui/FoundaryLogo';
import { FoundryRole, ROLE_PORTAL } from '@/lib/roles';

export function RoleGuard({
  allowedRoles,
  children,
}: {
  allowedRoles: FoundryRole[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { loading, user, workspace, role, availableRoles } = useSession();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/auth/login');
      return;
    }
    if (!workspace) {
      router.replace('/onboarding');
      return;
    }
    const effective = role && availableRoles.includes(role) ? role : availableRoles[0];
    if (effective && !allowedRoles.includes(effective)) {
      router.replace(ROLE_PORTAL[effective] || '/dashboard');
    }
  }, [loading, user, workspace, role, availableRoles, allowedRoles, router]);

  if (loading || !user || !workspace) {
    return <LoadingScreen label="Authenticating Foundary workspace..." />;
  }

  return <>{children}</>;
}
