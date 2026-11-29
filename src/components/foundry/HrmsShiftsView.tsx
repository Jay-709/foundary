'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Users,
  ShieldCheck,
  CheckCircle2,
  Plus,
  UserPlus,
  Award,
  Clock,
  HardHat,
  Phone,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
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
  const [openMember, setOpenMember] = useState(false);
  const [openCert, setOpenCert] = useState(false);

  const [shiftForm, setShiftForm] = useState({
    memberName: '',
    shiftType: 'Night 22-06',
    furnaceZone: 'Reverberatory Furnace #1',
    department: 'Smelting Operations',
  });
  const [memberForm, setMemberForm] = useState({
    name: '',
    email: '',
    role: 'Operator',
    title: 'Furnace Technician',
    department: 'Smelting Operations',
    shiftGroup: 'Morning 06-14',
    phone: '+23324',
    hourlyRateUsd: 8.5,
  });
  const [certForm, setCertForm] = useState({
    memberName: '',
    certType: 'Molten Metal Handling & High-Heat PPE',
    certNumber: '',
    expiresAt: new Date(Date.now() + 180 * 86400_000).toISOString().slice(0, 10),
  });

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

  const metrics = useMemo(() => {
    const checkedIn = shifts.filter((s) => s.status === 'checked_in').length;
    const ppeVerified = shifts.filter((s) => s.ppeVerified).length;
    const ppePct = shifts.length ? Math.round((ppeVerified / shifts.length) * 100) : 100;
    const validCerts = certs.filter((c) => c.status === 'valid').length;
    const expiringCerts = certs.filter((c) => c.status !== 'valid').length;
    return { checkedIn, ppePct, validCerts, expiringCerts };
  }, [shifts, certs]);

  const shiftBandData = useMemo(() => {
    const bands = ['Morning 06-14', 'Afternoon 14-22', 'Night 22-06'];
    return bands.map((band) => {
      const assigned = shifts.filter((s) => s.shiftType === band).length;
      const verified = shifts.filter((s) => s.shiftType === band && s.ppeVerified).length;
      return {
        band: band.replace(' 06-14', ' (06-14)').replace(' 14-22', ' (14-22)').replace(' 22-06', ' (22-06)'),
        assigned,
        ppeVerified: verified,
      };
    });
  }, [shifts]);

  const checkIn = async (s: ShiftSchedule, nextStatus: string) => {
    if (!workspace?.$id) return;
    await apiPatch('/api/hrms', { workspaceId: workspace.$id, id: s.$id, status: nextStatus, ppeVerified: true });
    pushToast({ title: `${s.memberName} — ${nextStatus.replace('_', ' ')}`, tone: 'success' });
    load();
  };

  const addShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace?.$id) return;
    await apiPost('/api/hrms', { workspaceId: workspace.$id, kind: 'shift', ...shiftForm });
    pushToast({ title: '24/7 Furnace Shift Scheduled', tone: 'success' });
    setOpenShift(false);
    load();
  };

  const addMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace?.$id) return;
    await apiPost('/api/hrms', { workspaceId: workspace.$id, kind: 'member', ...memberForm });
    pushToast({ title: `Employee ${memberForm.name} added to ERM`, tone: 'success' });
    setOpenMember(false);
    setMemberForm({ name: '', email: '', role: 'Operator', title: 'Furnace Technician', department: 'Smelting Operations', shiftGroup: 'Morning 06-14', phone: '+23324', hourlyRateUsd: 8.5 });
    load();
  };

  const addCert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace?.$id) return;
    await apiPost('/api/hrms', {
      workspaceId: workspace.$id,
      kind: 'cert',
      ...certForm,
      expiresAt: certForm.expiresAt ? new Date(certForm.expiresAt).toISOString() : undefined,
    });
    pushToast({ title: 'High-Heat Safety Certification Logged', tone: 'success' });
    setOpenCert(false);
    load();
  };

  return (
    <div className="space-y-5">
      {/* ERM Header Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-muted-foreground">
          <strong className="text-foreground">ERM — Employee Relationship Management:</strong> 24/7 furnace crew rosters, biometric attendance, high-heat PPE verification, safety certifications &amp; payroll rates.
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setOpenMember(true)} className="px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold inline-flex items-center gap-1.5 transition-colors">
            <UserPlus className="w-3.5 h-3.5 text-primary" /> Add Employee
          </button>
          <button onClick={() => setOpenCert(true)} className="px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold inline-flex items-center gap-1.5 transition-colors">
            <Award className="w-3.5 h-3.5 text-amber-600" /> Log Safety Cert
          </button>
          <button onClick={() => setOpenShift(true)} className="px-4 py-2 rounded-xl gradient-primary text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm shadow-primary/20">
            <Plus className="w-3.5 h-3.5" /> Assign Furnace Shift
          </button>
        </div>
      </div>

      {/* ERM KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Foundry Personnel', value: String(members.length), sub: 'RBAC-scoped plant & fleet staff', icon: Users, accent: 'text-primary bg-primary/10' },
          { label: 'Active Shift Check-Ins', value: `${metrics.checkedIn} / ${shifts.length}`, sub: '24/7 continuous furnace coverage', icon: Clock, accent: 'text-telemetry bg-telemetry/10' },
          { label: 'High-Heat PPE Verified', value: `${metrics.ppePct}%`, sub: 'Aluminized suits & face shields', icon: HardHat, accent: 'text-emerald-600 bg-emerald-500/10' },
          { label: 'Safety Certifications', value: `${metrics.validCerts} Valid`, sub: `${metrics.expiringCerts} expiring or needing renewal`, icon: ShieldCheck, accent: 'text-amber-600 bg-amber-500/10' },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rounded-2xl border border-border bg-card p-4 flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold text-muted-foreground">{k.label}</div>
                <div className="text-2xl font-extrabold font-mono text-foreground mt-1">{k.value}</div>
                <div className="text-[11px] text-muted-foreground mt-0.5">{k.sub}</div>
              </div>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${k.accent}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Visual 24/7 Shift Coverage Chart + Safety Readiness Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 rounded-2xl border border-border bg-card p-5 space-y-3">
          <div>
            <h2 className="text-sm font-bold text-foreground">24/7 Shift Rotation &amp; PPE Verification Coverage</h2>
            <p className="text-[11px] text-muted-foreground">Operator assignment vs verified molten-metal PPE across all 3 daily furnace shifts</p>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={shiftBandData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="band" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="assigned" name="Assigned Operators" fill="#EF233C" radius={[6, 6, 0, 0]} />
                <Bar dataKey="ppeVerified" name="PPE Verified" fill="#10B981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-2 rounded-2xl border border-border bg-card p-5 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-sm font-bold text-foreground">24/7 Shift Clock Readiness</h2>
            <p className="text-[11px] text-muted-foreground">Live shift rotation timeline across furnace zones</p>
          </div>
          <div className="space-y-3">
            {[
              { name: 'Morning Shift', hours: '06:00 – 14:00', color: 'bg-amber-500', count: shifts.filter((s) => s.shiftType === 'Morning 06-14').length },
              { name: 'Afternoon Shift', hours: '14:00 – 22:00', color: 'bg-primary', count: shifts.filter((s) => s.shiftType === 'Afternoon 14-22').length },
              { name: 'Night Smelt Shift', hours: '22:00 – 06:00', color: 'bg-indigo-500', count: shifts.filter((s) => s.shiftType === 'Night 22-06').length },
            ].map((band) => {
              const pct = shifts.length ? Math.min(100, Math.round((band.count / Math.max(1, shifts.length)) * 100)) : 33;
              return (
                <div key={band.name} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground">{band.name} <span className="text-muted-foreground font-mono text-[10px]">({band.hours})</span></span>
                    <span className="font-mono font-bold text-foreground">{band.count} crew</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                    <div className={`h-full rounded-full ${band.color} transition-all duration-500`} style={{ width: `${Math.max(12, pct)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
            Automated Telegram/SMS alert fires 14 days before any high-heat PPE or crane safety certification expires.
          </div>
        </div>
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
            <ShieldCheck className="w-4 h-4 text-primary" /> High-Heat PPE &amp; Safety Certifications ({certs.length})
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

      {/* Employee Directory */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-foreground">ERM Employee Directory &amp; Plant RBAC ({members.length})</h3>
          <button onClick={() => setOpenMember(true)} className="text-xs font-semibold text-primary hover:underline">
            + Add Personnel
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
          {members.map((m) => (
            <div key={m.$id} className="p-3.5 rounded-xl border border-border bg-background space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-foreground">{m.name}</div>
                  <div className="text-muted-foreground">{m.title || m.role} · {m.department || 'Plant Ops'}</div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[10px] font-bold">
                  {m.role}
                </span>
              </div>
              <div className="text-[11px] font-mono text-muted-foreground truncate">{m.email}</div>
              <div className="flex items-center justify-between pt-1.5 border-t border-border/60 text-[11px]">
                <span className="text-muted-foreground inline-flex items-center gap-1">
                  <Phone className="w-3 h-3" /> {m.phone || 'On file'}
                </span>
                <span className="text-emerald-600 font-semibold">{m.ppeStatus || 'PPE Compliant'}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <SlidePanel open={openShift} onClose={() => setOpenShift(false)} title="Assign 24/7 Furnace Shift">
        <form onSubmit={addShift} className="space-y-3 text-xs">
          <input required value={shiftForm.memberName} onChange={(e) => setShiftForm({ ...shiftForm, memberName: e.target.value })} placeholder="Operator Name" className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
          <select value={shiftForm.shiftType} onChange={(e) => setShiftForm({ ...shiftForm, shiftType: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-border bg-background">
            <option>Morning 06-14</option>
            <option>Afternoon 14-22</option>
            <option>Night 22-06</option>
          </select>
          <input value={shiftForm.furnaceZone} onChange={(e) => setShiftForm({ ...shiftForm, furnaceZone: e.target.value })} placeholder="Furnace Zone" className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
          <button type="submit" className="w-full h-10 rounded-xl gradient-primary font-semibold">Schedule Shift</button>
        </form>
      </SlidePanel>

      <SlidePanel open={openMember} onClose={() => setOpenMember(false)} title="Add Employee to ERM Directory">
        <form onSubmit={addMember} className="space-y-3 text-xs">
          <input required value={memberForm.name} onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })} placeholder="Full Name (e.g. Kofi Boateng)" className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
          <input required type="email" value={memberForm.email} onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })} placeholder="Work Email" className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
          <div className="grid grid-cols-2 gap-3">
            <select value={memberForm.role} onChange={(e) => setMemberForm({ ...memberForm, role: e.target.value })} className="h-9 px-3 rounded-lg border border-border bg-background">
              <option>Operator</option>
              <option>PlantManager</option>
              <option>Driver</option>
              <option>Admin</option>
            </select>
            <input value={memberForm.title} onChange={(e) => setMemberForm({ ...memberForm, title: e.target.value })} placeholder="Job Title" className="h-9 px-3 rounded-lg border border-border bg-background" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input value={memberForm.department} onChange={(e) => setMemberForm({ ...memberForm, department: e.target.value })} placeholder="Department" className="h-9 px-3 rounded-lg border border-border bg-background" />
            <select value={memberForm.shiftGroup} onChange={(e) => setMemberForm({ ...memberForm, shiftGroup: e.target.value })} className="h-9 px-3 rounded-lg border border-border bg-background">
              <option>Morning 06-14</option>
              <option>Afternoon 14-22</option>
              <option>Night 22-06</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input value={memberForm.phone} onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })} placeholder="Phone (+233...)" className="h-9 px-3 rounded-lg border border-border bg-background" />
            <input type="number" step="0.5" value={memberForm.hourlyRateUsd} onChange={(e) => setMemberForm({ ...memberForm, hourlyRateUsd: Number(e.target.value) })} placeholder="Hourly Rate USD" className="h-9 px-3 rounded-lg border border-border bg-background" />
          </div>
          <button type="submit" className="w-full h-10 rounded-xl gradient-primary font-semibold">Add Employee</button>
        </form>
      </SlidePanel>

      <SlidePanel open={openCert} onClose={() => setOpenCert(false)} title="Log High-Heat PPE & Safety Certification">
        <form onSubmit={addCert} className="space-y-3 text-xs">
          <input required value={certForm.memberName} onChange={(e) => setCertForm({ ...certForm, memberName: e.target.value })} placeholder="Employee Name" className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
          <input required value={certForm.certType} onChange={(e) => setCertForm({ ...certForm, certType: e.target.value })} placeholder="Certification Type" className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
          <div className="grid grid-cols-2 gap-3">
            <input value={certForm.certNumber} onChange={(e) => setCertForm({ ...certForm, certNumber: e.target.value })} placeholder="Cert # (optional)" className="h-9 px-3 rounded-lg border border-border bg-background" />
            <input type="date" value={certForm.expiresAt} onChange={(e) => setCertForm({ ...certForm, expiresAt: e.target.value })} className="h-9 px-3 rounded-lg border border-border bg-background" />
          </div>
          <button type="submit" className="w-full h-10 rounded-xl gradient-primary font-semibold">Save Safety Certification</button>
        </form>
      </SlidePanel>
    </div>
  );
}
