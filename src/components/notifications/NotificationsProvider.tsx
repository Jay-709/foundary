'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck, AlertTriangle, Info, Flame, X } from 'lucide-react';
import { useSession } from '@/components/SessionProvider';
import { apiGet, apiPatch } from '@/lib/apiClient';
import { timeAgo } from '@/lib/avatarColor';
import type { NotificationItem } from '@/lib/types';

interface Toast {
  id: string;
  title: string;
  message?: string;
  tone?: 'info' | 'success' | 'warning' | 'error';
}

interface NotificationsContextValue {
  notifications: NotificationItem[];
  unreadCount: number;
  refresh: () => Promise<void>;
  markRead: (id?: string) => Promise<void>;
  pushToast: (t: Omit<Toast, 'id'>) => void;
}

const NotificationsContext = createContext<NotificationsContextValue>({
  notifications: [],
  unreadCount: 0,
  refresh: async () => {},
  markRead: async () => {},
  pushToast: () => {},
});

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const { workspace, user } = useSession();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const refresh = useCallback(async () => {
    if (!workspace?.$id || !user?.$id) return;
    try {
      const res = await apiGet<{ items: NotificationItem[] }>(
        `/api/notifications?workspaceId=${encodeURIComponent(workspace.$id)}`
      );
      setNotifications(res.items || []);
    } catch {
      // ignore transient errors
    }
  }, [workspace?.$id, user?.$id]);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 30_000);
    return () => clearInterval(id);
  }, [refresh]);

  const markRead = useCallback(
    async (id?: string) => {
      if (!workspace?.$id) return;
      try {
        await apiPatch('/api/notifications', { workspaceId: workspace.$id, id, markAll: !id });
        setNotifications((prev) =>
          prev.map((n) => (!id || n.$id === id ? { ...n, isRead: true } : n))
        );
      } catch {
        // ignore
      }
    },
    [workspace?.$id]
  );

  const pushToast = useCallback((t: Omit<Toast, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...t, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 4800);
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <NotificationsContext.Provider value={{ notifications, unreadCount, refresh, markRead, pushToast }}>
      {children}
      {/* Pulse-style bottom-right toast stack */}
      <div className="no-print fixed bottom-4 right-4 z-[9999] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-xl border p-3.5 shadow-2xl bg-card/95 backdrop-blur-md flex items-start gap-2.5 animate-slide-up ${
              t.tone === 'error'
                ? 'border-red-500/40'
                : t.tone === 'warning'
                  ? 'border-amber-500/40'
                  : t.tone === 'success'
                    ? 'border-emerald-500/40'
                    : 'border-border'
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {t.tone === 'error' ? (
                <Flame className="w-4 h-4 text-red-500" />
              ) : t.tone === 'warning' ? (
                <AlertTriangle className="w-4 h-4 text-amber-500" />
              ) : (
                <Info className="w-4 h-4 text-primary" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-foreground">{t.title}</div>
              {t.message && <div className="text-xs text-muted-foreground mt-0.5">{t.message}</div>}
            </div>
            <button
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationsContext);
}

export function NotificationBell({ portalPrefix = '/dashboard' }: { portalPrefix?: string }) {
  const { notifications, unreadCount, markRead } = useNotifications();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-foreground/5 transition-colors border border-transparent hover:border-border"
        title="Notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center shadow">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-border bg-card shadow-2xl z-50 overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between">
              <div className="text-xs font-bold text-foreground uppercase tracking-wider">
                Plant Alerts ({unreadCount} unread)
              </div>
              {unreadCount > 0 && (
                <button
                  onClick={() => markRead()}
                  className="text-[11px] font-medium text-primary hover:underline flex items-center gap-1"
                >
                  <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                </button>
              )}
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-border/60 scrollbar-visible">
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">No plant alerts yet.</div>
              ) : (
                notifications.slice(0, 10).map((n) => (
                  <div
                    key={n.$id}
                    onClick={() => {
                      if (!n.isRead) markRead(n.$id);
                      setOpen(false);
                    }}
                    className={`px-4 py-3 hover:bg-foreground/5 cursor-pointer transition-colors ${
                      !n.isRead ? 'bg-primary/[0.04]' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">{n.title}</span>
                      <span className="text-[10px] text-muted-foreground shrink-0">{timeAgo(n.$createdAt)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{n.message}</p>
                  </div>
                ))
              )}
            </div>
            <div className="px-4 py-2.5 border-t border-border bg-muted/30 flex justify-between items-center">
              <Link
                href={`${portalPrefix}/alerts`}
                onClick={() => setOpen(false)}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Open SMS & Telegram Alert Hub →
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
