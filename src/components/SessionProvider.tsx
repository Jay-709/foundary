'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { account, clearLocalSession } from '@/lib/appwrite';
import { apiGet } from '@/lib/apiClient';
import { FoundryRole, ROLE_PORTAL } from '@/lib/roles';
import type { FoundrySettings, Member, Workspace, WorkspaceMembership } from '@/lib/types';
import { useTheme } from '@/components/ThemeProvider';

export interface SessionUser {
  $id: string;
  name: string;
  email: string;
}

interface SessionContextValue {
  loading: boolean;
  user: SessionUser | null;
  workspace: Workspace | null;
  member: Member | null;
  role: FoundryRole | null;
  availableRoles: FoundryRole[];
  allWorkspaces: WorkspaceMembership[];
  settings: FoundrySettings | null;
  switchWorkspace: (workspaceId: string, targetRole?: FoundryRole) => void;
  switchRole: (role: FoundryRole) => void;
  refreshSession: () => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue>({
  loading: true,
  user: null,
  workspace: null,
  member: null,
  role: null,
  availableRoles: [],
  allWorkspaces: [],
  settings: null,
  switchWorkspace: () => {},
  switchRole: () => {},
  refreshSession: async () => {},
  signOut: async () => {},
});

const PUBLIC_PATHS = [
  '/',
  '/features',
  '/how-it-works',
  '/pricing',
  '/contact-sales',
  '/faq',
  '/auth',
  '/verify',
  '/track',
  '/sms-consent',
];

function isPublicPath(pathname: string | null): boolean {
  if (!pathname || pathname === '/') return true;
  return PUBLIC_PATHS.some((p) => p !== '/' && pathname.startsWith(p));
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { flushTheme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [member, setMember] = useState<Member | null>(null);
  const [role, setRole] = useState<FoundryRole | null>(null);
  const [availableRoles, setAvailableRoles] = useState<FoundryRole[]>([]);
  const [allWorkspaces, setAllWorkspaces] = useState<WorkspaceMembership[]>([]);
  const [settings, setSettings] = useState<FoundrySettings | null>(null);

  const loadSession = useCallback(async () => {
    if (typeof window === 'undefined') return;
    if (sessionStorage.getItem('foundary_signed_out') === '1') {
      setUser(null);
      setWorkspace(null);
      setMember(null);
      setRole(null);
      setAllWorkspaces([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const u = await account.get();
      setUser({ $id: u.$id, name: u.name || u.email, email: u.email });

      const res = await apiGet<{ memberships: WorkspaceMembership[]; members: Member[] }>(
        `/api/my-workspaces?userId=${encodeURIComponent(u.$id)}&email=${encodeURIComponent(u.email)}`
      );

      const memberships = res.memberships || [];
      setAllWorkspaces(memberships);

      const savedWsId = localStorage.getItem('foundary_workspace_id');
      const active =
        memberships.find((m) => m.workspace.$id === savedWsId && m.workspace.isActive !== false) ||
        memberships.find((m) => m.workspace.isActive !== false) ||
        memberships[0] ||
        null;

      if (active) {
        localStorage.setItem('foundary_workspace_id', active.workspace.$id);
        setWorkspace(active.workspace);
        setAvailableRoles(active.roles);

        const savedRole = localStorage.getItem(`foundary_last_role_${active.workspace.$id}`) as FoundryRole | null;
        const resolvedRole: FoundryRole =
          savedRole && active.roles.includes(savedRole) ? savedRole : active.role;
        setRole(resolvedRole);

        const activeMem =
          (res.members || []).find((m) => m.workspaceId === active.workspace.$id && m.role === resolvedRole) ||
          (res.members || []).find((m) => m.workspaceId === active.workspace.$id) ||
          null;
        setMember(activeMem);

        apiGet<{ settings: FoundrySettings | null }>(
          `/api/settings?workspaceId=${encodeURIComponent(active.workspace.$id)}`
        )
          .then((s) => setSettings(s.settings))
          .catch(() => {});
      } else {
        setWorkspace(null);
        setMember(null);
        setRole(null);
        setAvailableRoles([]);
      }
    } catch {
      setUser(null);
      setWorkspace(null);
      setMember(null);
      setRole(null);
      setAvailableRoles([]);
      setAllWorkspaces([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isPublicPath(pathname)) {
      setLoading(false);
      return;
    }
    loadSession();
  }, [pathname, loadSession]);

  const switchWorkspace = useCallback(
    (workspaceId: string, targetRole?: FoundryRole) => {
      const m = allWorkspaces.find((x) => x.workspace.$id === workspaceId);
      if (!m) return;
      localStorage.setItem('foundary_workspace_id', workspaceId);
      const nextRole = targetRole && m.roles.includes(targetRole) ? targetRole : m.role;
      localStorage.setItem(`foundary_last_role_${workspaceId}`, nextRole);
      window.location.href = ROLE_PORTAL[nextRole] || '/dashboard';
    },
    [allWorkspaces]
  );

  const switchRole = useCallback(
    (nextRole: FoundryRole) => {
      if (!workspace) return;
      localStorage.setItem(`foundary_last_role_${workspace.$id}`, nextRole);
      setRole(nextRole);
      window.location.href = ROLE_PORTAL[nextRole] || '/dashboard';
    },
    [workspace]
  );

  const signOut = useCallback(async () => {
    sessionStorage.setItem('foundary_signed_out', '1');
    await flushTheme();
    try {
      await account.deleteSession('current');
    } catch {
      // ignore
    }
    clearLocalSession();
    localStorage.removeItem('foundary_workspace_id');
    window.location.href = '/auth/login';
  }, [flushTheme]);

  return (
    <SessionContext.Provider
      value={{
        loading,
        user,
        workspace,
        member,
        role,
        availableRoles,
        allWorkspaces,
        settings,
        switchWorkspace,
        switchRole,
        refreshSession: loadSession,
        signOut,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  return useContext(SessionContext);
}
