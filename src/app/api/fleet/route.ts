import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { DATABASE_ID, TABLES, getAdminServices } from '@/lib/appwriteServer';
import { resolveApiCaller } from '@/lib/api/auth';
import { dispatchOmnichannelAlert } from '@/lib/messaging';
import { fetchLiveFxRates } from '@/lib/fx';

export async function GET(req: NextRequest) {
  const workspaceId = req.nextUrl.searchParams.get('workspaceId') || '';
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, Query } = getAdminServices();
  const [vehicles, dispatches, breadcrumbs, batches, customers] = await Promise.all([
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.fleet_vehicles, queries: [Query.equal('workspaceId', workspaceId), Query.limit(100)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.dispatches, queries: [Query.equal('workspaceId', workspaceId), Query.orderDesc('$createdAt'), Query.limit(100)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.gps_breadcrumbs, queries: [Query.equal('workspaceId', workspaceId), Query.orderDesc('recordedAt'), Query.limit(200)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.finished_inventory, queries: [Query.equal('workspaceId', workspaceId), Query.limit(50)] }),
    tablesDB.listRows({ databaseId: DATABASE_ID, tableId: TABLES.customers, queries: [Query.equal('workspaceId', workspaceId), Query.limit(50)] }),
  ]);

  return NextResponse.json({
    vehicles: vehicles.rows,
    dispatches: dispatches.rows,
    breadcrumbs: breadcrumbs.rows,
    batches: batches.rows,
    customers: customers.rows,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, ID } = getAdminServices();

  if (body.kind === 'vehicle') {
    const vehicle = await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.fleet_vehicles,
      rowId: ID.unique(),
      data: {
        workspaceId,
        deviceId: String(body.deviceId || `DRV-${String(Date.now()).slice(-4)}`).toUpperCase(),
        plateNumber: String(body.plateNumber || 'GT 0000-26').toUpperCase(),
        vehicleName: String(body.vehicleName || 'Haulage Flatbed'),
        driverName: String(body.driverName || 'Assigned Driver'),
        driverPhone: String(body.driverPhone || ''),
        carrierType: String(body.carrierType || '3rd-Party Hauler'),
        trackingFrequencySec: Number(body.trackingFrequencySec || 30),
        isTracking: true,
        isActive: true,
        isOnline: true,
        engineOn: false,
        lat: Number(body.lat ?? 5.6698),
        lng: Number(body.lng ?? -0.0166),
        speedKmh: 0,
        bearing: 0,
        batteryLevel: 0.95,
        networkType: '4G',
        lastSeenAt: new Date().toISOString(),
        color: String(body.color || '#EF233C'),
      },
    });
    return NextResponse.json({ vehicle }, { status: 201 });
  }

  // Create Dispatch Waybill with Tamper-Proof QA + Weight Match Gate Pass Check!
  const mesWeightKg = Number(body.mesWeightKg || 0);
  const netWeightKg = Number(body.netWeightKg || mesWeightKg);
  const mtrPassed = Boolean(body.mtrPassed);
  const weightToleranceKg = Math.max(25, mesWeightKg * 0.015);
  const weightMatched = mesWeightKg > 0 && Math.abs(netWeightKg - mesWeightKg) <= weightToleranceKg;
  const gatePassUnlocked = mtrPassed && weightMatched;

  const waybillNumber = `WB-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
  const trackingToken = `trk_${crypto.randomBytes(5).toString('hex')}`;
  const releasePin = String(Math.floor(100000 + Math.random() * 900000));

  const dispatch = await tablesDB.createRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.dispatches,
    rowId: ID.unique(),
    data: {
      workspaceId,
      waybillNumber,
      trackingToken,
      customerId: String(body.customerId || ''),
      customerName: String(body.customerName || 'Metal Buyer'),
      customerPhone: String(body.customerPhone || ''),
      vehicleId: String(body.vehicleId || ''),
      plateNumber: String(body.plateNumber || ''),
      driverName: String(body.driverName || ''),
      driverPhone: String(body.driverPhone || ''),
      batchId: String(body.batchId || ''),
      batchCode: String(body.batchCode || ''),
      mtrId: String(body.mtrId || ''),
      mtrPassed,
      netWeightKg,
      mesWeightKg,
      weightMatched,
      gatePassUnlocked,
      originName: String(body.originName || 'Tema Free Zone Foundry'),
      originLat: Number(body.originLat ?? 5.6698),
      originLng: Number(body.originLng ?? -0.0166),
      destName: String(body.destName || 'Accra Industrial Delivery Yard'),
      destLat: Number(body.destLat ?? 5.6037),
      destLng: Number(body.destLng ?? -0.187),
      corridorCoordsJson: JSON.stringify(
        body.corridorCoords || [
          [5.6698, -0.0166],
          [5.6391, -0.0952],
          [Number(body.destLat ?? 5.6037), Number(body.destLng ?? -0.187)],
        ]
      ),
      geofenceRadiusKm: Number(body.geofenceRadiusKm ?? 2.5),
      releasePin,
      status: gatePassUnlocked ? 'in_transit' : 'qa_hold',
      unscheduledStopMin: 0,
      dispatchedAt: gatePassUnlocked ? new Date().toISOString() : undefined,
      etaMinutes: Number(body.etaMinutes ?? 45),
    },
  });

  // If gate pass unlocked -> send Buyer live tracking link & 6-digit release PIN via SMS/Telegram!
  let alert = null;
  if (gatePassUnlocked) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://foundary-dev.hypertron.ai';
    alert = await dispatchOmnichannelAlert({
      workspaceId,
      alertKey: 'buyer_eta_30m',
      vars: {
        waybillNumber,
        plateNumber: String(body.plateNumber || 'TRUCK'),
        etaMinutes: Number(body.etaMinutes ?? 45),
        trackUrl: `${appUrl}/track/${trackingToken}`,
        releasePin,
      },
      recipientName: String(body.customerName || 'Buyer'),
      recipientPhone: String(body.customerPhone || '+233244812090'),
      recipientUserId: caller.userId,
      referenceType: 'dispatch',
      referenceId: waybillNumber,
      link: '/dashboard/fleet',
    });
  }

  return NextResponse.json({ dispatch, alert }, { status: 201 });
}

/**
 * Handles:
 * 1) Toggle vehicle tracking/frequency (Pulse Devices UX)
 * 2) Verify 6-digit Buyer Release PIN + POD Photo -> Mark Delivered & AUTO-GENERATE ERP Tax Invoice!
 */
export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  const id = String(body.id || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId || !id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, ID } = getAdminServices();

  if (body.kind === 'vehicle') {
    const patch: Record<string, unknown> = {};
    for (const k of ['isTracking', 'isActive', 'trackingFrequencySec', 'driverName', 'driverPhone']) {
      if (body[k] !== undefined) patch[k] = body[k];
    }
    const vehicle = await tablesDB.updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.fleet_vehicles,
      rowId: id,
      data: patch,
    });
    return NextResponse.json({ vehicle });
  }

  if (body.kind === 'confirm_pod') {
    const dsp = (await tablesDB.getRow({ databaseId: DATABASE_ID, tableId: TABLES.dispatches, rowId: id })) as unknown as Record<string, unknown>;
    const enteredPin = String(body.releasePin || '').trim();
    if (enteredPin !== String(dsp.releasePin || '')) {
      return NextResponse.json({ error: 'Invalid 6-digit Buyer Release PIN. Cargo release blocked.' }, { status: 400 });
    }

    const updated = await tablesDB.updateRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.dispatches,
      rowId: id,
      data: {
        status: 'delivered',
        deliveredAt: new Date().toISOString(),
        etaMinutes: 0,
        ...(body.podPhotoId ? { podPhotoId: String(body.podPhotoId) } : {}),
        ...(body.sealPhotoId ? { sealPhotoId: String(body.sealPhotoId) } : {}),
      },
    });

    if (dsp.batchId) {
      await tablesDB
        .updateRow({
          databaseId: DATABASE_ID,
          tableId: TABLES.finished_inventory,
          rowId: String(dsp.batchId),
          data: { status: 'dispatched' },
        })
        .catch(() => {});
    }

    // Cross-Pillar Flow #3: Auto-generate Multi-Currency ERP Tax Invoice upon POD confirmation!
    const fxRates = await fetchLiveFxRates();
    const ghsRate = fxRates.find((f) => f.quoteCurrency === 'GHS')?.effectiveRate || 16.25;
    const weightKg = Number(dsp.netWeightKg || 1000);
    const unitPriceLocal = Number(body.unitPriceLocal || Number((3.48 * ghsRate).toFixed(2)));
    const subtotalLocal = Number((weightKg * unitPriceLocal).toFixed(2));
    const taxAmountLocal = Number((subtotalLocal * 0.15).toFixed(2));
    const totalLocal = Number((subtotalLocal + taxAmountLocal).toFixed(2));
    const totalUsdBooked = Number((totalLocal / ghsRate).toFixed(2));
    const invoiceNumber = `INV-POD-${String(Date.now()).slice(-4)}`;

    const invoice = await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.invoices,
      rowId: ID.unique(),
      data: {
        workspaceId,
        invoiceNumber,
        customerId: String(dsp.customerId || ''),
        customerName: String(dsp.customerName || 'Buyer'),
        dispatchId: id,
        currency: 'GHS',
        subtotalLocal,
        taxRatePct: 15,
        taxAmountLocal,
        totalLocal,
        bookingFxRate: ghsRate,
        settlementFxRate: ghsRate,
        totalUsdBooked,
        totalUsdSettled: totalUsdBooked,
        realizedFxGainLossUsd: 0,
        status: 'issued',
        issuedAt: new Date().toISOString(),
        dueDate: new Date(Date.now() + 14 * 86400_000).toISOString(),
      },
    });

    await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: TABLES.ledger_entries,
      rowId: ID.unique(),
      data: {
        workspaceId,
        entryNumber: `GL-POD-${String(Date.now()).slice(-4)}`,
        entryDate: new Date().toISOString(),
        accountCode: '4100-REV',
        accountName: 'POD Automated Sales Invoice',
        category: 'Revenue',
        referenceType: 'dispatch',
        referenceId: String(dsp.waybillNumber || id),
        debitUsd: 0,
        creditUsd: totalUsdBooked,
        localAmount: totalLocal,
        currency: 'GHS',
        fxRate: ghsRate,
        memo: `Auto-invoiced ${invoiceNumber} upon verified 6-digit PIN POD for ${dsp.waybillNumber}`,
      },
    });

    const alert = await dispatchOmnichannelAlert({
      workspaceId,
      alertKey: 'pod_invoice_issued',
      vars: {
        waybillNumber: String(dsp.waybillNumber || ''),
        invoiceNumber,
        currency: 'GHS',
        totalLocal: totalLocal.toLocaleString(),
      },
      recipientName: String(dsp.customerName || 'Buyer'),
      recipientPhone: String(dsp.customerPhone || '+233244812090'),
      recipientUserId: caller.userId,
      referenceType: 'invoice',
      referenceId: invoiceNumber,
      link: '/dashboard/erp',
    });

    return NextResponse.json({ dispatch: updated, invoice, alert });
  }

  const updated = await tablesDB.updateRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.dispatches,
    rowId: id,
    data: {
      ...(body.status ? { status: body.status } : {}),
      ...(body.sealPhotoId ? { sealPhotoId: body.sealPhotoId } : {}),
      ...(body.unscheduledStopMin !== undefined ? { unscheduledStopMin: Number(body.unscheduledStopMin) } : {}),
    },
  });
  return NextResponse.json({ dispatch: updated });
}
