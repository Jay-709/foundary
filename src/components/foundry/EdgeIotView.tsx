'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Cpu, Flame, Activity, Radio, Wifi, AlertTriangle, Copy, Check, Plus } from 'lucide-react';
import { useSession } from '@/components/SessionProvider';
import { useNotifications } from '@/components/notifications/NotificationsProvider';
import { apiGet, apiPost } from '@/lib/apiClient';
import { timeAgo } from '@/lib/avatarColor';
import type { EdgeGateway, FoundrySettings, SensorTelemetry } from '@/lib/types';

export function EdgeIotView() {
  const { workspace } = useSession();
  const { pushToast } = useNotifications();
  const [gateways, setGateways] = useState<EdgeGateway[]>([]);
  const [telemetry, setTelemetry] = useState<SensorTelemetry[]>([]);
  const [settings, setSettings] = useState<FoundrySettings | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [copied, setCopied] = useState('');
  const [configTab, setConfigTab] = useState<'thingsboard' | 'nodered' | 'pymodbus'>('thingsboard');

  const load = useCallback(async () => {
    if (!workspace?.$id) return;
    const res = await apiGet<{ gateways: EdgeGateway[]; telemetry: SensorTelemetry[]; settings: FoundrySettings | null }>(
      `/api/edge?workspaceId=${encodeURIComponent(workspace.$id)}`
    );
    setGateways(res.gateways || []);
    setTelemetry(res.telemetry || []);
    setSettings(res.settings);
  }, [workspace?.$id]);

  useEffect(() => {
    load();
  }, [load]);

  const simulateReading = async (overheat: boolean) => {
    if (!workspace?.$id) return;
    setSimulating(true);
    try {
      const gw = gateways[0];
      const res = await apiPost<{ ingested: number; triggeredAlerts: unknown[] }>('/api/edge/ingest', {
        workspaceId: workspace.$id,
        gatewayId: gw?.$id || 'EDGE-TEMA-F1',
        furnaceId: gw?.furnaceId || '',
        furnaceName: gw?.name || 'Reverberatory Furnace #1',
        tempC: overheat ? 796 : 736,
        powerKw: overheat ? 512 : 418,
        batchKwh: overheat ? 2140 : 1720,
        vibrationMms: overheat ? 8.1 : 2.3,
        scaleWeightKg: 4250,
        barCount: 34,
        tariffBand: overheat ? 'Peak' : 'Standard',
      });
      pushToast({
        title: overheat ? 'Overheat 796°C Ingested!' : 'Normal Edge Telemetry Synced',
        message: overheat
          ? `Auto-opened Critical CMMS WO & dispatched Pulse SMS/Telegram (${res.triggeredAlerts?.length || 1} alert).`
          : 'CT clamp kW, thermocouple °C & scale weight persisted.',
        tone: overheat ? 'error' : 'success',
      });
      load();
    } finally {
      setSimulating(false);
    }
  };

  const addGateway = async () => {
    if (!workspace?.$id) return;
    await apiPost('/api/edge', {
      workspaceId: workspace.$id,
      name: `DIN-Rail Starter Retrofit Kit #${gateways.length + 1}`,
      protocol: 'Modbus RTU + RS-232 + 4-20mA',
      connectionType: '4G SIM + Ethernet',
    });
    pushToast({ title: 'Edge Gateway Provisioned', tone: 'success' });
    load();
  };

  const snippets = {
    thingsboard: JSON.stringify(
      {
        thingsboard: {
          host: 'broker.foundary.hypertron.ai',
          port: 8883,
          security: { type: 'accessToken', accessToken: settings?.edgeApiKey || 'YOUR_EDGE_API_KEY' },
          storage: { type: 'sqlite', data_folder_path: '/var/lib/foundary-edge/buffer', max_records_count: 500000 },
        },
        connectors: [
          { name: 'Furnace_Modbus_CT_Thermocouple', type: 'modbus', configuration: 'modbus_furnace.json' },
          { name: 'Weighbridge_RS232_Scale', type: 'serial', configuration: 'rs232_scale.json' },
        ],
      },
      null,
      2
    ),
    nodered: JSON.stringify(
      [
        { id: 'rs232-scale', type: 'serial in', serialport: '/dev/ttyUSB0', baudrate: 9600, name: 'Floor Scale RS-232' },
        { id: 'noise-filter', type: 'function', name: 'Median Scale Bounce Filter', func: 'const vals = flow.get("w")||[]; vals.push(msg.payload); if(vals.length>5)vals.shift(); flow.set("w",vals); msg.payload=vals.sort()[2]; return msg;' },
        { id: 'foundary-https', type: 'http request', method: 'POST', url: `https://foundary-dev.hypertron.ai/api/edge/ingest`, headers: { 'x-edge-key': settings?.edgeApiKey || 'YOUR_EDGE_API_KEY' } },
      ],
      null,
      2
    ),
    pymodbus: `# DIN-Rail Legacy Furnace Retrofit Poller (PyModbus + pySerial + Offline SQLite Buffer)
import time, json, requests, serial
from pymodbus.client import ModbusSerialClient

ENDPOINT = "https://foundary-dev.hypertron.ai/api/edge/ingest"
HEADERS = {"x-edge-key": "${settings?.edgeApiKey || 'YOUR_EDGE_API_KEY'}"}
modbus = ModbusSerialClient(port="/dev/ttyS1", baudrate=9600)
scale = serial.Serial("/dev/ttyUSB0", 9600, timeout=1)

while True:
    rr = modbus.read_holding_registers(address=0, count=4, slave=1)
    temp_c = rr.registers[0] / 10.0          # Sialon Type-K thermocouple
    power_kw = rr.registers[1] / 10.0        # Split-core CT clamp meter
    vibration = rr.registers[2] / 100.0      # Magnetic MEMS blower sensor
    raw_scale = scale.readline().decode(errors="ignore").strip()
    payload = {"workspaceId": "${workspace?.$id || ''}", "tempC": temp_c, "powerKw": power_kw, "vibrationMms": vibration}
    try:
        requests.post(ENDPOINT, json=payload, headers=HEADERS, timeout=5)
    except Exception:
        open("/var/lib/foundary-edge/offline.jsonl", "a").write(json.dumps(payload) + "\\n")
    time.sleep(5)`,
  };

  const copySnippet = () => {
    navigator.clipboard.writeText(snippets[configTab]);
    setCopied(configTab);
    setTimeout(() => setCopied(''), 2000);
  };

  return (
    <div className="space-y-5">
      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-muted-foreground">
          Non-invasive DIN-rail retrofit gateways turning analog legacy furnaces &amp; scales into encrypted MQTT/HTTPS telemetry.
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => simulateReading(false)}
            disabled={simulating}
            className="px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Radio className="w-3.5 h-3.5 text-emerald-500" /> Push Normal Sensor Batch
          </button>
          <button
            onClick={() => simulateReading(true)}
            disabled={simulating}
            className="px-3.5 py-2 rounded-xl bg-red-600 text-white hover:bg-red-700 text-xs font-semibold inline-flex items-center gap-1.5 shadow"
          >
            <AlertTriangle className="w-3.5 h-3.5" /> Simulate 796°C Overheat + Auto WO &amp; SMS
          </button>
          <button
            onClick={addGateway}
            className="px-3.5 py-2 rounded-xl gradient-primary text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Add Edge Box
          </button>
        </div>
      </div>

      {/* Edge Gateways Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {gateways.map((g) => {
          let sensors: string[] = [];
          try {
            sensors = JSON.parse(g.sensorsJson || '[]');
          } catch {
            sensors = [];
          }
          const latest = telemetry.find((t) => t.gatewayId === g.$id);
          return (
            <div key={g.$id} className="rounded-2xl border border-border bg-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono text-[11px] font-bold text-primary">{g.gatewayCode}</div>
                  <h3 className="text-sm font-bold text-foreground mt-0.5">{g.name}</h3>
                  <div className="text-[11px] text-muted-foreground">{g.location} · {g.protocol}</div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    g.status === 'online'
                      ? 'bg-emerald-500/15 text-emerald-600'
                      : g.status === 'buffering'
                        ? 'bg-amber-500/15 text-amber-600'
                        : 'bg-red-500/15 text-red-500'
                  }`}
                >
                  {g.status}
                </span>
              </div>

              {latest && (
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="p-2 rounded-xl bg-background border border-border text-center">
                    <div className="text-[10px] text-muted-foreground">Bath °C</div>
                    <div className={`text-sm font-bold font-mono ${latest.tempC >= 780 ? 'text-red-500' : 'text-foreground'}`}>
                      {latest.tempC}°C
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-background border border-border text-center">
                    <div className="text-[10px] text-muted-foreground">CT Power</div>
                    <div className="text-sm font-bold font-mono text-telemetry">{latest.powerKw} kW</div>
                  </div>
                  <div className="p-2 rounded-xl bg-background border border-border text-center">
                    <div className="text-[10px] text-muted-foreground">Vibration</div>
                    <div className="text-sm font-bold font-mono text-foreground">{latest.vibrationMms} mm/s</div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {sensors.map((s) => (
                  <span key={s} className="px-2 py-0.5 rounded bg-muted text-[10px] text-muted-foreground font-medium">
                    {s}
                  </span>
                ))}
              </div>

              <div className="pt-2 border-t border-border/60 flex items-center justify-between text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1"><Wifi className="w-3 h-3" /> {g.connectionType}</span>
                <span>Flash Buffer: <strong className="text-foreground">{g.offlineBufferCount}</strong> · {timeAgo(g.lastSyncAt)}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Sensor Stream Table */}
      <div className="rounded-2xl border border-border bg-card overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
          <h3 className="text-sm font-bold text-foreground inline-flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" /> Live Edge Telemetry Feed (CT Clamps · Thermocouples · Vibration · Scale)
          </h3>
          <span className="text-xs text-muted-foreground font-mono">POST /api/edge/ingest</span>
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/30 text-[10px] uppercase text-muted-foreground">
              <th className="text-left px-4 py-2.5">Timestamp</th>
              <th className="text-left px-4 py-2.5">Furnace State</th>
              <th className="text-right px-4 py-2.5">Bath Temp</th>
              <th className="text-right px-4 py-2.5">CT Power</th>
              <th className="text-right px-4 py-2.5">Batch kWh</th>
              <th className="text-right px-4 py-2.5">MEMS Vibration</th>
              <th className="text-right px-4 py-2.5">Scale Weight</th>
              <th className="text-left px-4 py-2.5">Tariff Band</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {telemetry.slice(0, 12).map((t) => (
              <tr key={t.$id}>
                <td className="px-4 py-2.5 font-mono text-muted-foreground">{timeAgo(t.recordedAt)}</td>
                <td className="px-4 py-2.5">
                  <span
                    className={`px-2 py-0.5 rounded font-bold text-[10px] uppercase ${
                      t.furnaceState === 'Overheat'
                        ? 'bg-red-500/20 text-red-500'
                        : t.furnaceState === 'Melting'
                          ? 'bg-primary/15 text-primary'
                          : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {t.furnaceState}
                  </span>
                </td>
                <td className={`px-4 py-2.5 text-right font-mono font-bold ${t.tempC >= 780 ? 'text-red-500' : 'text-foreground'}`}>
                  <Flame className="w-3 h-3 inline mr-1" />{t.tempC}°C
                </td>
                <td className="px-4 py-2.5 text-right font-mono">{t.powerKw} kW</td>
                <td className="px-4 py-2.5 text-right font-mono">{t.batchKwh} kWh</td>
                <td className={`px-4 py-2.5 text-right font-mono ${t.vibrationMms >= 6.5 ? 'text-amber-600 font-bold' : ''}`}>
                  {t.vibrationMms} mm/s
                </td>
                <td className="px-4 py-2.5 text-right font-mono">{t.scaleWeightKg.toLocaleString()} kg</td>
                <td className="px-4 py-2.5">{t.tariffBand}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Exportable Open-Source DIN-Rail Retrofit Kit Configs */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-foreground inline-flex items-center gap-2">
              <Cpu className="w-4 h-4 text-primary" /> Open-Source DIN-Rail Edge Box Starter Kit Configs
            </h3>
            <p className="text-xs text-muted-foreground">Ready-to-flash configurations for ThingsBoard Gateway, Node-RED, PyModbus &amp; pySerial</p>
          </div>
          <div className="flex items-center gap-1.5">
            {(['thingsboard', 'nodered', 'pymodbus'] as const).map((k) => (
              <button
                key={k}
                onClick={() => setConfigTab(k)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                  configTab === k ? 'gradient-primary' : 'bg-muted text-muted-foreground'
                }`}
              >
                {k === 'thingsboard' ? 'ThingsBoard Gateway' : k === 'nodered' ? 'Node-RED Flow' : 'PyModbus + pySerial'}
              </button>
            ))}
            <button onClick={copySnippet} className="px-2.5 py-1 rounded-lg border border-border text-xs font-semibold inline-flex items-center gap-1">
              {copied === configTab ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              Copy
            </button>
          </div>
        </div>
        <pre className="p-4 rounded-xl bg-slate-950 text-slate-100 text-[11px] font-mono overflow-x-auto max-h-64">
          {snippets[configTab]}
        </pre>
      </div>
    </div>
  );
}
