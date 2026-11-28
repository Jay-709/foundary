'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { FoundryModuleRouter } from '@/components/foundry/FoundryModuleRouter';

export default function DashboardModulePage() {
  const params = useParams();
  return <FoundryModuleRouter moduleSlug={String(params?.module || '')} />;
}
