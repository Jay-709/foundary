'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { FlaskConical, CheckCircle2, XCircle, Printer, ExternalLink, Plus } from 'lucide-react';
import { useSession } from '@/components/SessionProvider';
import { useNotifications } from '@/components/notifications/NotificationsProvider';
import { apiGet, apiPost } from '@/lib/apiClient';
import { SlidePanel } from '@/components/ui/SlidePanel';
import { QrCodeSvg } from '@/components/ui/QrCodeSvg';
import type { FinishedInventory, FurnaceHeat, LabMtrRecord } from '@/lib/types';

export function LabMtrView() {
  const { workspace } = useSession();
  const { pushToast } = useNotifications();
  const [mtrs, setMtrs] = useState<LabMtrRecord[]>([]);
  const [heats, setHeats] = useState<FurnaceHeat[]>([]);
  const [batches, setBatches] = useState<FinishedInventory[]>([]);
  const [selected, setSelected] = useState<LabMtrRecord | null>(null);
  const [openCreate, setOpenCreate] = useState(false);

  const [assay, setAssay] = useState({
    heatId: '',
    batchId: '',
    alloyCode: 'AL-6063',
    tensileMpa: 216,
    hardnessHb: 74,
    Si: 0.45,
    Fe: 0.22,
    Cu: 0.04,
    Mg: 0.61,
    Zn: 0.03,
  });

  const load = useCallback(async () => {
    if (!workspace?.$id) return;
    const res = await apiGet<{ mtrs: LabMtrRecord[]; heats: FurnaceHeat[]; batches: FinishedInventory[] }>(
      `/api/lab?workspaceId=${encodeURIComponent(workspace.$id)}`
    );
    setMtrs(res.mtrs || []);
    setHeats(res.heats || []);
    setBatches(res.batches || []);
  }, [workspace?.$id]);

  useEffect(() => {
    load();
  }, [load]);

  const submitAssay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace?.$id) return;
    const heat = heats.find((h) => h.$id === assay.heatId) || heats[0];
    const batch = batches.find((b) => b.$id === assay.batchId) || batches[0];
    const chemistry = [
      { el: 'Si', actual: assay.Si, min: 0.2, max: 0.6 },
      { el: 'Fe', actual: assay.Fe, min: 0.0, max: 0.35 },
      { el: 'Cu', actual: assay.Cu, min: 0.0, max: 0.1 },
      { el: 'Mg', actual: assay.Mg, min: 0.45, max: 0.9 },
      { el: 'Zn', actual: assay.Zn, min: 0.0, max: 0.1 },
    ];
    const res = await apiPost<{ mtr: LabMtrRecord }>('/api/lab', {
      workspaceId: workspace.$id,
      heatId: heat?.$id || '',
      heatCode: heat?.heatCode || 'HT-NEW',
      batchId: batch?.$id || '',
      batchCode: batch?.batchCode || 'BN-NEW',
      alloyCode: assay.alloyCode,
      tensileMpa: assay.tensileMpa,
      hardnessHb: assay.hardnessHb,
      chemistry,
    });
    pushToast({
      title: `MTR ${res.mtr.mtrNumber}: ${res.mtr.qaDecision.toUpperCase()}`,
      message: res.mtr.qaDecision === 'passed' ? 'Dispatch gate pass eligible & QR certificate live.' : 'Out-of-spec! Batch quarantined & SMS/Telegram QA Hold fired.',
      tone: res.mtr.qaDecision === 'passed' ? 'success' : 'error',
    });
    setOpenCreate(false);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="text-xs text-muted-foreground">
          Optical Emission Spectrometer (OES) chemistry tolerances, QA dispatch gating &amp; publicly verifiable QR Mill Test Reports.
        </div>
        <button onClick={() => setOpenCreate(true)} className="px-4 py-2 rounded-xl gradient-primary text-xs font-semibold inline-flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5" /> Log OES Spectrometer Assay
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {mtrs.map((m) => {
          let chem: Array<{ el: string; actual: number; min: number; max: number; pass: boolean }> = [];
          try {
            chem = JSON.parse(m.chemistryJson || '[]');
          } catch {
            chem = [];
          }
          const verifyUrl = `${typeof window !== 'undefined' ? window.location.origin : 'https://foundary-dev.hypertron.ai'}/verify/${m.verificationCode}`;
          return (
            <div key={m.$id} className="rounded-2xl border border-border bg-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono text-xs font-bold text-primary">{m.mtrNumber}</div>
                  <div className="text-sm font-bold text-foreground">{m.alloyCode} · {m.heatCode}</div>
                  <div className="text-[11px] text-muted-foreground">{m.spectrometerModel}</div>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase inline-flex items-center gap-1 ${m.qaDecision === 'passed' ? 'bg-emerald-500/15 text-emerald-600' : 'bg-red-500/15 text-red-500'}`}>
                  {m.qaDecision === 'passed' ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                  {m.qaDecision}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-[11px] font-mono">
                {chem.slice(0, 6).map((c) => (
                  <div key={c.el} className={`p-1.5 rounded-lg border text-center ${c.pass ? 'border-border bg-background' : 'border-red-500/40 bg-red-500/10 text-red-500'}`}>
                    <div className="text-[10px] text-muted-foreground">{c.el}</div>
                    <div className="font-bold">{c.actual}%</div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-border/60 text-xs">
                <a href={verifyUrl} target="_blank" rel="noreferrer" className="text-telemetry font-semibold hover:underline inline-flex items-center gap-1">
                  Verify QR <ExternalLink className="w-3 h-3" />
                </a>
                <button onClick={() => setSelected(m)} className="px-2.5 py-1 rounded-lg border border-border hover:bg-secondary font-semibold inline-flex items-center gap-1">
                  <Printer className="w-3 h-3" /> Open MTR Certificate
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Printable Mill Test Report (MTR) SlidePanel */}
      <SlidePanel open={Boolean(selected)} onClose={() => setSelected(null)} title={`Mill Test Report — ${selected?.mtrNumber || ''}`} widthClass="max-w-2xl">
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-border">
              <div>
                <div className="text-lg font-bold text-foreground">EN 10204 3.1 Mill Test Certificate</div>
                <div className="text-muted-foreground">{workspace?.name} · {workspace?.city}, {workspace?.country}</div>
                <div className="font-mono text-primary font-bold mt-1">
                  {selected.mtrNumber} · Verify Code: {selected.verificationCode}
                </div>
              </div>
              <QrCodeSvg value={`https://foundary-dev.hypertron.ai/verify/${selected.verificationCode}`} size={92} />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-background border border-border"><strong>Heat:</strong> {selected.heatCode}</div>
              <div className="p-3 rounded-xl bg-background border border-border"><strong>Batch:</strong> {selected.batchCode}</div>
              <div className="p-3 rounded-xl bg-background border border-border"><strong>Alloy:</strong> {selected.alloyCode}</div>
              <div className="p-3 rounded-xl bg-background border border-border"><strong>Tensile:</strong> {selected.tensileMpa} MPa</div>
              <div className="p-3 rounded-xl bg-background border border-border"><strong>Hardness:</strong> {selected.hardnessHb} HB</div>
              <div className="p-3 rounded-xl bg-background border border-border"><strong>Chemist:</strong> {selected.chemistName}</div>
            </div>

            <button onClick={() => window.print()} className="w-full h-10 rounded-xl gradient-primary font-semibold inline-flex items-center justify-center gap-2 no-print">
              <Printer className="w-4 h-4" /> Print / Save MTR as PDF
            </button>
          </div>
        )}
      </SlidePanel>

      <SlidePanel open={openCreate} onClose={() => setOpenCreate(false)} title="Record OES Spectrometer Chemical Assay">
        <form onSubmit={submitAssay} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-muted-foreground mb-1">Furnace Heat</label>
              <select value={assay.heatId} onChange={(e) => setAssay({ ...assay, heatId: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-border bg-background">
                {heats.map((h) => <option key={h.$id} value={h.$id}>{h.heatCode} ({h.alloyCode})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-muted-foreground mb-1">Finished Batch</label>
              <select value={assay.batchId} onChange={(e) => setAssay({ ...assay, batchId: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-border bg-background">
                {batches.map((b) => <option key={b.$id} value={b.$id}>{b.batchCode} ({b.weightKg}kg)</option>)}
              </select>
            </div>
          </div>
          <div className="text-[11px] font-semibold text-primary pt-1 inline-flex items-center gap-1">
            <FlaskConical className="w-3.5 h-3.5" /> EN AW-6063 Tolerance Limits: Si 0.2–0.6% · Fe ≤0.35% · Cu ≤0.1% · Mg 0.45–0.9% · Zn ≤0.1%
          </div>
          <div className="grid grid-cols-5 gap-2">
            {(['Si', 'Fe', 'Cu', 'Mg', 'Zn'] as const).map((el) => (
              <div key={el}>
                <label className="block text-muted-foreground mb-1">{el} %</label>
                <input type="number" step="0.01" value={assay[el]} onChange={(e) => setAssay({ ...assay, [el]: Number(e.target.value) })} className="w-full h-9 px-2 rounded-lg border border-border bg-background font-mono" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-muted-foreground mb-1">Tensile Strength (MPa)</label>
              <input type="number" value={assay.tensileMpa} onChange={(e) => setAssay({ ...assay, tensileMpa: Number(e.target.value) })} className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
            </div>
            <div>
              <label className="block text-muted-foreground mb-1">Brinell Hardness (HB)</label>
              <input type="number" value={assay.hardnessHb} onChange={(e) => setAssay({ ...assay, hardnessHb: Number(e.target.value) })} className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
            </div>
          </div>
          <button type="submit" className="w-full h-10 rounded-xl gradient-primary font-semibold">Evaluate Tolerances &amp; Issue MTR</button>
        </form>
      </SlidePanel>
    </div>
  );
}
