'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Navigation, Wifi, WifiOff, Camera, ShieldCheck, UploadCloud, ArrowLeft } from 'lucide-react';
import { FoundaryLogo } from '@/components/ui/FoundaryLogo';
import { useSession } from '@/components/SessionProvider';
import { useNotifications } from '@/components/notifications/NotificationsProvider';
import { apiGet, apiPatch, apiPost } from '@/lib/apiClient';
import { authHeaders } from '@/lib/appwrite';
import type { Dispatch, FleetVehicle } from '@/lib/types';

interface OfflineFix {
  lat: number;
  lng: number;
  speedKmh: number;
  recordedAt: string;
  isOfflineBuffered: boolean;
}

const OFFLINE_KEY = 'foundary_driver_offline_gps';

/**
 * Pillar 10: Lightweight Mobile Driver Cell App (Traccar-client / Pulse Devices pattern)
 * - Live smartphone GPS transmitter + Offline Store-and-Forward local flash queue for highway dead zones
 * - Gate-in Seal & Offload POD photo upload to Appwrite dispatch_media bucket
 * - 6-Digit Buyer Release PIN verification -> instant ERP Tax Invoice generation
 */
export default function DriverAppPage() {
  const { workspace, user } = useSession();
  const { pushToast } = useNotifications();
  const [vehicles, setVehicles] = useState<FleetVehicle[]>([]);
  const [dispatches, setDispatches] = useState<Dispatch[]>([]);
  const [selectedDispatchId, setSelectedDispatchId] = useState('');
  const [offlineMode, setOfflineMode] = useState(false);
  const [queue, setQueue] = useState<OfflineFix[]>([]);
  const [pin, setPin] = useState('');
  const [podFileId, setPodFileId] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(OFFLINE_KEY) || '[]');
      if (Array.isArray(saved)) setQueue(saved);
    } catch {
      // ignore
    }
  }, []);

  const load = useCallback(async () => {
    if (!workspace?.$id) return;
    try {
      const res = await apiGet<{ vehicles: FleetVehicle[]; dispatches: Dispatch[] }>(
        `/api/fleet?workspaceId=${encodeURIComponent(workspace.$id)}`
      );
      setVehicles(res.vehicles || []);
      const active = (res.dispatches || []).filter((d) => d.status !== 'delivered');
      setDispatches(active);
      if (active[0] && !selectedDispatchId) setSelectedDispatchId(active[0].$id);
    } catch {
      // ignore when unauthenticated
    }
  }, [workspace?.$id, selectedDispatchId]);

  useEffect(() => {
    load();
  }, [load]);

  const activeDispatch = dispatches.find((d) => d.$id === selectedDispatchId) || dispatches[0];
  const activeVehicle = vehicles.find((v) => v.$id === activeDispatch?.vehicleId) || vehicles[0];

  const captureGpsFix = async () => {
    const pushFix = async (lat: number, lng: number, speedKmh: number) => {
      const fix: OfflineFix = {
        lat,
        lng,
        speedKmh,
        recordedAt: new Date().toISOString(),
        isOfflineBuffered: offlineMode,
      };
      if (offlineMode || !workspace?.$id || !activeVehicle) {
        const next = [...queue, fix];
        setQueue(next);
        localStorage.setItem(OFFLINE_KEY, JSON.stringify(next));
        pushToast({ title: 'GPS Buffered Offline', message: `${next.length} fixes cached on device flash.`, tone: 'warning' });
        return;
      }
      await apiPost('/api/fleet/telemetry', {
        workspaceId: workspace.$id,
        vehicleId: activeVehicle.$id,
        dispatchId: activeDispatch?.$id || '',
        ...fix,
      });
      pushToast({ title: 'Live GPS Ping Transmitted', message: `${lat.toFixed(4)}, ${lng.toFixed(4)} (${speedKmh} km/h)`, tone: 'success' });
      load();
    };

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => void pushFix(pos.coords.latitude, pos.coords.longitude, Math.round((pos.coords.speed || 15) * 3.6)),
        () => void pushFix((activeVehicle?.lat || 5.64) - 0.003, (activeVehicle?.lng || -0.09) - 0.005, 58),
        { timeout: 3000 }
      );
    } else {
      await pushFix((activeVehicle?.lat || 5.64) - 0.003, (activeVehicle?.lng || -0.09) - 0.005, 58);
    }
  };

  const syncOfflineQueue = async () => {
    if (!workspace?.$id || !activeVehicle || queue.length === 0) return;
    await apiPost('/api/fleet/telemetry', {
      workspaceId: workspace.$id,
      points: queue.map((q) => ({ ...q, vehicleId: activeVehicle.$id, dispatchId: activeDispatch?.$id || '' })),
    });
    setQueue([]);
    localStorage.removeItem(OFFLINE_KEY);
    pushToast({ title: `Synced ${queue.length} Offline GPS Fixes`, message: 'Route breadcrumbs restored on Fleet Map.', tone: 'success' });
    load();
  };

  const uploadPodPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('bucket', 'dispatch_media');
      const res = await fetch('/api/storage/upload', { method: 'POST', headers: await authHeaders(), body: fd });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Upload failed');
      setPodFileId(d.fileId);
      pushToast({ title: 'Geotagged POD Photo Uploaded', message: d.fileName, tone: 'success' });
    } catch (err) {
      pushToast({ title: 'Upload failed', message: err instanceof Error ? err.message : '', tone: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const submitPod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace?.$id || !activeDispatch) return;
    try {
      const res = await apiPatch<{ invoice: { invoiceNumber: string } }>('/api/fleet', {
        workspaceId: workspace.$id,
        kind: 'confirm_pod',
        id: activeDispatch.$id,
        releasePin: pin,
        podPhotoId: podFileId,
      });
      pushToast({ title: 'Cargo Released & POD Confirmed!', message: `Auto-issued ERP Invoice ${res.invoice.invoiceNumber}`, tone: 'success' });
      setPin('');
      setPodFileId('');
      load();
    } catch (err) {
      pushToast({ title: 'PIN Rejected', message: err instanceof Error ? err.message : '', tone: 'error' });
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center p-4">
      <div className="w-full max-w-md space-y-4 pb-10">
        <header className="flex items-center justify-between py-2">
          <div className="flex items-center gap-2">
            <FoundaryLogo size={28} showWordmark />
            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-primary/15 text-primary">Driver App</span>
          </div>
          <Link href="/dashboard/fleet" className="text-xs font-semibold text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Dispatch Desk
          </Link>
        </header>

        {!user ? (
          <div className="rounded-2xl border border-border bg-card p-6 text-center space-y-3">
            <p className="text-sm font-semibold">Sign in to connect your Driver Cell App to your foundry fleet.</p>
            <Link href="/auth/login" className="inline-block px-5 py-2.5 rounded-xl gradient-primary text-xs font-semibold">
              Driver Sign In →
            </Link>
          </div>
        ) : (
          <>
            {/* Network & Store-and-Forward Controls */}
            <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground inline-flex items-center gap-1.5">
                  {offlineMode ? <WifiOff className="w-4 h-4 text-amber-500" /> : <Wifi className="w-4 h-4 text-emerald-500" />}
                  {offlineMode ? 'Highway Dead-Zone (Offline Cache)' : 'Cellular 4G Connected'}
                </span>
                <button
                  onClick={() => setOfflineMode((v) => !v)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                    offlineMode ? 'border-amber-500 bg-amber-500/15 text-amber-600' : 'border-border text-muted-foreground'
                  }`}
                >
                  {offlineMode ? 'Go Online' : 'Simulate Dead-Zone'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={captureGpsFix} className="h-10 rounded-xl gradient-primary text-xs font-semibold inline-flex items-center justify-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5" /> Send GPS Fix
                </button>
                <button
                  onClick={syncOfflineQueue}
                  disabled={offlineMode || queue.length === 0}
                  className="h-10 rounded-xl border border-border bg-background text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <UploadCloud className="w-3.5 h-3.5 text-telemetry" /> Sync Buffer ({queue.length})
                </button>
              </div>
            </div>

            {/* Active Waybill & POD Release */}
            {activeDispatch ? (
              <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-mono text-xs font-bold text-primary">{activeDispatch.waybillNumber}</div>
                    <h2 className="text-base font-bold text-foreground">{activeDispatch.customerName}</h2>
                    <div className="text-xs text-muted-foreground">{activeDispatch.originName} → {activeDispatch.destName}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-600 text-[10px] font-bold uppercase">
                    {activeDispatch.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-background border border-border">
                    <div className="text-[10px] text-muted-foreground">Cargo Batch</div>
                    <div className="font-bold font-mono">{activeDispatch.batchCode}</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-background border border-border">
                    <div className="text-[10px] text-muted-foreground">Verified Net Weight</div>
                    <div className="font-bold font-mono">{activeDispatch.netWeightKg.toLocaleString()} kg</div>
                  </div>
                </div>

                <form onSubmit={submitPod} className="space-y-3 pt-2 border-t border-border">
                  <label className="flex items-center justify-center gap-2 p-3.5 rounded-xl border border-dashed border-border cursor-pointer hover:border-primary/40 text-xs font-semibold">
                    <Camera className="w-4 h-4 text-primary" />
                    <span>{uploading ? 'Uploading POD Photo...' : podFileId ? 'POD Photo Attached ✓' : 'Capture Geotagged Offload POD Photo'}</span>
                    <input type="file" accept="image/*" capture="environment" onChange={uploadPodPhoto} className="hidden" />
                  </label>

                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                      Enter Buyer&apos;s 6-Digit Release PIN
                    </label>
                    <input
                      required
                      maxLength={6}
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      placeholder="6-digit buyer PIN"
                      className="w-full h-11 px-4 rounded-xl border border-border bg-background font-mono text-lg tracking-[0.35em] text-center font-bold"
                    />
                  </div>
                  <button type="submit" className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2">
                    <ShieldCheck className="w-4 h-4" /> Complete Delivery POD &amp; Trigger Invoice
                  </button>
                </form>
              </div>
            ) : (
              <div className="rounded-2xl border border-border bg-card p-6 text-center text-xs text-muted-foreground">
                No active in-transit dispatches assigned right now.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
