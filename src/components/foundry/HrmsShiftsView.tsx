'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Users, ShieldCheck, CheckCircle2, Plus } from 'lucide-react';
import { useSession } from '@/components/SessionProvider';
import { useNotifications } from '@/components/notifications/NotificationsProvider';
import { apiGet, apiPatch, apiPost } from '@/lib/apiClient';
import { SlidePanel } from '@/components/ui/SlidePanel';
import type { Member, SafetyCert, ShiftSchedule } from '@/lib/types';

export function HrmsShiftsView() {
  const { workspace } = useSession();
  const { pushToast } = useNotifications();
  const [members, setMembers] = useState<Member[]>([]);
  const [shifts, setShifts] = useState<ShiftSchedule[]>([]);
  const [certs, setCerts] = useState<SafetyCert[]>([]);
  const [openShift, setOpenShift] = useState(false);
  const [form, setForm] = useState({ memberName: '', shiftType: 'Night 22-06', furnaceZone: 'Reverberatory Furnace #1', department: 'Smelting Operations' });

  const load = useCallback(async () => {
    if (!workspace?.$id) return;
    const res = await apiGet<{ members: Member[]; shifts: ShiftSchedule[]; certs: SafetyCert[] }>(
      `/api/hrms?workspaceId=${encodeURIComponent(workspace.$id)}`
    );
    setMembers(res.members || []);
    setShifts(res.shifts || []);
    setCerts(res.certs || []);
  }, [workspace?.$id]);

  useEffect(() => {
    load();
  }, [load]);

  const checkIn = async (s: ShiftSchedule, nextStatus: string) => {
    if (!workspace?.$id) return;
    await apiPatch('/api/hrms', { workspaceId: workspace.$id, id: s.$id, status: nextStatus, ppeVerified: true });
    pushToast({ title: `${s.memberName} — ${nextStatus.replace('_', ' ')}`, tone: 'success' });
    load();
  };

  const addShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace?.$id) return;
    await apiPost('/api/hrms', { workspaceId: workspace.$id, kind: 'shift', ...form });
    pushToast({ title: '24/7 Furnace Shift Scheduled', tone: 'success' });
    setOpenShift(false);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="text-xs text-muted-foreground">
          24/7 furnace shift rotation schedules, biometric attendance, high-heat PPE verification &amp; safety certification expiry alerts.
        </div>
        <button onClick={() => setOpenShift(true)} className="px-4 py-2 rounded-xl gradient-primary text-xs font-semibold inline-flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5" /> Assign Furnace Shift
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 24/7 Shift Roster */}
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border text-sm font-bold text-foreground flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" /> 24/7 Furnace Shift Roster ({shifts.length})
          </div>
          <div className="divide-y divide-border/60">
            {shifts.map((s) => (
              <div key={s.$id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-semibold text-foreground">{s.memberName} · <span className="text-primary">{s.shiftType}</span></div>
                  <div className="text-muted-foreground">{s.furnaceZone} · {s.shiftDate} · {s.ppeVerified ? 'High-Heat PPE Verified' : 'PPE Pending'}</div>
                </div>
                <div className="flex items-center gap-2">
                  {s.status === 'scheduled' ? (
                    <button onClick={() => checkIn(s, 'checked_in')} className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-600 font-semibold">Check In + PPE</button>
                  ) : s.status === 'checked_in' ? (
                    <button onClick={() => checkIn(s, 'completed')} className="px-2.5 py-1 rounded-lg bg-primary/15 text-primary font-semibold">Clock Out</button>
                  ) : (
                    <span className="text-emerald-600 font-semibold inline-flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Done</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* High-Heat PPE & Safety Certs */}
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border text-sm font-bold text-foreground flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-primary" /> High-Heat PPE &amp; Safety Certifications
          </div>
          <div className="divide-y divide-border/60">
            {certs.map((c) => (
              <div key={c.$id} className="px-5 py-3.5 space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground">{c.memberName}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${c.status === 'valid' ? 'bg-emerald-500/15 text-emerald-600' : 'bg-amber-500/15 text-amber-600'}`}>
                    {c.status.replace('_', ' ')}
                  </span>
                </div>
                <div className="text-muted-foreground">{c.certType} ({c.certNumber})</div>
                <div className="text-[11px] text-muted-foreground">
                  Expires: {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString() : '—'}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Directory */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-2 text-xs">
        <h3 className="text-sm font-bold text-foreground">Workspace Personnel &amp; RBAC ({members.length})</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
          {members.map((m) => (
            <div key={m.$id} className="p-3 rounded-xl border border-border bg-background">
              <div className="font-bold text-foreground">{m.name}</div>
              <div className="text-muted-foreground">{m.role} · {m.department || 'Plant Ops'}</div>
              <div className="text-[11px] font-mono text-muted-foreground mt-1">{m.email}</div>
            </div>
          ))}
        </div>
      </div>

      <SlidePanel open={openShift} onClose={() => setOpenShift(false)} title="Assign 24/7 Furnace Shift">
        <form onSubmit={addShift} className="space-y-3 text-xs">
          <input required value={form.memberName} onChange={(e) => setForm({ ...form, memberName: e.target.value })} placeholder="Operator Name" className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
          <select value={form.shiftType} onChange={(e) => setForm({ ...form, shiftType: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-border bg-background">
            <option>Morning 06-14</option>
            <option>Afternoon 14-22</option>
            <option>Night 22-06</option>
          </select>
          <input value={form.furnaceZone} onChange={(e) => setForm({ ...form, furnaceZone: e.target.value })} placeholder="Furnace Zone" className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
          <button type="submit" className="w-full h-10 rounded-xl gradient-primary font-semibold">Schedule Shift</button>
        </form>
      </SlidePanel>
    </div>
  );
}
