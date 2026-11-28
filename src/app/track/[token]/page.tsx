'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useParams } from 'next/navigation';
import { Truck, ShieldCheck, Clock, MapPin } from 'lucide-react';
import { FoundaryLogo } from '@/components/ui/FoundaryLogo';
import type { Dispatch, FleetVehicle, GpsBreadcrumb } from '@/lib/types';

const FleetTelemetryMap = dynamic(() => import('@/components/map/FleetTelemetryMap'), { ssr: false });

export default function PublicTrackPage() {
  const params = useParams();
  const token = String(params?.token || '');
  const [data, setData] = useState<{ dispatch: Dispatch; vehicle: FleetVehicle | null; breadcrumbs: GpsBreadcrumb[] } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    fetch(`/api/track/${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setData(d);
      })
      .catch(() => setError('Unable to load shipment tracking.'));
  }, [token]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="h-14 border-b border-border bg-card px-6 flex items-center justify-between">
        <FoundaryLogo size={28} showWordmark />
        <span className="text-xs font-semibold text-emerald-600 inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Live Cargo Chain of Custody
        </span>
      </header>

      {error ? (
        <div className="flex-1 flex items-center justify-center p-8 text-sm text-red-500">{error}</div>
      ) : !data ? (
        <div className="flex-1 flex items-center justify-center p-8 text-xs text-muted-foreground">Loading live shipment telemetry...</div>
      ) : (
        <div className="flex-1 flex flex-col lg:flex-row">
          <div className="w-full lg:w-96 border-b lg:border-b-0 lg:border-r border-border bg-card p-6 space-y-4 text-xs">
            <div>
              <div className="font-mono text-xs font-bold text-primary">{data.dispatch.waybillNumber}</div>
              <h1 className="text-xl font-bold text-foreground mt-0.5">{data.dispatch.customerName}</h1>
              <p className="text-muted-foreground mt-1">Have your private 6-digit SMS/Telegram Release PIN ready for the driver on offload.</p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl border border-border bg-background">
                <div className="text-[10px] text-muted-foreground inline-flex items-center gap-1"><Clock className="w-3 h-3" /> Est. ETA</div>
                <div className="text-base font-bold text-foreground mt-0.5">{data.dispatch.etaMinutes} min</div>
              </div>
              <div className="p-3 rounded-xl border border-border bg-background">
                <div className="text-[10px] text-muted-foreground inline-flex items-center gap-1"><Truck className="w-3 h-3" /> Truck</div>
                <div className="text-sm font-bold text-foreground mt-0.5">{data.dispatch.plateNumber}</div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-1">
              <div className="font-bold text-emerald-600 inline-flex items-center gap-1">
                <ShieldCheck className="w-4 h-4" /> QA &amp; Weighbridge Verified
              </div>
              <div className="text-muted-foreground">
                Batch <strong>{data.dispatch.batchCode}</strong> · Net Weight <strong>{data.dispatch.netWeightKg.toLocaleString()} kg</strong>
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-border">
              <div className="inline-flex items-center gap-1.5 text-muted-foreground">
                <MapPin className="w-3.5 h-3.5 text-primary" /> <strong>Origin:</strong> {data.dispatch.originName}
              </div>
              <div className="inline-flex items-center gap-1.5 text-muted-foreground">
                <MapPin className="w-3.5 h-3.5 text-emerald-500" /> <strong>Destination:</strong> {data.dispatch.destName}
              </div>
            </div>
          </div>

          <div className="flex-1 min-h-[420px]">
            <FleetTelemetryMap
              vehicles={data.vehicle ? [data.vehicle] : []}
              dispatches={[data.dispatch]}
              breadcrumbs={data.breadcrumbs || []}
              focus={data.vehicle ? { lat: data.vehicle.lat, lng: data.vehicle.lng, zoom: 12, nonce: 1 } : null}
            />
          </div>
        </div>
      )}
    </div>
  );
}
