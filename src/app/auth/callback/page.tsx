'use client';

import React, { useEffect } from 'react';
import { account } from '@/lib/appwrite';
import { apiGet } from '@/lib/apiClient';
import { LoadingScreen } from '@/components/ui/FoundaryLogo';

export default function AuthCallbackPage() {
  useEffect(() => {
    (async () => {
      try {
        const u = await account.get();
        const res = await apiGet<{ memberships: unknown[] }>(
          `/api/my-workspaces?userId=${encodeURIComponent(u.$id)}&email=${encodeURIComponent(u.email)}`
        );
        window.location.href = (res.memberships || []).length > 0 ? '/workspace-select' : '/onboarding';
      } catch {
        window.location.href = '/auth/login?error=oauth';
      }
    })();
  }, []);

  return <LoadingScreen label="Completing sign-in..." />;
}
