'use client';

import React, { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Truck, ShieldCheck, AlertTriangle, CheckCircle2, Lock, Unlock, Radio, ExternalLink, Plus } from 'lucide-react';
import { useSession } from '@/components/SessionProvider';
import { useNotifications } from '@/components/notifications/NotificationsProvider';
import { apiGet, apiPatch, apiPost } from '@/lib/apiClient';
import { vehicleStatus, formatAge } from '@/lib/vehicleStatus';
import { SlidePanel } from '@/components/ui/SlidePanel';
import type { Customer, Dispatch, FinishedInventory, FleetVehicle, GpsBreadcrumb } from '@/lib/types';

const FleetTelemetryMap = dynamic(() => import('@/components/map/FleetTelemetryMap'), { ssr: false });

export function FleetDispatchView() {
  const { workspace } = useSession();
  const { pushToast } = useNotifications();
  const [vehicles, setVehicles] = useState<FleetVehicle[]>([]);
  const [dispatches, setDispatches] = useState<Dispatch[]>([]);
  const [breadcrumbs, setBreadcrumbs] = useState<GpsBreadcrumb[]>([]);
  const [batches, setBatches] = useState<FinishedInventory[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [focus, setFocus] = useState<{ lat: number; lng: number; zoom?: number; nonce: number } | null>(null);
  const [tab, setTab] = useState<'dispatches' | 'devices'>('dispatches');
  const [podModal, setPodModal] = useState<Dispatch | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [openDispatchModal, setOpenDispatchModal] = useState(false);
  const [liveSim, setLiveSim] = useState(false);

  const [newDsp, setNewDsp] = useState({
    customerId: '',
    vehicleId: '',
    batchId: '',
    destName: 'Accra Extrusions (Spintex Yard)',
    netWeightKg: 4265,
  });

  const load = useCallback(async () => {
    if (!workspace?.$id) return;
    const res = await apiGet<{
      vehicles: FleetVehicle[];
      dispatches: Dispatch[];
      breadcrumbs: GpsBreadcrumb[];
      batches: FinishedInventory[];
      customers: Customer[];
    }>(`/api/fleet?workspaceId=${encodeURIComponent(workspace.$id)}`);
    setVehicles(res.vehicles || []);
    setDispatches(res.dispatches || []);
    setBreadcrumbs(res.breadcrumbs || []);
    setBatches(res.batches || []);
    setCustomers(res.customers || []);
  }, [workspace?.$id]);

  useEffect(() => {
    load();
  }, [load]);

  // Pulse-style Live Simulation Mode (advances truck along Tema -> Accra Motorway)
  useEffect(() => {
    if (!liveSim || !workspace?.$id || vehicles.length === 0) return;
    const id = setInterval(async () => {
      const v = vehicles[0];
      const d = dispatches.find((x) => x.vehicleId === v.$id && x.status !== 'delivered');
      const nextLat = Number((v.lat - 0.0022).toFixed(5));
      const nextLng = Number((v.lng - 0.0045).toFixed(5));
      await apiPost('/api/fleet/telemetry', {
        workspaceId: workspace.$id,
        vehicleId: v.$id,
        dispatchId: d?.$id || '',
        lat: nextLat,
        lng: nextLng,
        speedKmh: 62,
        engineOn: true,
        batteryLevel: 0.84,
      }).catch(() => {});
      load();
    }, 6000);
    return () => clearInterval(id);
  }, [liveSim, workspace?.$id, vehicles, dispatches, load]);

  const toggleVehicleTracking = async (v: FleetVehicle) => {
    if (!workspace?.$id) return;
    await apiPatch('/api/fleet', { workspaceId: workspace.$id, kind: 'vehicle', id: v.$id, isTracking: !v.isTracking });
    load();
  };

  const updateFreq = async (v: FleetVehicle, freq: number) => {
    if (!workspace?.$id) return;
    await apiPatch('/api/fleet', { workspaceId: workspace.$id, kind: 'vehicle', id: v.$id, trackingFrequencySec: freq });
    pushToast({ title: `Updated ${v.plateNumber} GPS interval to ${freq}s`, tone: 'success' });
    load();
  };

  const confirmPod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace?.$id || !podModal) return;
    try {
      const res = await apiPatch<{ invoice: { invoiceNumber: string; totalLocal: number } }>('/api/fleet', {
        workspaceId: workspace.$id,
        kind: 'confirm_pod',
        id: podModal.$id,
        releasePin: pinInput,
      });
      pushToast({
        title: `POD Verified & ERP Invoice ${res.invoice.invoiceNumber} Auto-Issued!`,
        message: `Total GHS ${res.invoice.totalLocal.toLocaleString()} posted to General Ledger.`,
        tone: 'success',
      });
      setPodModal(null);
      setPinInput('');
      load();
    } catch (err) {
      pushToast({ title: 'PIN Verification Failed', message: err instanceof Error ? err.message : '', tone: 'error' });
    }
  };

  const createDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace?.$id) return;
    const cust = customers.find((c) => c.$id === newDsp.customerId) || customers[0];
    const veh = vehicles.find((v) => v.$id === newDsp.vehicleId) || vehicles[0];
    const batch = batches.find((b) => b.$id === newDsp.batchId) || batches[0];
    const res = await apiPost<{ dispatch: Dispatch }>('/api/fleet', {
      workspaceId: workspace.$id,
      customerId: cust?.$id || '',
      customerName: cust?.companyName || 'Metal Buyer',
      customerPhone: cust?.phone || '+233244812090',
      vehicleId: veh?.$id || '',
      plateNumber: veh?.plateNumber || 'GT 4821-24',
      driverName: veh?.driverName || 'Driver',
      driverPhone: veh?.driverPhone || '',
      batchId: batch?.$id || '',
      batchCode: batch?.batchCode || 'BN-AL6063',
      mtrId: batch?.mtrId || '',
      mtrPassed: batch?.qaStatus === 'passed',
      mesWeightKg: batch?.weightKg || newDsp.netWeightKg,
      netWeightKg: newDsp.netWeightKg,
      destName: newDsp.destName,
    });
    pushToast({
      title: res.dispatch.gatePassUnlocked
        ? `Gate Pass UNLOCKED — ${res.dispatch.waybillNumber}`
        : `Gate Pass LOCKED (QA/Weight Mismatch)`,
      message: res.dispatch.gatePassUnlocked
        ? `Buyer notified via SMS/Telegram with Release PIN ${res.dispatch.releasePin}`
        : 'Pass OES Lab MTR and match weighbridge net weight to unlock gate.',
      tone: res.dispatch.gatePassUnlocked ? 'success' : 'warning',
    });
    setOpenDispatchModal(false);
    load();
  };

  return (
    <div className="h-full w-full flex flex-col lg:flex-row overflow-hidden">
      {/* Left Panel: Pulse Devices & Active Dispatches */}
      <div className="w-full lg:w-[410px] border-b lg:border-b-0 lg:border-r border-border bg-card flex flex-col shrink-0 max-h-[46vh] lg:max-h-full">
        <div className="p-3.5 border-b border-border flex items-center justify-between gap-2">
          <div className="flex gap-1 bg-muted/60 p-0.5 rounded-lg">
            <button
              onClick={() => setTab('dispatches')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold ${tab === 'dispatches' ? 'bg-card text-primary shadow-xs' : 'text-muted-foreground'}`}
            >
              Dispatches ({dispatches.length})
            </button>
            <button
              onClick={() => setTab('devices')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold ${tab === 'devices' ? 'bg-card text-primary shadow-xs' : 'text-muted-foreground'}`}
            >
              Pulse Devices ({vehicles.length})
            </button>
          </div>
          <div className="flex gap-1.5">
            <button
              onClick={() => setLiveSim((v) => !v)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border ${
                liveSim ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600' : 'border-border text-muted-foreground'
              }`}
            >
              <Radio className={`w-3 h-3 ${liveSim ? 'animate-pulse' : ''}`} /> {liveSim ? 'Live ON' : 'Sim GPS'}
            </button>
            <button
              onClick={() => setOpenDispatchModal(true)}
              className="px-2.5 py-1 rounded-lg gradient-primary text-[11px] font-semibold inline-flex items-center gap-1"
            >
              <Plus className="w-3 h-3" /> Dispatch
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 scrollbar-visible">
          {tab === 'dispatches' &&
            dispatches.map((d) => {
              const veh = vehicles.find((v) => v.$id === d.vehicleId);
              return (
                <div
                  key={d.$id}
                  onClick={() =>
                    veh && setFocus({ lat: veh.lat, lng: veh.lng, zoom: 13, nonce: Date.now() })
                  }
                  className="rounded-xl border border-border bg-background p-3.5 hover:border-primary/40 cursor-pointer space-y-2 transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-xs font-bold text-primary">{d.waybillNumber}</div>
                      <div className="text-xs font-semibold text-foreground">{d.customerName}</div>
                      <div className="text-[11px] text-muted-foreground">{d.plateNumber} · {d.driverName}</div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        d.status === 'delivered'
                          ? 'bg-emerald-500/15 text-emerald-600'
                          : d.status === 'stop_alert'
                            ? 'bg-red-500/20 text-red-500 animate-pulse'
                            : d.status === 'qa_hold'
                              ? 'bg-amber-500/15 text-amber-600'
                              : 'bg-sky-500/15 text-sky-600'
                      }`}
                    >
                      {d.status.replace('_', ' ')}
                    </span>
                  </div>

                  {/* Gate Pass & Chain of Custody Indicators */}
                  <div className="flex flex-wrap gap-1.5 text-[10px]">
                    <span className={`px-1.5 py-0.5 rounded inline-flex items-center gap-1 font-semibold ${d.gatePassUnlocked ? 'bg-emerald-500/10 text-emerald-600' : 'bg-red-500/10 text-red-500'}`}>
                      {d.gatePassUnlocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                      Gate {d.gatePassUnlocked ? 'Unlocked' : 'Locked'}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-mono">
                      {d.batchCode} ({d.netWeightKg}kg)
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary font-mono font-bold">
                      PIN: {d.releasePin}
                    </span>
                  </div>

                  {d.status === 'stop_alert' && (
                    <div className="text-[11px] text-red-500 font-semibold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> Unscheduled stop: {d.unscheduledStopMin} min!
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1 border-t border-border/60 gap-2">
                    <a
                      href={`/track/${d.trackingToken}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-[11px] font-semibold text-telemetry hover:underline inline-flex items-center gap-1"
                    >
                      Buyer Live Link <ExternalLink className="w-3 h-3" />
                    </a>
                    {d.status !== 'delivered' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setPodModal(d);
                          setPinInput(d.releasePin);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Verify PIN &amp; Invoice
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

          {tab === 'devices' &&
            vehicles.map((v) => {
              const st = vehicleStatus({ engineOn: v.engineOn, speed: v.speedKmh, timestamp: v.lastSeenAt });
              return (
                <div
                  key={v.$id}
                  onClick={() => setFocus({ lat: v.lat, lng: v.lng, zoom: 14, nonce: Date.now() })}
                  className="rounded-xl border border-border bg-background p-3.5 space-y-2 cursor-pointer hover:border-primary/40"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: v.color || '#EF233C' }} />
                      <div>
                        <div className="text-xs font-bold text-foreground">{v.plateNumber} · {v.vehicleName}</div>
                        <div className="text-[11px] text-muted-foreground font-mono">{v.deviceId} · {v.driverName}</div>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold" style={{ color: st.color }}>
                      {st.label}
                    </span>
                  </div>

                  {/* Pulse Devices Tracking Toggle + Frequency Picker */}
                  <div className="flex items-center justify-between pt-2 border-t border-border/60 text-[11px]">
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">GPS Track:</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleVehicleTracking(v);
                        }}
                        className={`w-8 h-4 rounded-full p-0.5 transition-colors ${v.isTracking ? 'bg-emerald-500' : 'bg-muted-foreground/30'}`}
                      >
                        <div className={`w-3 h-3 rounded-full bg-white transition-transform ${v.isTracking ? 'translate-x-4' : ''}`} />
                      </button>
                    </div>
                    <select
                      value={v.trackingFrequencySec}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => updateFreq(v, Number(e.target.value))}
                      className="px-2 py-0.5 rounded border border-border bg-card text-[11px]"
                    >
                      <option value={10}>Live (10s)</option>
                      <option value={15}>Fast (15s)</option>
                      <option value={30}>Real-time (30s)</option>
                      <option value={60}>Frequent (60s)</option>
                      <option value={300}>Standard (5m)</option>
                    </select>
                  </div>
                  <div className="text-[10px] text-muted-foreground flex justify-between">
                    <span>Battery: {Math.round((v.batteryLevel || 0.85) * 100)}% ({v.networkType})</span>
                    <span>Last fix: {formatAge(st.ageSeconds)}</span>
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      {/* Right Pane: Full-Bleed Pulse Leaflet Fleet & Geofence Map */}
      <div className="flex-1 relative min-h-[360px]">
        <FleetTelemetryMap
          vehicles={vehicles}
          dispatches={dispatches}
          breadcrumbs={breadcrumbs}
          focus={focus}
        />
      </div>

      {/* POD & 6-Digit Buyer Release PIN Verification Panel */}
      <SlidePanel
        open={Boolean(podModal)}
        onClose={() => setPodModal(null)}
        title={`Confirm Digital POD — ${podModal?.waybillNumber || ''}`}
        subtitle="Verifying the buyer's 6-digit release PIN unlocks cargo offload and automatically generates the ERP tax invoice."
      >
        <form onSubmit={confirmPod} className="space-y-4 text-xs">
          <div className="p-3.5 rounded-xl border border-border bg-background space-y-1">
            <div><strong>Buyer:</strong> {podModal?.customerName}</div>
            <div><strong>Batch:</strong> {podModal?.batchCode} ({podModal?.netWeightKg} kg)</div>
            <div><strong>Truck:</strong> {podModal?.plateNumber} ({podModal?.driverName})</div>
          </div>
          <div>
            <label className="block font-semibold text-muted-foreground mb-1">6-Digit Buyer Release PIN</label>
            <input
              required
              maxLength={6}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Enter 6-digit PIN"
              className="w-full h-11 px-4 rounded-xl border border-border bg-background font-mono text-lg tracking-[0.35em] text-center font-bold"
            />
          </div>
          <button type="submit" className="w-full h-10 rounded-xl gradient-primary font-semibold inline-flex items-center justify-center gap-2">
            <ShieldCheck className="w-4 h-4" /> Verify PIN, Complete POD &amp; Issue ERP Invoice
          </button>
        </form>
      </SlidePanel>

      {/* New Dispatch Modal */}
      <SlidePanel open={openDispatchModal} onClose={() => setOpenDispatchModal(false)} title="Create Geofenced Dispatch & Gate Pass">
        <form onSubmit={createDispatch} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-muted-foreground mb-1">Buyer Account</label>
            <select value={newDsp.customerId} onChange={(e) => setNewDsp({ ...newDsp, customerId: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-border bg-background">
              {customers.map((c) => <option key={c.$id} value={c.$id}>{c.companyName} ({c.city})</option>)}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-muted-foreground mb-1">Finished Batch (Requires MTR QA Pass)</label>
            <select value={newDsp.batchId} onChange={(e) => {
              const b = batches.find((x) => x.$id === e.target.value);
              setNewDsp({ ...newDsp, batchId: e.target.value, netWeightKg: b?.weightKg || newDsp.netWeightKg });
            }} className="w-full h-9 px-3 rounded-lg border border-border bg-background">
              {batches.map((b) => <option key={b.$id} value={b.$id}>{b.batchCode} — {b.weightKg}kg (QA: {b.qaStatus})</option>)}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-muted-foreground mb-1">Assign Truck / Driver Device</label>
            <select value={newDsp.vehicleId} onChange={(e) => setNewDsp({ ...newDsp, vehicleId: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-border bg-background">
              {vehicles.map((v) => <option key={v.$id} value={v.$id}>{v.plateNumber} — {v.driverName} ({v.deviceId})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-muted-foreground mb-1">Weighbridge Net (kg)</label>
              <input type="number" value={newDsp.netWeightKg} onChange={(e) => setNewDsp({ ...newDsp, netWeightKg: Number(e.target.value) })} className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
            </div>
            <div>
              <label className="block font-semibold text-muted-foreground mb-1">Destination Yard</label>
              <input value={newDsp.destName} onChange={(e) => setNewDsp({ ...newDsp, destName: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
            </div>
          </div>
          <button type="submit" className="w-full h-10 rounded-xl gradient-primary font-semibold inline-flex items-center justify-center gap-2">
            <Truck className="w-4 h-4" /> Validate QA + Weight &amp; Issue Gate Pass
          </button>
        </form>
      </SlidePanel>
    </div>
  );
}
