'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { CheckCircle2, XCircle, Printer, ShieldCheck } from 'lucide-react';
import { FoundaryLogo } from '@/components/ui/FoundaryLogo';
import { QrCodeSvg } from '@/components/ui/QrCodeSvg';
import type { LabMtrRecord } from '@/lib/types';

export default function PublicVerifyMtrPage() {
  const params = useParams();
  const code = String(params?.code || '');
  const [data, setData] = useState<{ mtr: LabMtrRecord; plantName: string; plantLocation: string } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!code) return;
    fetch(`/api/verify/${encodeURIComponent(code)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setData(d);
      })
      .catch(() => setError('Unable to verify Mill Test Report.'));
  }, [code]);

  let chem: Array<{ el: string; actual: number; min: number; max: number; pass: boolean }> = [];
  if (data?.mtr?.chemistryJson) {
    try {
      chem = JSON.parse(data.mtr.chemistryJson);
    } catch {
      chem = [];
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-6 flex flex-col items-center">
      <div className="w-full max-w-2xl rounded-3xl border border-border bg-card p-8 shadow-xl space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-5">
          <div>
            <FoundaryLogo size={32} showWordmark />
            <h1 className="text-2xl font-bold text-foreground mt-3">Verified Mill Test Report (MTR)</h1>
            <p className="text-xs text-muted-foreground">EN 10204 3.1 Optical Emission Spectrometer QA Certificate</p>
          </div>
          {data?.mtr && (
            <QrCodeSvg value={`https://foundary-dev.hypertron.ai/verify/${data.mtr.verificationCode}`} size={90} />
          )}
        </div>

        {error ? (
          <div className="p-6 text-center text-sm text-red-500">{error}</div>
        ) : !data ? (
          <div className="p-6 text-center text-xs text-muted-foreground">Verifying certificate authenticity...</div>
        ) : (
          <>
            <div className="flex items-center justify-between p-4 rounded-2xl bg-background border border-border">
              <div>
                <div className="text-sm font-bold text-foreground">{data.plantName}</div>
                <div className="text-xs text-muted-foreground">{data.plantLocation}</div>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase inline-flex items-center gap-1.5 ${data.mtr.qaDecision === 'passed' ? 'bg-emerald-500/15 text-emerald-600' : 'bg-red-500/15 text-red-500'}`}>
                {data.mtr.qaDecision === 'passed' ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                QA {data.mtr.qaDecision}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-background border border-border"><strong>MTR #:</strong><div className="font-mono text-primary font-bold">{data.mtr.mtrNumber}</div></div>
              <div className="p-3 rounded-xl bg-background border border-border"><strong>Heat:</strong><div className="font-mono">{data.mtr.heatCode}</div></div>
              <div className="p-3 rounded-xl bg-background border border-border"><strong>Batch:</strong><div className="font-mono">{data.mtr.batchCode}</div></div>
              <div className="p-3 rounded-xl bg-background border border-border"><strong>Alloy:</strong><div className="font-mono font-bold">{data.mtr.alloyCode}</div></div>
            </div>

            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                Chemical Composition ({data.mtr.spectrometerModel})
              </h2>
              <table className="w-full text-xs border border-border rounded-xl overflow-hidden">
                <thead>
                  <tr className="bg-muted/40 border-b border-border text-[10px] uppercase text-muted-foreground">
                    <th className="text-left px-3 py-2">Element</th>
                    <th className="text-right px-3 py-2">Measured %</th>
                    <th className="text-right px-3 py-2">Spec Tolerance</th>
                    <th className="text-right px-3 py-2">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {chem.map((c) => (
                    <tr key={c.el}>
                      <td className="px-3 py-2 font-bold">{c.el}</td>
                      <td className="px-3 py-2 text-right font-mono font-bold">{c.actual}%</td>
                      <td className="px-3 py-2 text-right font-mono text-muted-foreground">{c.min}% – {c.max}%</td>
                      <td className="px-3 py-2 text-right font-bold">{c.pass ? <span className="text-emerald-600">PASS</span> : <span className="text-red-500">FAIL</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-border text-xs">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <ShieldCheck className="w-4 h-4 text-primary" /> Certified by {data.mtr.chemistName} · Tensile {data.mtr.tensileMpa} MPa · {data.mtr.hardnessHb} HB
              </span>
              <button onClick={() => window.print()} className="no-print px-3.5 py-2 rounded-xl gradient-primary font-semibold inline-flex items-center gap-1.5">
                <Printer className="w-3.5 h-3.5" /> Print PDF
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
