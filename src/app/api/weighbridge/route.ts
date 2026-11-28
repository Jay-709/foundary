import { NextRequest, NextResponse } from 'next/server';
import { DATABASE_ID, TABLES, getAdminServices } from '@/lib/appwriteServer';
import { resolveApiCaller } from '@/lib/api/auth';
import { dispatchOmnichannelAlert } from '@/lib/messaging';

export async function GET(req: NextRequest) {
  const workspaceId = req.nextUrl.searchParams.get('workspaceId') || '';
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, Query } = getAdminServices();
  const res = await tablesDB.listRows({
    databaseId: DATABASE_ID,
    tableId: TABLES.weighbridge_tickets,
    queries: [Query.equal('workspaceId', workspaceId), Query.orderDesc('recordedAt'), Query.limit(100)],
  });
  return NextResponse.json({ tickets: res.rows });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const workspaceId = String(body.workspaceId || '');
  const caller = await resolveApiCaller(req, { workspaceId });
  if (!caller || !workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { tablesDB, ID } = getAdminServices();
  const grossWeightKg = Number(body.grossWeightKg || 0);
  const tareWeightKg = Number(body.tareWeightKg || 0);
  const netWeightKg = Math.max(0, Number((grossWeightKg - tareWeightKg).toFixed(2)));
  const impurityPct = Number(body.impurityPct || 0);
  const moisturePct = Number(body.moisturePct || 0);
  const deductPct = Number((impurityPct + moisturePct).toFixed(2));
  const payableWeightKg = Number((netWeightKg * Math.max(0, 1 - deductPct / 100)).toFixed(2));
  const pricePerKgLocal = Number(body.pricePerKgLocal || 29.5);
  const totalPayoutLocal = Number((payableWeightKg * pricePerKgLocal).toFixed(2));
  const currency = String(body.currency || 'GHS');
  const ticketNumber = `WBT-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
  const momoRef = String(body.momoRef || `MOMO-GH-${String(Date.now()).slice(-7)}`);
  const serialRawFrame =
    String(body.serialRawFrame || '') ||
    `ST,GS,+${String(grossWeightKg.toFixed(1)).padStart(8, '0')}kg|TR,+${String(tareWeightKg.toFixed(1)).padStart(8, '0')}kg|NT,+${String(netWeightKg.toFixed(1)).padStart(8, '0')}kg`;

  const ticket = await tablesDB.createRow({
    databaseId: DATABASE_ID,
    tableId: TABLES.weighbridge_tickets,
    rowId: ID.unique(),
    data: {
      workspaceId,
      ticketNumber,
      direction: String(body.direction || 'inbound_scrap'),
      scaleSource: String(body.scaleSource || 'Truck Weighbridge RS-232'),
      serialRawFrame,
      vehiclePlate: String(body.vehiclePlate || ''),
      supplierOrBuyer: String(body.supplierOrBuyer || 'Scrap Supplier'),
      supplierPhone: String(body.supplierPhone || ''),
      materialType: String(body.materialType || 'Aluminum Scrap'),
      grossWeightKg,
      tareWeightKg,
      netWeightKg,
      impurityPct,
      moisturePct,
      payableWeightKg,
      pricePerKgLocal,
      totalPayoutLocal,
      currency,
      momoRef,
      smsTicketSent: Boolean(body.supplierPhone),
      recordedAt: new Date().toISOString(),
    },
  });

  // Post scrap procurement ledger entry for inbound scrap
  if (body.direction !== 'outbound_finished' && totalPayoutLocal > 0) {
    const fxRate = Number(body.fxRate || 15.85);
    await tablesDB
      .createRow({
        databaseId: DATABASE_ID,
        tableId: TABLES.ledger_entries,
        rowId: ID.unique(),
        data: {
          workspaceId,
          entryNumber: `GL-SCR-${String(Date.now()).slice(-4)}`,
          entryDate: new Date().toISOString(),
          accountCode: '5100-SCRAP',
          accountName: 'Raw Scrap Procurement COGS',
          category: 'Scrap Procurement',
          referenceType: 'weighbridge_ticket',
          referenceId: ticketNumber,
          debitUsd: Number((totalPayoutLocal / fxRate).toFixed(2)),
          creditUsd: 0,
          localAmount: totalPayoutLocal,
          currency,
          fxRate,
          memo: `RS-232 Ticket ${ticketNumber}: ${payableWeightKg}kg payable (${momoRef})`,
        },
      })
      .catch(() => {});
  }

  let alert = null;
  if (body.supplierPhone) {
    alert = await dispatchOmnichannelAlert({
      workspaceId,
      alertKey: 'weighbridge_scrap_ticket',
      vars: {
        ticketNumber,
        netWeightKg,
        payableWeightKg,
        deductPct,
        currency,
        totalPayout: totalPayoutLocal.toLocaleString(),
        momoRef,
      },
      recipientName: String(body.supplierOrBuyer || 'Supplier'),
      recipientPhone: String(body.supplierPhone),
      recipientUserId: caller.userId,
      referenceType: 'weighbridge_ticket',
      referenceId: ticketNumber,
      link: '/dashboard/weighbridge',
    });
  }

  return NextResponse.json({ ticket, alert }, { status: 201 });
}
