'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Flame, Plus, CheckCircle2, Package, Layers } from 'lucide-react';
import { useSession } from '@/components/SessionProvider';
import { useNotifications } from '@/components/notifications/NotificationsProvider';
import { apiGet, apiPatch, apiPost } from '@/lib/apiClient';
import { SlidePanel } from '@/components/ui/SlidePanel';
import { QrCodeSvg } from '@/components/ui/QrCodeSvg';
import type { AlloyRecipe, FinishedInventory, FurnaceHeat } from '@/lib/types';

export function SmeltingMesView() {
  const { workspace } = useSession();
  const { pushToast } = useNotifications();
  const [tab, setTab] = useState<'heats' | 'inventory' | 'recipes'>('heats');
  const [heats, setHeats] = useState<FurnaceHeat[]>([]);
  const [recipes, setRecipes] = useState<AlloyRecipe[]>([]);
  const [inventory, setInventory] = useState<FinishedInventory[]>([]);
  const [loading, setLoading] = useState(true);
  const [openHeatModal, setOpenHeatModal] = useState(false);
  const [openRecipeModal, setOpenRecipeModal] = useState(false);

  const [heatForm, setHeatForm] = useState({
    furnaceName: 'Reverberatory Furnace #1',
    alloyCode: 'AL-6063',
    metalType: 'Aluminum',
    outputForm: 'Billet',
    scrapChargedKg: 4200,
    goodOutputKg: 3720,
    energyKwh: 2290,
    peakTempC: 740,
    status: 'completed',
    notes: '',
  });
  const [recipeForm, setRecipeForm] = useState({
    code: 'AL-6061',
    name: 'Aluminum 6061 Structural Bar',
    metalType: 'Aluminum',
    targetRecoveryPct: 89,
    targetMeltTempC: 735,
    maxSafeTempC: 780,
    processingPremiumUsdPerMt: 380,
  });

  const load = useCallback(async () => {
    if (!workspace?.$id) return;
    setLoading(true);
    try {
      const res = await apiGet<{ heats: FurnaceHeat[]; recipes: AlloyRecipe[]; inventory: FinishedInventory[] }>(
        `/api/smelting?workspaceId=${encodeURIComponent(workspace.$id)}`
      );
      setHeats(res.heats || []);
      setRecipes(res.recipes || []);
      setInventory(res.inventory || []);
    } finally {
      setLoading(false);
    }
  }, [workspace?.$id]);

  useEffect(() => {
    load();
  }, [load]);

  const createHeat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace?.$id) return;
    try {
      await apiPost('/api/smelting', { workspaceId: workspace.$id, kind: 'heat', ...heatForm });
      pushToast({ title: 'Furnace heat recorded', message: 'Yield %, dross loss & QR batch stock computed.', tone: 'success' });
      setOpenHeatModal(false);
      load();
    } catch (err) {
      pushToast({ title: 'Failed to record heat', message: err instanceof Error ? err.message : '', tone: 'error' });
    }
  };

  const completeHeat = async (h: FurnaceHeat) => {
    if (!workspace?.$id) return;
    const goodOutputKg = Math.round(h.scrapChargedKg * 0.885);
    await apiPatch('/api/smelting', {
      workspaceId: workspace.$id,
      id: h.$id,
      status: 'completed',
      goodOutputKg,
      energyKwh: h.energyKwh || 1850,
    });
    pushToast({ title: `${h.heatCode} poured & completed`, message: `QR finished batch (${goodOutputKg} kg) added to stock.`, tone: 'success' });
    load();
  };

  const createRecipe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace?.$id) return;
    await apiPost('/api/smelting', { workspaceId: workspace.$id, kind: 'recipe', ...recipeForm });
    pushToast({ title: 'Alloy recipe saved', tone: 'success' });
    setOpenRecipeModal(false);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-card border border-border p-1 rounded-xl">
          {[
            { id: 'heats', label: `Furnace Heats (${heats.length})`, icon: Flame },
            { id: 'inventory', label: `QR Finished Stock (${inventory.length})`, icon: Package },
            { id: 'recipes', label: `Alloy Recipes (${recipes.length})`, icon: Layers },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as 'heats' | 'inventory' | 'recipes')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  tab === t.id ? 'gradient-primary shadow-sm' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            );
          })}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setOpenRecipeModal(true)}
            className="px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold"
          >
            + Alloy Recipe
          </button>
          <button
            onClick={() => setOpenHeatModal(true)}
            className="px-4 py-2 rounded-xl gradient-primary text-xs font-semibold inline-flex items-center gap-1.5 shadow-md shadow-primary/20"
          >
            <Plus className="w-3.5 h-3.5" /> Log Furnace Heat
          </button>
        </div>
      </div>

      {tab === 'heats' && (
        <div className="rounded-2xl border border-border bg-card overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/30 text-muted-foreground uppercase text-[10px]">
                <th className="text-left px-4 py-3">Heat / Furnace</th>
                <th className="text-left px-4 py-3">Alloy &amp; Form</th>
                <th className="text-right px-4 py-3">Scrap Charged</th>
                <th className="text-right px-4 py-3">Output / Dross</th>
                <th className="text-right px-4 py-3">Recovery %</th>
                <th className="text-right px-4 py-3">Energy (CT)</th>
                <th className="text-right px-4 py-3">True Cost/kg</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-right px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {heats.map((h) => (
                <tr key={h.$id} className="hover:bg-foreground/[0.02]">
                  <td className="px-4 py-3">
                    <div className="font-mono font-bold text-primary">{h.heatCode}</div>
                    <div className="text-muted-foreground">{h.furnaceName}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-foreground">{h.alloyCode}</div>
                    <div className="text-muted-foreground">{h.metalType} · {h.outputForm}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono">{h.scrapChargedKg.toLocaleString()} kg</td>
                  <td className="px-4 py-3 text-right font-mono">
                    <div>{h.goodOutputKg.toLocaleString()} kg</div>
                    <div className="text-[11px] text-amber-600">{h.drossLossKg.toLocaleString()} kg dross</div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-emerald-600">
                    {h.recoveryPct ? `${h.recoveryPct}%` : '—'}
                  </td>
                  <td className="px-4 py-3 text-right font-mono">
                    <div>{h.energyKwh.toLocaleString()} kWh</div>
                    <div className="text-[11px] text-muted-foreground">${h.energyCostUsd}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono">
                    <div className="font-bold text-foreground">${h.unitCostUsdPerKg}/kg</div>
                    <div className="text-[11px] text-muted-foreground">GHS {h.unitCostLocalPerKg}/kg</div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-md font-semibold uppercase text-[10px] ${
                        h.status === 'completed'
                          ? 'bg-emerald-500/15 text-emerald-600'
                          : 'bg-primary/15 text-primary animate-pulse'
                      }`}
                    >
                      {h.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {h.status !== 'completed' ? (
                      <button
                        onClick={() => completeHeat(h)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/25 font-semibold inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Pour &amp; Stock
                      </button>
                    ) : (
                      <span className="text-muted-foreground">Stocked</span>
                    )}
                  </td>
                </tr>
              ))}
              {!loading && heats.length === 0 && (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-muted-foreground">No furnace heats logged yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'inventory' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {inventory.map((b) => (
            <div key={b.$id} className="rounded-2xl border border-border bg-card p-4 flex items-start gap-4">
              <QrCodeSvg value={`https://foundary-dev.hypertron.ai/dashboard/smelting?batch=${b.batchCode}`} size={84} />
              <div className="flex-1 min-w-0 space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-primary truncate">{b.batchCode}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                      b.qaStatus === 'passed'
                        ? 'bg-emerald-500/15 text-emerald-600'
                        : b.qaStatus === 'quarantined'
                          ? 'bg-red-500/15 text-red-500'
                          : 'bg-amber-500/15 text-amber-600'
                    }`}
                  >
                    QA: {b.qaStatus}
                  </span>
                </div>
                <div className="font-semibold text-foreground">
                  {b.alloyCode} {b.productForm} · {b.weightKg.toLocaleString()} kg
                </div>
                <div className="text-muted-foreground">
                  Heat {b.heatCode} · {b.bundleCount} strapped bundles · {b.warehouseZone}
                </div>
                <div className="pt-1 font-mono text-[11px] flex justify-between border-t border-border/60">
                  <span>Cost: ${b.unitCostUsdPerKg}/kg</span>
                  <span className="text-emerald-600">Spot: ${b.revaluedSpotUsdPerKg}/kg</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'recipes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recipes.map((r) => (
            <div key={r.$id} className="rounded-2xl border border-border bg-card p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-primary/15 text-primary">{r.code}</span>
                <span className="text-xs font-semibold text-muted-foreground">{r.metalType}</span>
              </div>
              <h3 className="text-sm font-bold text-foreground">{r.name}</h3>
              <div className="grid grid-cols-3 gap-2 pt-2 text-xs">
                <div className="p-2 rounded-lg bg-background border border-border">
                  <div className="text-[10px] text-muted-foreground">Target Yield</div>
                  <div className="font-bold text-emerald-600">{r.targetRecoveryPct}%</div>
                </div>
                <div className="p-2 rounded-lg bg-background border border-border">
                  <div className="text-[10px] text-muted-foreground">Melt / Max °C</div>
                  <div className="font-bold text-foreground">{r.targetMeltTempC}° / {r.maxSafeTempC}°</div>
                </div>
                <div className="p-2 rounded-lg bg-background border border-border">
                  <div className="text-[10px] text-muted-foreground">Premium</div>
                  <div className="font-bold text-primary">+${r.processingPremiumUsdPerMt}/MT</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <SlidePanel open={openHeatModal} onClose={() => setOpenHeatModal(false)} title="Log Furnace Heat & Auto-Costing">
        <form onSubmit={createHeat} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-muted-foreground block mb-1">Furnace</label>
              <input value={heatForm.furnaceName} onChange={(e) => setHeatForm({ ...heatForm, furnaceName: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
            </div>
            <div>
              <label className="font-semibold text-muted-foreground block mb-1">Alloy Recipe</label>
              <select value={heatForm.alloyCode} onChange={(e) => setHeatForm({ ...heatForm, alloyCode: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-border bg-background">
                {recipes.map((r) => <option key={r.$id} value={r.code}>{r.code} — {r.metalType}</option>)}
                {recipes.length === 0 && <option value="AL-6063">AL-6063</option>}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-muted-foreground block mb-1">Metal Type</label>
              <select value={heatForm.metalType} onChange={(e) => setHeatForm({ ...heatForm, metalType: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-border bg-background">
                <option>Aluminum</option><option>Copper</option><option>Iron</option><option>Zinc</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-muted-foreground block mb-1">Output Form</label>
              <select value={heatForm.outputForm} onChange={(e) => setHeatForm({ ...heatForm, outputForm: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-border bg-background">
                <option>Billet</option><option>Ingot</option><option>Bar</option><option>Nugget</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="font-semibold text-muted-foreground block mb-1">Scrap Charged (kg)</label>
              <input type="number" value={heatForm.scrapChargedKg} onChange={(e) => setHeatForm({ ...heatForm, scrapChargedKg: Number(e.target.value) })} className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
            </div>
            <div>
              <label className="font-semibold text-muted-foreground block mb-1">Good Output (kg)</label>
              <input type="number" value={heatForm.goodOutputKg} onChange={(e) => setHeatForm({ ...heatForm, goodOutputKg: Number(e.target.value) })} className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
            </div>
            <div>
              <label className="font-semibold text-muted-foreground block mb-1">CT Energy (kWh)</label>
              <input type="number" value={heatForm.energyKwh} onChange={(e) => setHeatForm({ ...heatForm, energyKwh: Number(e.target.value) })} className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-muted-foreground block mb-1">Peak Bath Temp (°C)</label>
              <input type="number" value={heatForm.peakTempC} onChange={(e) => setHeatForm({ ...heatForm, peakTempC: Number(e.target.value) })} className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
            </div>
            <div>
              <label className="font-semibold text-muted-foreground block mb-1">Status</label>
              <select value={heatForm.status} onChange={(e) => setHeatForm({ ...heatForm, status: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-border bg-background">
                <option value="charging">Charging</option>
                <option value="melting">Melting</option>
                <option value="completed">Completed (Auto-Mint QR Batch)</option>
              </select>
            </div>
          </div>
          <button type="submit" className="w-full h-10 rounded-xl gradient-primary font-semibold">
            Save Furnace Heat &amp; Calculate True Cost/kg
          </button>
        </form>
      </SlidePanel>

      <SlidePanel open={openRecipeModal} onClose={() => setOpenRecipeModal(false)} title="Create Alloy Recipe BOM">
        <form onSubmit={createRecipe} className="space-y-3 text-xs">
          <input value={recipeForm.code} onChange={(e) => setRecipeForm({ ...recipeForm, code: e.target.value })} placeholder="Alloy Code (e.g. AL-6061)" className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
          <input value={recipeForm.name} onChange={(e) => setRecipeForm({ ...recipeForm, name: e.target.value })} placeholder="Recipe Name" className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
          <div className="grid grid-cols-2 gap-3">
            <input type="number" value={recipeForm.targetRecoveryPct} onChange={(e) => setRecipeForm({ ...recipeForm, targetRecoveryPct: Number(e.target.value) })} placeholder="Target Yield %" className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
            <input type="number" value={recipeForm.processingPremiumUsdPerMt} onChange={(e) => setRecipeForm({ ...recipeForm, processingPremiumUsdPerMt: Number(e.target.value) })} placeholder="Premium USD/MT" className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
          </div>
          <button type="submit" className="w-full h-10 rounded-xl gradient-primary font-semibold">Save Alloy Recipe</button>
        </form>
      </SlidePanel>
    </div>
  );
}
