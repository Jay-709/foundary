export type FoundryRole = 'Owner' | 'Admin' | 'PlantManager' | 'Operator' | 'Driver';

export const ROLE_RANK: Record<FoundryRole, number> = {
  Owner: 5,
  Admin: 4,
  PlantManager: 3,
  Operator: 2,
  Driver: 1,
};

export const ROLE_PORTAL: Record<FoundryRole, string> = {
  Owner: '/dashboard',
  Admin: '/admin',
  PlantManager: '/manager',
  Operator: '/operator',
  Driver: '/driver',
};

export const ROLE_META: Record<
  FoundryRole,
  { label: string; shortLabel: string; description: string; badgeClass: string }
> = {
  Owner: {
    label: 'Owner',
    shortLabel: 'Owner',
    description: 'Executive command center, FX/margin approvals, multi-currency ERP & workspace governance',
    badgeClass: 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30',
  },
  Admin: {
    label: 'Admin',
    shortLabel: 'Admin',
    description: 'Full plant operations, HRMS, compliance vault, omnichannel alerts & member administration',
    badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
  },
  PlantManager: {
    label: 'Plant Manager',
    shortLabel: 'Manager',
    description: 'Smelting MES, Edge IoT SCADA, EMS power, CMMS maintenance, lab QA & fleet dispatch',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
  },
  Operator: {
    label: 'Floor Operator',
    shortLabel: 'Operator',
    description: 'Furnace heats, weighbridge scale tickets, spectrometer assays & shift attendance',
    badgeClass: 'bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/30',
  },
  Driver: {
    label: 'Fleet Driver',
    shortLabel: 'Driver',
    description: 'Mobile GPS store-and-forward telemetry, gate seal photos, buyer release PIN & digital POD',
    badgeClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30',
  },
};

export const ALL_ROLES: FoundryRole[] = ['Owner', 'Admin', 'PlantManager', 'Operator', 'Driver'];

export function canManageWorkspace(role: FoundryRole | null | undefined): boolean {
  return role === 'Owner' || role === 'Admin';
}

export function canManagePlant(role: FoundryRole | null | undefined): boolean {
  return role === 'Owner' || role === 'Admin' || role === 'PlantManager';
}
