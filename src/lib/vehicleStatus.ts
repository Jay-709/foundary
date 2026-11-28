/**
 * Ported directly from Pulse's Devices & Vehicles live tracking engine.
 * Single source of truth for vehicle operational state:
 *   Running  - speed >= 3 km/h             -> bright green, gliding directional chevron
 *   Idling   - engine ON & speed < 3 km/h  -> amber, pulsing ring
 *   Parked   - engine OFF & speed < 3 km/h -> royal blue, "P" badge
 *   Offline  - last fix older than 5 min   -> crimson/grey, dimmed
 */

export type VehicleStatus = 'running' | 'idling' | 'parked' | 'offline';

export interface StatusInput {
  engineOn?: boolean | null;
  speed?: number | null;
  timestamp?: string | number | Date | null;
}

export interface StatusResult {
  status: VehicleStatus;
  label: string;
  tone: 'green' | 'amber' | 'blue' | 'red';
  color: string;
  lastSeenMs: number | null;
  ageSeconds: number | null;
}

export const MOVING_MIN_KMH = 3;
export const OFFLINE_AFTER_MS = 5 * 60 * 1000;

const TONE_COLOR = {
  green: '#22c55e',
  amber: '#f59e0b',
  blue: '#2563eb',
  red: '#dc2626',
};

function toMs(value: string | number | Date | null | undefined): number | null {
  if (value == null) return null;
  const d = value instanceof Date ? value : new Date(value);
  const ms = d.getTime();
  return Number.isNaN(ms) ? null : ms;
}

export function vehicleStatus(input: StatusInput, now: number = Date.now()): StatusResult {
  const lastSeenMs = toMs(input.timestamp);
  const ageSeconds = lastSeenMs == null ? null : Math.max(0, Math.round((now - lastSeenMs) / 1000));
  const base = { lastSeenMs, ageSeconds };

  if (lastSeenMs == null || now - lastSeenMs > OFFLINE_AFTER_MS) {
    return { ...base, status: 'offline', label: 'Offline', tone: 'red', color: TONE_COLOR.red };
  }
  const moving = typeof input.speed === 'number' && input.speed >= MOVING_MIN_KMH;
  if (moving) {
    return { ...base, status: 'running', label: 'Running', tone: 'green', color: TONE_COLOR.green };
  }
  if (input.engineOn === true) {
    return { ...base, status: 'idling', label: 'Idling', tone: 'amber', color: TONE_COLOR.amber };
  }
  return { ...base, status: 'parked', label: 'Parked', tone: 'blue', color: TONE_COLOR.blue };
}

export function formatAge(ageSeconds: number | null): string {
  if (ageSeconds == null) return 'no signal';
  if (ageSeconds < 5) return 'just now';
  if (ageSeconds < 60) return `${ageSeconds}s ago`;
  const mins = Math.floor(ageSeconds / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

/** Haversine distance in kilometers between two GPS points */
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Split GPS breadcrumb track across offline/parking gaps (>30 min or >3km jump) — Pulse TelemetryMap pattern */
export function splitRouteByGap<T extends { recordedAt?: string; lat: number; lng: number }>(route: T[]): T[][] {
  if (!route.length) return [];
  const segments: T[][] = [];
  let cur: T[] = [route[0]];
  for (let i = 1; i < route.length; i++) {
    const prev = route[i - 1];
    const curr = route[i];
    const dt = prev.recordedAt && curr.recordedAt
      ? Math.abs(new Date(curr.recordedAt).getTime() - new Date(prev.recordedAt).getTime())
      : 0;
    const km = haversineKm(prev.lat, prev.lng, curr.lat, curr.lng);
    if (dt > 30 * 60 * 1000 || (km > 3 && dt >= 60_000)) {
      segments.push(cur);
      cur = [curr];
    } else {
      cur.push(curr);
    }
  }
  segments.push(cur);
  return segments;
}

export function computeBearing(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const p1 = (lat1 * Math.PI) / 180;
  const p2 = (lat2 * Math.PI) / 180;
  const dl = ((lng2 - lng1) * Math.PI) / 180;
  const y = Math.sin(dl) * Math.cos(p2);
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  return Math.round(((Math.atan2(y, x) * 180) / Math.PI + 360) % 360);
}
