import { NextRequest, NextResponse } from 'next/server';
import { DATABASE_ID, TABLES, getAdminServices } from '@/lib/appwriteServer';
import { resolveApiCaller } from '@/lib/api/auth';

export async function GET(req: NextRequest) {
  const workspaceId = req.nextUrl.searchParams.get('workspaceId') || '';
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, Query } = getAdminServices();
  const [heats, recipes, inventory, assets] = await Promise.all([
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.furnace_heats, queries: [Query.equal('workspaceId', workspaceId), Query.orderDesc('$createdAt'), Query.limit(100)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.alloy_recipes, queries: [Query.equal('workspaceId', workspaceId), Query.limit(50)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.finished_inventory, queries: [Query.equal('workspaceId', workspaceId), Query.orderDesc('$createdAt'), Query.limit(100)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.assets, queries: [Query.equal('workspaceId', workspaceId), Query.equal('category', 'Furnace'), Query.limit(30)] }),
  ]);

  return NextResponse.json({
    heats: heats.rows,
    recipes: recipes.rows,
    inventory: inventory.rows,
    furnaces: assets.rows,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, ID } = getAdminServices();
  const kind = String(body.kind || 'heat');

  if (kind === 'recipe') {
    const row = await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.alloy_recipes,
      rowId: ID.unique(),
      data: {
        workspaceId,
        code: String(body.code || 'AL-NEW').toUpperCase(),
        name: String(body.name || 'Custom Alloy'),
        metalType: String(body.metalType || 'Aluminum'),
        targetRecoveryPct: Number(body.targetRecoveryPct ?? 88),
        targetMeltTempC: Number(body.targetMeltTempC ?? 725),
        maxSafeTempC: Number(body.maxSafeTempC ?? 780),
        processingPremiumUsdPerMt: Number(body.processingPremiumUsdPerMt ?? 320),
        specMinMaxJson: typeof body.specMinMaxJson === 'string' ? body.specMinMaxJson : JSON.stringify(body.specMinMax || {}),
        componentsJson: typeof body.componentsJson === 'string' ? body.componentsJson : JSON.stringify(body.components || []),
        isActive: true,
      },
    });
    return NextResponse.json({ recipe: row }, { status: 201 });
  }

  // Create Furnace Heat with automatic Edge yield, dross loss & unit costing
  const scrapChargedKg = Number(body.scrapChargedKg || 0);
  const goodOutputKg = Number(body.goodOutputKg || 0);
  const drossLossKg = goodOutputKg > 0 ? Math.max(0, Number((scrapChargedKg - goodOutputKg).toFixed(2))) : Number(body.drossLossKg || 0);
  const recoveryPct = scrapChargedKg > 0 && goodOutputKg > 0 ? Number(((goodOutputKg / scrapChargedKg) * 100).toFixed(2)) : 0;
  const energyKwh = Number(body.energyKwh || 0);
  const energyRateUsd = Number(body.energyRateUsd || 0.195);
  const energyCostUsd = Number((energyKwh * energyRateUsd).toFixed(2));
  const scrapCostUsd = Number(body.scrapCostUsd ?? Number((scrapChargedKg * 1.92).toFixed(2)));
  const fxRateUsed = Number(body.fxRateUsed || 15.85);
  const denomKg = goodOutputKg > 0 ? goodOutputKg : Math.max(1, scrapChargedKg * 0.88);
  const unitCostUsdPerKg = Number(((scrapCostUsd + energyCostUsd) / denomKg).toFixed(3));
  const unitCostLocalPerKg = Number((unitCostUsdPerKg * fxRateUsed).toFixed(2));
  const heatCode = String(body.heatCode || `HT-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`);
  const status = String(body.status || (goodOutputKg > 0 ? 'completed' : 'melting'));

  const heatId = ID.unique();
  const heat = await tablesDB.createRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.furnace_heats,
    rowId: heatId,
    data: {
      workspaceId,
      heatCode,
      furnaceId: body.furnaceId || '',
      furnaceName: String(body.furnaceName || 'Reverberatory Furnace #1'),
      alloyRecipeId: body.alloyRecipeId || '',
      alloyCode: String(body.alloyCode || 'AL-6063'),
      metalType: String(body.metalType || 'Aluminum'),
      shiftName: String(body.shiftName || 'Morning 06-14'),
      operatorName: String(body.operatorName || caller.name),
      status,
      scrapChargedKg,
      fluxAddedKg: Number(body.fluxAddedKg || 45),
      outputForm: String(body.outputForm || 'Ingot'),
      goodOutputKg,
      drossLossKg,
      recoveryPct,
      peakTempC: Number(body.peakTempC || 738),
      avgTempC: Number(body.avgTempC || 722),
      energyKwh,
      energyCostUsd,
      scrapCostUsd,
      unitCostUsdPerKg,
      unitCostLocalPerKg,
      fxRateUsed,
      startedAt: new Date().toISOString(),
      ...(status === 'completed' ? { completedAt: new Date().toISOString() } : {}),
      notes: String(body.notes || ''),
    },
  });

  // If completed with good output, auto-create QR-tagged Finished Inventory batch
  let batch = null;
  if (status === 'completed' && goodOutputKg > 0) {
    const batchCode = `BN-${String(body.alloyCode || 'AL').replace(/[^A-Z0-9]/g, '')}-${heatCode.slice(-3)}`;
    batch = await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.finished_inventory,
      rowId: ID.unique(),
      data: {
        workspaceId,
        batchCode,
        qrCode: `QR-${batchCode}`,
        heatId,
        heatCode,
        alloyCode: String(body.alloyCode || 'AL-6063'),
        metalType: String(body.metalType || 'Aluminum'),
        productForm: String(body.outputForm || 'Ingot'),
        bundleCount: Math.max(1, Math.round(goodOutputKg / 500)),
        weightKg: goodOutputKg,
        warehouseZone: 'Bay A — QA Staging',
        qaStatus: 'pending',
        unitCostUsdPerKg,
        revaluedSpotUsdPerKg: body.metalType === 'Copper' ? 12.03 : 3.12,
        status: 'in_stock',
      },
    });
  }

  return NextResponse.json({ heat, batch }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  const id = String(body.id || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId || !id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, ID } = getAdminServices();
  const existing = (await tablesDB.getRow({ databaseId: DATABASE_ID, tableId: TABLES.furnace_heats, rowId: id })) as unknown as Record<string, unknown>;
  const scrapChargedKg = Number(body.scrapChargedKg ?? existing.scrapChargedKg ?? 0);
  const goodOutputKg = Number(body.goodOutputKg ?? existing.goodOutputKg ?? 0);
  const energyKwh = Number(body.energyKwh ?? existing.energyKwh ?? 0);
  const scrapCostUsd = Number(body.scrapCostUsd ?? existing.scrapCostUsd ?? scrapChargedKg * 1.92);
  const energyCostUsd = Number((energyKwh * 0.195).toFixed(2));
  const drossLossKg = goodOutputKg > 0 ? Math.max(0, Number((scrapChargedKg - goodOutputKg).toFixed(2))) : Number(existing.drossLossKg || 0);
  const recoveryPct = scrapChargedKg > 0 && goodOutputKg > 0 ? Number(((goodOutputKg / scrapChargedKg) * 100).toFixed(2)) : Number(existing.recoveryPct || 0);
  const fxRateUsed = Number(body.fxRateUsed ?? existing.fxRateUsed ?? 15.85);
  const unitCostUsdPerKg = goodOutputKg > 0 ? Number(((scrapCostUsd + energyCostUsd) / goodOutputKg).toFixed(3)) : Number(existing.unitCostUsdPerKg || 0);
  const unitCostLocalPerKg = Number((unitCostUsdPerKg * fxRateUsed).toFixed(2));
  const nextStatus = String(body.status || existing.status);

  const updated = await tablesDB.updateRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.furnace_heats,
    rowId: id,
    data: {
      status: nextStatus,
      goodOutputKg,
      drossLossKg,
      recoveryPct,
      energyKwh,
      energyCostUsd,
      unitCostUsdPerKg,
      unitCostLocalPerKg,
      ...(body.peakTempC !== undefined ? { peakTempC: Number(body.peakTempC) } : {}),
      ...(nextStatus === 'completed' ? { completedAt: new Date().toISOString() } : {}),
    },
  });

  // Auto-mint QR finished batch when transitioning to completed
  let batch = null;
  if (nextStatus === 'completed' && existing.status !== 'completed' && goodOutputKg > 0) {
    const heatCode = String(existing.heatCode || 'HT');
    const alloyCode = String(existing.alloyCode || 'AL-6063');
    const batchCode = `BN-${alloyCode.replace(/[^A-Z0-9]/g, '')}-${heatCode.slice(-3)}`;
    batch = await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.finished_inventory,
      rowId: ID.unique(),
      data: {
        workspaceId,
        batchCode,
        qrCode: `QR-${batchCode}`,
        heatId: id,
        heatCode,
        alloyCode,
        metalType: String(existing.metalType || 'Aluminum'),
        productForm: String(existing.outputForm || 'Ingot'),
        bundleCount: Math.max(1, Math.round(goodOutputKg / 500)),
        weightKg: goodOutputKg,
        warehouseZone: 'Bay A — QA Staging',
        qaStatus: 'pending',
        unitCostUsdPerKg,
        revaluedSpotUsdPerKg: existing.metalType === 'Copper' ? 12.03 : 3.12,
        status: 'in_stock',
      },
    });
  }

  return NextResponse.json({ heat: updated, batch });
}
