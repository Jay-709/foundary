'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Wrench, AlertTriangle, CheckCircle2, RotateCcw, Plus } from 'lucide-react';
import { useSession } from '@/components/SessionProvider';
import { useNotifications } from '@/components/notifications/NotificationsProvider';
import { apiGet, apiPatch, apiPost } from '@/lib/apiClient';
import { SlidePanel } from '@/components/ui/SlidePanel';
import type { Asset, MaintenanceOrder } from '@/lib/types';

export function CmmsView() {
  const { workspace } = useSession();
  const { pushToast } = useNotifications();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [orders, setOrders] = useState<MaintenanceOrder[]>([]);
  const [openWo, setOpenWo] = useState(false);
  const [woForm, setWoForm] = useState({ assetName: '', type: 'preventive', priority: 'high', description: '', assignedToName: 'Samuel Adjei', costUsd: 450 });

  const load = useCallback(async () => {
    if (!workspace?.$id) return;
    const res = await apiGet<{ assets: Asset[]; orders: MaintenanceOrder[] }>(`/api/cmms?workspaceId=${encodeURIComponent(workspace.$id)}`);
    setAssets(res.assets || []);
    setOrders(res.orders || []);
  }, [workspace?.$id]);

  useEffect(() => {
    load();
  }, [load]);

  const relineAsset = async (a: Asset) => {
    if (!workspace?.$id) return;
    await apiPatch('/api/cmms', { workspaceId: workspace.$id, kind: 'reline_asset', id: a.$id });
    pushToast({ title: `${a.name} Refractory Relined`, message: 'Heat wear counter reset to 0 heats.', tone: 'success' });
    load();
  };

  const completeWo = async (o: MaintenanceOrder) => {
    if (!workspace?.$id) return;
    await apiPatch('/api/cmms', { workspaceId: workspace.$id, id: o.$id, status: 'completed', downtimeHours: o.downtimeHours || 2.5 });
    pushToast({ title: `${o.woNumber} Completed`, tone: 'success' });
    load();
  };

  const createWo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace?.$id) return;
    await apiPost('/api/cmms', { workspaceId: workspace.$id, ...woForm, assetName: woForm.assetName || assets[0]?.name || 'Furnace #1' });
    pushToast({ title: 'CMMS Work Order Created', tone: 'success' });
    setOpenWo(false);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="text-xs text-muted-foreground">
          Furnace refractory lining wear cycles, crane/blower health, and Edge-triggered anomaly breakdown orders.
        </div>
        <button onClick={() => setOpenWo(true)} className="px-4 py-2 rounded-xl gradient-primary text-xs font-semibold inline-flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5" /> New Work Order
        </button>
      </div>

      {/* Refractory & Asset Health Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {assets.map((a) => {
          const wearPct = Math.min(100, Math.round((a.liningHeatsCount / Math.max(1, a.liningMaxHeats)) * 100));
          const critical = wearPct >= 85;
          return (
            <div key={a.$id} className="rounded-2xl border border-border bg-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-mono font-bold text-primary">{a.assetCode} · {a.category}</span>
                  <h3 className="text-sm font-bold text-foreground mt-0.5">{a.name}</h3>
                  <div className="text-[11px] text-muted-foreground">{a.location}</div>
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${a.status === 'operational' ? 'bg-emerald-500/15 text-emerald-600' : 'bg-amber-500/15 text-amber-600'}`}>
                  {a.status}
                </span>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-muted-foreground">Refractory / Service Cycle</span>
                  <span className={`font-mono font-bold ${critical ? 'text-red-500' : 'text-foreground'}`}>
                    {a.liningHeatsCount} / {a.liningMaxHeats} heats ({wearPct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div className={`h-full rounded-full ${critical ? 'bg-red-500' : wearPct >= 65 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${wearPct}%` }} />
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-border/60 text-[11px] text-muted-foreground">
                <span>Max: {a.maxTempThresholdC}°C · {a.vibrationThresholdMms}mm/s</span>
                <button onClick={() => relineAsset(a)} className="text-primary font-semibold hover:underline inline-flex items-center gap-1">
                  <RotateCcw className="w-3 h-3" /> Log Reline
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Work Orders Table */}
      <div className="rounded-2xl border border-border bg-card overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-border text-sm font-bold text-foreground flex items-center gap-2">
          <Wrench className="w-4 h-4 text-primary" /> Maintenance Work Orders ({orders.length})
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/30 text-[10px] uppercase text-muted-foreground">
              <th className="text-left px-4 py-2.5">WO # / Asset</th>
              <th className="text-left px-4 py-2.5">Type &amp; Trigger</th>
              <th className="text-left px-4 py-2.5">Priority</th>
              <th className="text-left px-4 py-2.5">Assigned</th>
              <th className="text-right px-4 py-2.5">Est. Cost</th>
              <th className="text-left px-4 py-2.5">Status</th>
              <th className="text-right px-4 py-2.5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {orders.map((o) => (
              <tr key={o.$id}>
                <td className="px-4 py-3">
                  <div className="font-mono font-bold text-primary">{o.woNumber}</div>
                  <div className="text-foreground font-semibold">{o.assetName}</div>
                </td>
                <td className="px-4 py-3">
                  <div className="font-semibold uppercase text-[10px] text-muted-foreground">{o.type.replace('_', ' ')}</div>
                  <div className="text-foreground flex items-center gap-1">
                    {o.type === 'edge_anomaly' && <AlertTriangle className="w-3 h-3 text-red-500 shrink-0" />}
                    {o.triggerSource || o.description}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${o.priority === 'critical' ? 'bg-red-500/20 text-red-500' : o.priority === 'high' ? 'bg-amber-500/15 text-amber-600' : 'bg-muted text-muted-foreground'}`}>
                    {o.priority}
                  </span>
                </td>
                <td className="px-4 py-3">{o.assignedToName}</td>
                <td className="px-4 py-3 text-right font-mono">${o.costUsd.toLocaleString()}</td>
                <td className="px-4 py-3 uppercase text-[10px] font-bold">{o.status}</td>
                <td className="px-4 py-3 text-right">
                  {o.status !== 'completed' ? (
                    <button onClick={() => completeWo(o)} className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-600 font-semibold inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Complete
                    </button>
                  ) : (
                    <span className="text-emerald-600 font-semibold">Closed</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <SlidePanel open={openWo} onClose={() => setOpenWo(false)} title="Create Maintenance Work Order">
        <form onSubmit={createWo} className="space-y-3 text-xs">
          <select value={woForm.assetName} onChange={(e) => setWoForm({ ...woForm, assetName: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-border bg-background">
            {assets.map((a) => <option key={a.$id} value={a.name}>{a.name}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <select value={woForm.type} onChange={(e) => setWoForm({ ...woForm, type: e.target.value })} className="h-9 px-3 rounded-lg border border-border bg-background">
              <option value="preventive">Preventive</option>
              <option value="breakdown">Breakdown</option>
              <option value="refractory_reline">Refractory Reline</option>
            </select>
            <select value={woForm.priority} onChange={(e) => setWoForm({ ...woForm, priority: e.target.value })} className="h-9 px-3 rounded-lg border border-border bg-background">
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
            </select>
          </div>
          <textarea value={woForm.description} onChange={(e) => setWoForm({ ...woForm, description: e.target.value })} placeholder="Work scope & spare parts needed..." rows={3} className="w-full p-3 rounded-lg border border-border bg-background" />
          <div className="grid grid-cols-2 gap-3">
            <input value={woForm.assignedToName} onChange={(e) => setWoForm({ ...woForm, assignedToName: e.target.value })} placeholder="Technician" className="h-9 px-3 rounded-lg border border-border bg-background" />
            <input type="number" value={woForm.costUsd} onChange={(e) => setWoForm({ ...woForm, costUsd: Number(e.target.value) })} placeholder="Parts Cost USD" className="h-9 px-3 rounded-lg border border-border bg-background" />
          </div>
          <button type="submit" className="w-full h-10 rounded-xl gradient-primary font-semibold">Open Work Order</button>
        </form>
      </SlidePanel>
    </div>
  );
}
