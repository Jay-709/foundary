import { NextRequest, NextResponse } from 'next/server';
import { DATABASE_ID, TABLES, getAdminServices } from '@/lib/appwriteServer';
import { fetchLiveCommodityRates, fetchLiveFxRates } from '@/lib/fx';

/**
 * Interactive Telegram Bot Webhook (Pillar 11 — grammY / Bot API compatible)
 * Handles:
 *  - Inline button callbacks: `approve_quote:<id>` | `reject_quote:<id>`
 *  - Slash commands: `/spot` (live LME + USD/GHS FX), `/track <waybill>` (cargo status & ETA)
 */
export async function POST(req: NextRequest) {
  try {
    const update = await req.json();
    const { tablesDB, Query } = getAdminServices();

    // 1. Handle inline keyboard callback (Approve/Reject margin quote)
    if (update?.callback_query?.data) {
      const [cmd, rowId] = String(update.callback_query.data).split(':');
      const actor = update.callback_query.from?.first_name || 'Executive';
      if ((cmd === 'approve_quote' || cmd === 'reject_quote') && rowId) {
        const status = cmd === 'approve_quote' ? 'accepted' : 'rejected';
        await tablesDB
          .updateRow({
            databaseId: DATABASE_ID,
            tableId: TABLES.quotes,
            rowId,
            data: { status, approvedBy: `${actor} (Telegram)` },
          })
          .catch(() => {});
        return NextResponse.json({ ok: true, reply: `Quote ${rowId} marked ${status.toUpperCase()} by ${actor}.` });
      }
    }

    // 2. Handle /spot and /track commands
    const text = String(update?.message?.text || '').trim();
    if (text.startsWith('/spot')) {
      const [fx, metals] = await Promise.all([fetchLiveFxRates(), fetchLiveCommodityRates()]);
      const ghs = fx.find((f) => f.quoteCurrency === 'GHS');
      const alu = metals.find((m) => m.metalType === 'Aluminum');
      const cu = metals.find((m) => m.metalType === 'Copper');
      const reply = [
        `Foundary Live Desk:`,
        `• LME Aluminum: $${alu?.spotUsdPerMt}/MT ($${alu?.spotUsdPerKg}/kg)`,
        `• LME Copper: $${cu?.spotUsdPerMt}/MT ($${cu?.spotUsdPerKg}/kg)`,
        `• USD/GHS: ${ghs?.liveRate} (Effective w/ ${ghs?.bufferPct}% buffer: ${ghs?.effectiveRate})`,
      ].join('\n');
      return NextResponse.json({ ok: true, reply });
    }

    if (text.startsWith('/track')) {
      const wb = text.replace('/track', '').trim();
      const res = await tablesDB.listRows({
        databaseId: DATABASE_ID,
        tableId: TABLES.dispatches,
        queries: wb ? [Query.equal('waybillNumber', wb), Query.limit(1)] : [Query.orderDesc('$createdAt'), Query.limit(3)],
      });
      const lines = (res.rows as unknown as Array<Record<string, unknown>>).map(
        (d) => `• ${d.waybillNumber} (${d.plateNumber}) → ${d.destName} | Status: ${d.status} | ETA: ${d.etaMinutes}m`
      );
      return NextResponse.json({ ok: true, reply: lines.length ? lines.join('\n') : 'No matching waybill found.' });
    }

    return NextResponse.json({ ok: true, reply: 'Commands: /spot | /track <WAYBILL>' });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Webhook error' }, { status: 500 });
  }
}
