import { NextRequest, NextResponse } from 'next/server';
import { DATABASE_ID, TABLES, getAdminServices } from '@/lib/appwriteServer';
import { resolveApiCaller } from '@/lib/api/auth';

export async function GET(req: NextRequest) {
  const workspaceId = req.nextUrl.searchParams.get('workspaceId') || '';
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, Query } = getAdminServices();
  const [tariffs, telemetry, heats] = await Promise.all([
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.energy_tariffs, queries: [Query.equal('workspaceId', workspaceId), Query.limit(20)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.sensor_telemetry, queries: [Query.equal('workspaceId', workspaceId), Query.orderDesc('recordedAt'), Query.limit(50)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.furnace_heats, queries: [Query.equal('workspaceId', workspaceId), Query.limit(50)] }),
  ]);

  const telRows = telemetry.rows as unknown as Array<Record<string, unknown>>;
  const heatRows = heats.rows as unknown as Array<Record<string, unknown>>;
  const tariff = (tariffs.rows[0] as unknown as Record<string, unknown>) || { peakDemandLimitKw: 850, standardRate: 0.195, peakRate: 0.285 };

  const currentLoadKw = telRows.slice(0, 2).reduce((s, r) => s + Number(r.powerKw || 0), 0);
  const peakWarning = currentLoadKw >= Number(tariff.peakDemandLimitKw || 850) * 0.85;

  // Shift efficiency breakdown (kWh per Metric Ton smelted)
  const shiftMap = new Map<string, { shift: string; kwh: number; tons: number; costUsd: number }>();
  for (const h of heatRows) {
    const shift = String(h.shiftName || 'Morning 06-14');
    const cur = shiftMap.get(shift) || { shift, kwh: 0, tons: 0, costUsd: 0 };
    cur.kwh += Number(h.energyKwh || 0);
    cur.tons += Number(h.goodOutputKg || h.scrapChargedKg || 0) / 1000;
    cur.costUsd += Number(h.energyCostUsd || 0);
    shiftMap.set(shift, cur);
  }
  const shiftEfficiency = Array.from(shiftMap.values()).map((s) => ({
    ...s,
    kwhPerMt: s.tons > 0 ? Math.round(s.kwh / s.tons) : 0,
    costPerMt: s.tons > 0 ? Number((s.costUsd / s.tons).toFixed(2)) : 0,
  }));

  return NextResponse.json({
    tariffs: tariffs.rows,
    telemetry: telRows,
    currentLoadKw: Math.round(currentLoadKw),
    peakDemandLimitKw: Number(tariff.peakDemandLimitKw || 850),
    peakWarning,
    shiftEfficiency,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, ID } = getAdminServices();
  const row = await tablesDB.createRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.energy_tariffs,
    rowId: ID.unique(),
    data: {
      workspaceId,
      name: String(body.name || 'Industrial Utility Tariff'),
      utilityProvider: String(body.utilityProvider || 'ECG Ghana'),
      currency: String(body.currency || 'USD'),
      offPeakRate: Number(body.offPeakRate ?? 0.145),
      standardRate: Number(body.standardRate ?? 0.195),
      peakRate: Number(body.peakRate ?? 0.285),
      peakDemandLimitKw: Number(body.peakDemandLimitKw ?? 850),
      fuelType: String(body.fuelType || 'HFO / Diesel'),
      fuelUnitCost: Number(body.fuelUnitCost ?? 1.15),
      isActive: true,
    },
  });
  return NextResponse.json({ tariff: row }, { status: 201 });
}
