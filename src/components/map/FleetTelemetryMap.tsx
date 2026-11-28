'use client';

import React, { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { TileLayer, Polyline, Circle, CircleMarker, Marker, Popup, Tooltip, LayersControl, useMap } from 'react-leaflet';
import MapCanvas from '@/components/map/MapCanvas';
import { LiveCalloutCard } from '@/components/map/LiveCallout';
import { vehicleStatus, splitRouteByGap, formatAge } from '@/lib/vehicleStatus';
import type { Dispatch, FleetVehicle, GpsBreadcrumb } from '@/lib/types';

function liveArrowIcon(color: string, bearing: number, pulsing: boolean, dim: boolean): L.DivIcon {
  const ring = pulsing
    ? `<div class="vs-ring-pulse" style="position:absolute;inset:-4px;border:2.5px solid ${color};border-radius:50%;"></div>`
    : '';
  return L.divIcon({
    className: 'custom-leaflet-icon',
    html: `
      <div style="position:relative;width:28px;height:28px;opacity:${dim ? 0.55 : 1};">
        ${ring}
        <svg style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) rotate(${bearing || 0}deg);filter:drop-shadow(0 1px 3px rgba(0,0,0,0.5));transition:transform 0.3s linear;"
             width="22" height="22" viewBox="0 0 24 24" fill="${color}" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round">
          <path d="M12 2L22 20L12 17L2 20L12 2Z" />
        </svg>
      </div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

function FocusController({ focus }: { focus: { lat: number; lng: number; zoom?: number; nonce: number } | null }) {
  const map = useMap();
  useEffect(() => {
    if (!focus) return;
    map.flyTo([focus.lat, focus.lng], focus.zoom || 13, { animate: true, duration: 0.7 });
  }, [focus?.nonce, focus?.lat, focus?.lng, focus?.zoom, map]);
  return null;
}

export default function FleetTelemetryMap({
  vehicles,
  dispatches,
  breadcrumbs,
  focus,
  onSelectVehicle,
}: {
  vehicles: FleetVehicle[];
  dispatches: Dispatch[];
  breadcrumbs: GpsBreadcrumb[];
  focus: { lat: number; lng: number; zoom?: number; nonce: number } | null;
  onSelectVehicle?: (v: FleetVehicle) => void;
}) {
  const defaultCenter: [number, number] = useMemo(() => {
    if (vehicles.length > 0 && vehicles[0].lat && vehicles[0].lng) {
      return [vehicles[0].lat, vehicles[0].lng];
    }
    return [5.645, -0.095]; // Tema–Accra Motorway, Ghana
  }, [vehicles]);

  const crumbsByVehicle = useMemo(() => {
    const map = new Map<string, GpsBreadcrumb[]>();
    for (const c of breadcrumbs) {
      const list = map.get(c.vehicleId) || [];
      list.push(c);
      map.set(c.vehicleId, list);
    }
    for (const [k, list] of map.entries()) {
      list.sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime());
      map.set(k, list);
    }
    return map;
  }, [breadcrumbs]);

  return (
    <MapCanvas center={defaultCenter} zoom={11} className="w-full h-full">
      <LayersControl position="topright">
        <LayersControl.BaseLayer checked name="Street (OSM)">
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
        </LayersControl.BaseLayer>
        <LayersControl.BaseLayer name="Satellite (Esri)">
          <TileLayer
            attribution="Tiles &copy; Esri"
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          />
        </LayersControl.BaseLayer>
        <LayersControl.BaseLayer name="Dark Tactical">
          <TileLayer
            attribution="&copy; CARTO"
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />
        </LayersControl.BaseLayer>
      </LayersControl>

      <FocusController focus={focus} />

      {/* Approved Highway Geofence Corridors & Origin/Dest Zones */}
      {dispatches.map((d) => {
        let coords: [number, number][] = [];
        try {
          coords = JSON.parse(d.corridorCoordsJson || '[]');
        } catch {
          coords = [];
        }
        const isAlert = d.status === 'stop_alert';
        return (
          <React.Fragment key={d.$id}>
            {coords.length >= 2 && (
              <Polyline
                positions={coords}
                pathOptions={{
                  color: isAlert ? '#ef4444' : '#0f766e',
                  weight: 4,
                  dashArray: '8 6',
                  opacity: 0.75,
                }}
              />
            )}
            {d.originLat && d.originLng && (
              <Circle
                center={[d.originLat, d.originLng]}
                radius={600}
                pathOptions={{ color: '#ef233c', fillColor: '#ef233c', fillOpacity: 0.14, weight: 1.5 }}
              />
            )}
            {d.destLat && d.destLng && (
              <Circle
                center={[d.destLat, d.destLng]}
                radius={(d.geofenceRadiusKm || 2) * 350}
                pathOptions={{ color: '#10b981', fillColor: '#10b981', fillOpacity: 0.14, weight: 1.5 }}
              />
            )}
          </React.Fragment>
        );
      })}

      {/* Historical GPS Breadcrumb Segments (Pulse Gap-Splitting) */}
      {vehicles.map((v) => {
        const list = crumbsByVehicle.get(v.$id) || [];
        const segments = splitRouteByGap(list);
        return segments.map((seg, sIdx) =>
          seg.length >= 2 ? (
            <Polyline
              key={`${v.$id}-seg-${sIdx}`}
              positions={seg.map((p) => [p.lat, p.lng])}
              pathOptions={{ color: v.color || '#EF233C', weight: 3.5, opacity: 0.85 }}
            />
          ) : null
        );
      })}

      {/* Offline-buffered breadcrumb markers */}
      {breadcrumbs
        .filter((b) => b.isOfflineBuffered)
        .map((b) => (
          <CircleMarker
            key={b.$id}
            center={[b.lat, b.lng]}
            radius={4}
            pathOptions={{ color: '#f59e0b', fillColor: '#f59e0b', fillOpacity: 0.9 }}
          >
            <Popup>
              <div className="text-xs space-y-0.5">
                <div className="font-bold text-amber-600">Offline-Buffered GPS Fix</div>
                <div>Speed: {b.speedKmh} km/h</div>
                <div>Synced from Driver App local flash cache</div>
              </div>
            </Popup>
          </CircleMarker>
        ))}

      {/* Live Pulse Directional Vehicle Markers + Floating Callout Cards */}
      {vehicles.map((v) => {
        if (!v.lat || !v.lng) return null;
        const st = vehicleStatus({
          engineOn: v.engineOn,
          speed: v.speedKmh,
          timestamp: v.lastSeenAt,
        });
        const activeDispatch = dispatches.find((d) => d.vehicleId === v.$id && d.status !== 'delivered');
        const icon = liveArrowIcon(
          v.color || '#EF233C',
          v.bearing || 0,
          st.status === 'running' || st.status === 'idling',
          st.status === 'offline'
        );

        return (
          <Marker
            key={v.$id}
            position={[v.lat, v.lng]}
            icon={icon}
            eventHandlers={{
              click: () => onSelectVehicle?.(v),
            }}
          >
            <Tooltip permanent direction="top" offset={[0, -16]} opacity={1} className="device-callout">
              <LiveCalloutCard
                color={v.color || '#EF233C'}
                title={`${v.plateNumber} · ${v.driverName || 'Driver'}`}
                subPrefix={activeDispatch?.waybillNumber || v.deviceId}
                subStatus={`${st.label}${st.status === 'running' ? ` · ${Math.round(v.speedKmh)} km/h` : ''}`}
                subStatusColor={st.color}
                iconType={st.status}
              />
            </Tooltip>
            <Popup minWidth={230}>
              <div className="text-xs space-y-1.5 text-slate-800">
                <div className="font-bold text-sm">{v.vehicleName} ({v.plateNumber})</div>
                <div className="text-slate-500">
                  Device: <span className="font-mono">{v.deviceId}</span> · {v.carrierType}
                </div>
                <div className="grid grid-cols-2 gap-1 pt-1 border-t border-slate-200">
                  <div>Status: <strong style={{ color: st.color }}>{st.label}</strong></div>
                  <div>Speed: <strong>{Math.round(v.speedKmh)} km/h</strong></div>
                  <div>Battery: <strong>{Math.round((v.batteryLevel || 0.85) * 100)}%</strong></div>
                  <div>Signal: <strong>{v.networkType || '4G'}</strong></div>
                  <div className="col-span-2 text-slate-500">Last ping: {formatAge(st.ageSeconds)}</div>
                </div>
                {activeDispatch && (
                  <div className="pt-1 border-t border-slate-200 text-[11px]">
                    <div><strong>Waybill:</strong> {activeDispatch.waybillNumber}</div>
                    <div><strong>Cargo:</strong> {activeDispatch.batchCode} ({activeDispatch.netWeightKg} kg)</div>
                    <div><strong>Buyer:</strong> {activeDispatch.customerName}</div>
                  </div>
                )}
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapCanvas>
  );
}
