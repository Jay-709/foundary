'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Flame,
  Cpu,
  TrendingUp,
  Wrench,
  Zap,
  Scale,
  FlaskConical,
  Truck,
  Users,
  Briefcase,
  Landmark,
  FileCheck2,
  BellRing,
  Settings,
  Search,
  Sun,
  Moon,
  LogOut,
  ChevronDown,
  Building2,
  Check,
  Menu,
  X,
} from 'lucide-react';
import { FoundaryLogo } from '@/components/ui/FoundaryLogo';
import { RoleBadge } from '@/components/ui/RoleBadge';
import { NotificationBell } from '@/components/notifications/NotificationsProvider';
import { CommandPalette } from '@/components/CommandPalette';
import { useSession } from '@/components/SessionProvider';
import { useTheme } from '@/components/ThemeProvider';
import { getInitials, resolveColor } from '@/lib/avatarColor';
import { FoundryRole, ROLE_META, ROLE_PORTAL } from '@/lib/roles';

interface NavItem {
  label: string;
  subPath: string;
  icon: React.ComponentType<{ className?: string }>;
  section: 'operations' | 'commercial' | 'logistics' | 'governance';
  roles?: FoundryRole[];
  keywords?: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Command Center', subPath: '', icon: LayoutDashboard, section: 'operations', keywords: 'dashboard overview kpi' },
  { label: 'Smelting MES', subPath: '/smelting', icon: Flame, section: 'operations', keywords: 'heats furnace alloy dross yield bars ingots' },
  { label: 'Edge IoT & SCADA', subPath: '/edge', icon: Cpu, section: 'operations', keywords: 'retrofit modbus mqtt nodered thingsboard thermocouple ct clamp' },
  { label: 'Energy (EMS)', subPath: '/ems', icon: Zap, section: 'operations', keywords: 'kwh power tariff demand fuel efficiency' },
  { label: 'Weighbridge & Scrap', subPath: '/weighbridge', icon: Scale, section: 'operations', keywords: 'rs232 scale gross tare net moisture momo' },
  { label: 'Metallurgy Lab & MTR', subPath: '/lab', icon: FlaskConical, section: 'operations', keywords: 'spectrometer oes quality mtr qr certificate' },
  { label: 'Maintenance (CMMS)', subPath: '/cmms', icon: Wrench, section: 'operations', keywords: 'refractory lining cranes breakdown work order' },

  { label: 'Commodities & FX', subPath: '/market', icon: TrendingUp, section: 'commercial', roles: ['Owner', 'Admin', 'PlantManager'], keywords: 'lme aluminum copper frankfurter ghs usd fx buffer' },
  { label: 'CRM — Customers', subPath: '/crm', icon: Briefcase, section: 'commercial', roles: ['Owner', 'Admin', 'PlantManager'], keywords: 'crm customer relationship management buyers credit lock quote expiry mtr' },
  { label: 'ERP & Accounting', subPath: '/erp', icon: Landmark, section: 'commercial', roles: ['Owner', 'Admin'], keywords: 'invoices general ledger fx gain loss revaluation' },

  { label: 'Fleet & Dispatch Map', subPath: '/fleet', icon: Truck, section: 'logistics', keywords: 'devices gps tracking geofence driver pod release pin' },
  { label: 'SMS & Telegram Hub', subPath: '/alerts', icon: BellRing, section: 'logistics', keywords: 'pulse sms telegram n8n hubtel failover bot' },

  { label: 'ERM — Employees', subPath: '/hrms', icon: Users, section: 'governance', roles: ['Owner', 'Admin', 'PlantManager'], keywords: 'erm hrms employee relationship management staff roster 24/7 ppe safety certs' },
  { label: 'Compliance Vault', subPath: '/compliance', icon: FileCheck2, section: 'governance', roles: ['Owner', 'Admin', 'PlantManager'], keywords: 'cms paperless ocr sop msds iso emissions' },
  { label: 'Settings', subPath: '/settings', icon: Settings, section: 'governance', roles: ['Owner', 'Admin'], keywords: 'workspace fx telegram mqtt edge api key' },
];

const ROUTE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '': { title: 'Foundary OS — Executive Command Center', subtitle: 'Full foundry operating system: smelting yield, live USD/GHS FX, Edge SCADA, CRM, ERM & GPS fleet' },
  '/smelting': { title: 'Plant Smelting Operations (MES)', subtitle: 'Furnace heats, alloy recipes, dross recovery yield & QR-tagged bar/ingot inventory' },
  '/edge': { title: 'Industrial Edge Gateway & Legacy Retrofit IoT', subtitle: 'Non-invasive CT clamps, thermocouples, RS-232 scales, offline buffering & MQTT-TLS bridge' },
  '/ems': { title: 'Energy Management System (EMS)', subtitle: 'Live furnace kWh per heat, peak-tariff demand warnings & shift efficiency analytics' },
  '/weighbridge': { title: 'Weighbridge Automation & Scrap Intake', subtitle: 'Tamper-proof RS-232/RS-485 digital weights, impurity deductions & MoMo supplier payouts' },
  '/lab': { title: 'Metallurgy Lab, Quality & MTR Traceability', subtitle: 'OES spectrometer chemical tolerances, Pass/Fail dispatch gating & QR Mill Test Reports' },
  '/cmms': { title: 'Asset Maintenance (CMMS)', subtitle: 'Furnace refractory lining wear cycles, preventive schedules & Edge-triggered work orders' },
  '/market': { title: 'Commodity Market Intelligence & FX Desk', subtitle: 'Live LME metal spot benchmarks, Frankfurter v2 USD→GHS FX rates & margin quote engine' },
  '/crm': { title: 'CRM — Customer Relationship Management', subtitle: 'Metal buyer accounts, alloy spec tolerances, credit locks, 24h FX-locked quotes & MTR delivery' },
  '/erp': { title: 'Multi-Currency ERP & Accounting', subtitle: 'Automated waybill-to-invoice conversion, realized FX gain/loss & live spot revaluation' },
  '/fleet': { title: 'Fleet, Dispatch & Cargo Telemetry', subtitle: 'Pulse live GPS tracking map, anti-theft highway geofences, 6-digit release PIN & photo POD' },
  '/alerts': { title: 'Omnichannel Alerting & Bot Hub (SMS & Telegram)', subtitle: 'Pulse SMS + Telegram alert matrix, automatic failover & interactive executive commands' },
  '/hrms': { title: 'ERM — Employee Relationship Management', subtitle: '24/7 furnace shift rotations, crew rosters, attendance logs & high-heat PPE safety certifications' },
  '/erm': { title: 'ERM — Employee Relationship Management', subtitle: '24/7 furnace shift rotations, crew rosters, attendance logs & high-heat PPE safety certifications' },
  '/compliance': { title: 'Content & Compliance Management (CMS)', subtitle: 'Versioned SOPs, MSDS chemical sheets, ISO certs, emissions audits & OCR text search' },
  '/settings': { title: 'Foundary OS Workspace & Integration Settings', subtitle: 'Currency FX buffer, overheat limits, Telegram/SMS webhooks & Edge MQTT credentials' },
};

export function PortalShell({
  portalRole,
  children,
}: {
  portalRole: FoundryRole;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user, workspace, availableRoles, allWorkspaces, switchWorkspace, switchRole, signOut } = useSession();
  const { theme, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [wsOpen, setWsOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  const portalPrefix = ROLE_PORTAL[portalRole] || '/dashboard';

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const strippedPath = useMemo(() => {
    if (!pathname) return '';
    if (pathname === portalPrefix) return '';
    if (pathname.startsWith(`${portalPrefix}/`)) return pathname.slice(portalPrefix.length);
    return pathname;
  }, [pathname, portalPrefix]);

  const pageMeta = useMemo(() => {
    if (ROUTE_TITLES[strippedPath]) return ROUTE_TITLES[strippedPath];
    const seg = '/' + strippedPath.split('/').filter(Boolean)[0];
    return ROUTE_TITLES[seg] || { title: 'Foundary OS', subtitle: workspace?.name || '' };
  }, [strippedPath, workspace?.name]);

  const visibleItems = useMemo(
    () => NAV_ITEMS.filter((i) => !i.roles || i.roles.includes(portalRole)),
    [portalRole]
  );

  const commandItems = useMemo(
    () =>
      visibleItems.map((i) => ({
        label: i.label,
        group: i.section.toUpperCase(),
        href: `${portalPrefix}${i.subPath}`,
        keywords: i.keywords,
      })),
    [visibleItems, portalPrefix]
  );

  const renderSection = (section: NavItem['section'], heading: string) => {
    const items = visibleItems.filter((i) => i.section === section);
    if (!items.length) return null;
    return (
      <div className="space-y-0.5">
        {!collapsed && (
          <div className="px-3 pt-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/80">
            {heading}
          </div>
        )}
        {items.map((item) => {
          const href = `${portalPrefix}${item.subPath}`;
          const active =
            item.subPath === ''
              ? strippedPath === ''
              : strippedPath === item.subPath || strippedPath.startsWith(`${item.subPath}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={href}
              title={collapsed ? item.label : undefined}
              className={`group flex items-center rounded-lg text-[13px] font-medium transition-all duration-150 ${
                collapsed ? 'justify-center py-2' : 'gap-2.5 px-3 py-2'
              } ${
                active
                  ? 'bg-primary/15 text-primary border border-primary/25'
                  : 'text-muted-foreground hover:text-foreground hover:bg-foreground/5 border border-transparent'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'}`} />
              {!collapsed && <span className="truncate flex-1">{item.label}</span>}
              {!collapsed && active && <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />}
            </Link>
          );
        })}
      </div>
    );
  };

  const isFullBleedMap = strippedPath.startsWith('/fleet');

  return (
    <div className="flex h-screen w-screen bg-background text-foreground overflow-hidden">
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/45 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Pulse-identical collapsible sidebar */}
      <aside
        className={`no-print fixed lg:relative inset-y-0 left-0 z-50 flex-shrink-0 flex flex-col border-r border-border bg-card transition-all duration-300 ${
          collapsed ? 'w-16' : 'w-60'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Pulse mid-edge collapse button */}
        <button
          onClick={() => setCollapsed((v) => !v)}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:flex absolute -right-3.5 top-1/2 -translate-y-1/2 w-3.5 h-7 bg-card border border-border rounded-r-full items-center justify-center shadow-sm hover:bg-primary hover:text-white transition-all z-50"
        >
          <span className="text-[10px] font-bold">{collapsed ? '›' : '‹'}</span>
        </button>

        {/* Brand header */}
        <Link
          href={portalPrefix}
          className={`h-14 flex items-center border-b border-border shrink-0 ${
            collapsed ? 'justify-center' : 'px-4 gap-2.5'
          }`}
        >
          <FoundaryLogo size={30} showWordmark={!collapsed} />
          {!collapsed && (
            <span className="ml-auto text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-primary/15 text-primary border border-primary/25">
              HaaS
            </span>
          )}
        </Link>

        {/* Navigation */}
        <nav className="flex-1 px-2 py-2 overflow-y-auto scrollbar-visible">
          {renderSection('operations', 'Plant & Edge Core')}
          {renderSection('commercial', 'Market, CRM & ERP')}
          {renderSection('logistics', 'Fleet & Alerts')}
          {renderSection('governance', 'ERM & Compliance')}
        </nav>

        {/* Bottom Controls (Pulse pattern) */}
        <div className="border-t border-border p-2 space-y-1 shrink-0">
          <button
            onClick={toggleTheme}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-foreground/5 transition-colors ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {!collapsed && <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>}
          </button>
          <button
            onClick={signOut}
            className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500/20 transition-colors text-xs font-semibold`}
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Pulse h-14 Topbar */}
        <header className="no-print h-14 border-b border-border flex items-center justify-between px-4 lg:px-6 bg-card flex-shrink-0 relative z-30 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-foreground truncate">{pageMeta.title}</h1>
              <p className="hidden md:block text-[11px] text-muted-foreground truncate">{pageMeta.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Command Palette trigger */}
            <button
              onClick={() => setCmdOpen(true)}
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-foreground/5 border border-border text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Quick jump</span>
              <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-background border border-border font-mono">⌘K</kbd>
            </button>

            {/* Workspace Switcher (Pulse pill) */}
            {workspace && (
              <div className="relative">
                <button
                  onClick={() => {
                    setWsOpen((v) => !v);
                    setRoleOpen(false);
                  }}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-foreground/5 border border-border hover:border-primary/40 transition-colors"
                >
                  <div
                    className="w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                    style={{ backgroundColor: workspace.color || '#EF233C' }}
                  >
                    {workspace.name?.[0]?.toUpperCase() || 'F'}
                  </div>
                  <span className="hidden md:inline text-xs font-semibold text-foreground max-w-[130px] truncate">
                    {workspace.name}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
                {wsOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setWsOpen(false)} />
                    <div className="absolute right-0 mt-2 w-64 rounded-xl border border-border bg-card shadow-2xl z-50 p-1.5 space-y-1">
                      <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Foundry Plants
                      </div>
                      {allWorkspaces.map((m) => (
                        <button
                          key={m.workspace.$id}
                          onClick={() => {
                            setWsOpen(false);
                            switchWorkspace(m.workspace.$id);
                          }}
                          className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs hover:bg-foreground/5 text-left"
                        >
                          <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span className="flex-1 truncate font-medium text-foreground">{m.workspace.name}</span>
                          {m.workspace.$id === workspace.$id && <Check className="w-3.5 h-3.5 text-primary" />}
                        </button>
                      ))}
                      <Link
                        href="/workspace-select"
                        onClick={() => setWsOpen(false)}
                        className="block px-2.5 py-1.5 text-[11px] font-semibold text-primary hover:bg-primary/10 rounded-lg"
                      >
                        Manage or Create Plant →
                      </Link>
                    </div>
                  </>
                )}
              </div>
            )}

            <NotificationBell portalPrefix={portalPrefix} />

            {/* User & Role Switcher */}
            <div className="relative flex items-center gap-2 pl-2 border-l border-border">
              <div
                className="w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold text-white shrink-0"
                style={{ backgroundColor: resolveColor(user?.name || 'F') }}
              >
                {getInitials(user?.name || 'Foundry')}
              </div>
              <button
                onClick={() => {
                  setRoleOpen((v) => !v);
                  setWsOpen(false);
                }}
                className="hidden sm:flex items-center gap-1.5 text-left"
              >
                <span className="text-xs font-semibold text-foreground max-w-[100px] truncate">
                  {user?.name || 'Operator'}
                </span>
                <RoleBadge role={portalRole} />
                {availableRoles.length > 1 && <ChevronDown className="w-3 h-3 text-muted-foreground" />}
              </button>
              {roleOpen && availableRoles.length > 1 && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setRoleOpen(false)} />
                  <div className="absolute right-0 top-10 w-52 rounded-xl border border-border bg-card shadow-2xl z-50 p-1.5">
                    <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Switch Portal Role
                    </div>
                    {availableRoles.map((rl) => (
                      <button
                        key={rl}
                        onClick={() => {
                          setRoleOpen(false);
                          switchRole(rl);
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs hover:bg-foreground/5"
                      >
                        <span className="font-medium text-foreground">{ROLE_META[rl].label}</span>
                        {rl === portalRole && <Check className="w-3.5 h-3.5 text-primary" />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-hidden">
          {isFullBleedMap ? (
            <div className="h-full w-full overflow-hidden">{children}</div>
          ) : (
            <div className="overflow-y-auto h-full p-4 sm:p-6 scrollbar-visible">{children}</div>
          )}
        </main>
      </div>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} items={commandItems} />
    </div>
  );
}
