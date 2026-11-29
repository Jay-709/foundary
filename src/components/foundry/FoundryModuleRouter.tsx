'use client';

import React from 'react';
import { CommandCenterView } from '@/components/foundry/CommandCenterView';
import { SmeltingMesView } from '@/components/foundry/SmeltingMesView';
import { EdgeIotView } from '@/components/foundry/EdgeIotView';
import { MarketFxView } from '@/components/foundry/MarketFxView';
import { CmmsView } from '@/components/foundry/CmmsView';
import { EmsView } from '@/components/foundry/EmsView';
import { WeighbridgeView } from '@/components/foundry/WeighbridgeView';
import { LabMtrView } from '@/components/foundry/LabMtrView';
import { FleetDispatchView } from '@/components/foundry/FleetDispatchView';
import { AlertsHubView } from '@/components/foundry/AlertsHubView';
import { CrmQuotesView } from '@/components/foundry/CrmQuotesView';
import { ErpAccountingView } from '@/components/foundry/ErpAccountingView';
import { HrmsShiftsView } from '@/components/foundry/HrmsShiftsView';
import { ComplianceCmsView } from '@/components/foundry/ComplianceCmsView';
import { SettingsView } from '@/components/foundry/SettingsView';

export function FoundryModuleRouter({ moduleSlug }: { moduleSlug?: string }) {
  switch (moduleSlug) {
    case 'smelting':
      return <SmeltingMesView />;
    case 'edge':
      return <EdgeIotView />;
    case 'market':
      return <MarketFxView />;
    case 'cmms':
      return <CmmsView />;
    case 'ems':
      return <EmsView />;
    case 'weighbridge':
      return <WeighbridgeView />;
    case 'lab':
      return <LabMtrView />;
    case 'fleet':
      return <FleetDispatchView />;
    case 'alerts':
      return <AlertsHubView />;
    case 'crm':
      return <CrmQuotesView />;
    case 'erp':
      return <ErpAccountingView />;
    case 'erm':
    case 'hrms':
      return <HrmsShiftsView />;
    case 'compliance':
      return <ComplianceCmsView />;
    case 'settings':
      return <SettingsView />;
    default:
      return <CommandCenterView />;
  }
}
