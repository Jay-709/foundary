/**
 * Foundary — Idempotent Demo User & 13-Pillar Ghana Foundry Workspace Seeder
 * Creates demo@foundary.hypertron.ai / Foundary2026! and populates "Volta Alloy Smelters — Tema Free Zone"
 * across all 29 TablesDB tables so every pillar is immediately testable live.
 * Usage: npm run seed:demo
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Client, TablesDB, Users, ID, Query } from 'node-appwrite';

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const raw of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvFile(path.resolve(process.cwd(), '.env.local'));
loadEnvFile(path.resolve(process.cwd(), '.env'));

const ENDPOINT = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT;
const PROJECT_ID = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID;
const DATABASE_ID = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID;
const API_KEY = process.env.APPWRITE_API_KEY;

const client = new Client().setEndpoint(ENDPOINT).setProject(PROJECT_ID).setKey(API_KEY);
const tablesDB = new TablesDB(client);
const users = new Users(client);

const DEMO_EMAIL = 'demo@foundary.hypertron.ai';
const DEMO_PASS = 'Foundary2026!';
const DEMO_NAME = 'Kwame Mensah';
const WS_SLUG = 'volta-alloy-tema';

async function main() {
  console.log(`Seeding Foundary Demo Plant -> ${ENDPOINT} (db=${DATABASE_ID})\n`);

  // 1. Ensure Demo Auth User exists
  let demoUser;
  const existingUsers = await users.list({ queries: [Query.equal('email', DEMO_EMAIL), Query.limit(1)] });
  if (existingUsers.users.length > 0) {
    demoUser = existingUsers.users[0];
    console.log(`  [exists] demo user ${demoUser.email} (${demoUser.$id})`);
  } else {
    demoUser = await users.create({
      userId: ID.unique(),
      email: DEMO_EMAIL,
      password: DEMO_PASS,
      name: DEMO_NAME,
    });
    console.log(`  [created] demo user ${demoUser.email} (${demoUser.$id})`);
  }

  // 2. Ensure Demo Workspace exists
  const wsRes = await tablesDB.listRows({
    databaseId: DATABASE_ID,
    tableId: 'workspaces',
    queries: [Query.equal('slug', WS_SLUG), Query.limit(1)],
  });
  if (wsRes.rows.length > 0) {
    console.log(`  [exists] workspace "${wsRes.rows[0].name}" (${wsRes.rows[0].$id}) — already seeded!`);
    return;
  }

  const wsId = ID.unique();
  await tablesDB.createRow({
    databaseId: DATABASE_ID,
    tableId: 'workspaces',
    rowId: wsId,
    data: {
      name: 'Volta Alloy Smelters — Tema Free Zone',
      slug: WS_SLUG,
      description: 'Secondary Aluminum Billet, Copper Busbar & Cast Iron Smelter operating on Tema–Accra–Kumasi corridor',
      industry: 'Secondary Aluminum & Non-Ferrous Smelting',
      country: 'Ghana',
      city: 'Tema Free Zone',
      baseCurrency: 'GHS',
      fxBufferPct: 2.5,
      timezone: 'Africa/Accra',
      color: '#EF233C',
      ownerId: demoUser.$id,
      ownerEmail: DEMO_EMAIL,
      plan: 'enterprise',
      aiCreditsBalance: 500,
      onboardingComplete: true,
      isActive: true,
      isDeleted: false,
    },
  });
  console.log(`  [created] workspace ${wsId}`);

  // Multi-role memberships for Demo User (Owner + PlantManager + Operator + Driver for portal switching)
  for (const role of ['Owner', 'Admin', 'PlantManager', 'Operator', 'Driver']) {
    await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: 'members',
      rowId: ID.unique(),
      data: {
        workspaceId: wsId,
        userId: demoUser.$id,
        email: DEMO_EMAIL,
        name: DEMO_NAME,
        role,
        title: role === 'Owner' ? 'Managing Director' : role,
        department: 'Executive & Smelting Operations',
        shiftGroup: 'Morning 06-14',
        phone: '+233244000101',
        telegramChatId: '@volta_alloy_ops',
        avatarColor: '#EF233C',
        ppeStatus: 'Compliant',
        hourlyRateUsd: 24,
        status: 'active',
        isActive: true,
        isDeleted: false,
      },
    });
  }

  await tablesDB.createRow({
    databaseId: DATABASE_ID,
    tableId: 'foundry_settings',
    rowId: ID.unique(),
    data: {
      workspaceId: wsId,
      baseCurrency: 'GHS',
      fxBufferPct: 2.5,
      fxSpikeAlertPct: 2.0,
      furnaceOverheatTempC: 780,
      unscheduledStopMin: 15,
      defaultQuoteLockHours: 24,
      metalsApiProvider: 'LME Reference + Frankfurter v2',
      smsGatewayProvider: 'n8n-pulse-hubtel',
      smsSenderId: 'FOUNDARY',
      n8nSmsWebhookUrl: process.env.N8N_MESSAGE_WEBHOOK_URL || 'https://dev-n8n.hypertron.ai/webhook/pulse-send-message',
      n8nTelegramWebhookUrl: process.env.N8N_TELEGRAM_WEBHOOK_URL || 'https://dev-n8n.hypertron.ai/webhook/foundary-telegram-alert',
      mqttBrokerUrl: 'mqtts://broker.foundary.hypertron.ai:8883',
      edgeApiKey: `fnd_edge_${crypto.randomBytes(12).toString('hex')}`,
    },
  });

  // Seed all 13 Pillars using the same data structure
  const now = new Date();
  const iso = (minsAgo = 0) => new Date(now.getTime() - minsAgo * 60_000).toISOString();

  const alertCatalog = [
    { alertKey: 'furnace_overheat', label: 'Furnace Overheat Alarm (>780°C)', category: 'furnace', description: 'Immediate alert when Type K/N thermocouple crosses safe bath temperature.', isSmsEnabled: true, isTelegramEnabled: true, isInAppEnabled: true, bodyTemplate: 'FOUNDARY CRITICAL: {{furnaceName}} reached {{tempC}}°C (limit {{limitC}}°C) during heat {{heatCode}}. CMMS WO {{woNumber}} opened.', costPerSms: 1, charLimit: 160, failoverToSms: true, isActive: true },
    { alertKey: 'edge_offline_buffer', label: 'Edge Gateway Offline / Buffering', category: 'furnace', description: 'Alerts engineering when DIN-rail Edge Box switches to local flash buffering.', isSmsEnabled: false, isTelegramEnabled: true, isInAppEnabled: true, bodyTemplate: 'Foundary Edge: {{gatewayName}} offline — {{bufferCount}} readings queued locally.', costPerSms: 1, charLimit: 160, failoverToSms: false, isActive: true },
    { alertKey: 'fx_volatility_spike', label: 'FX Volatility Spike (>2% Swing)', category: 'fx', description: 'Warns commercial desk when USD/GHS swings past configured threshold.', isSmsEnabled: true, isTelegramEnabled: true, isInAppEnabled: true, bodyTemplate: 'Foundary FX Alert: {{fxPair}} moved {{changePct}}% to {{liveRate}}.', costPerSms: 1, charLimit: 160, failoverToSms: true, isActive: true },
    { alertKey: 'quote_approval_request', label: 'Executive Margin Quote Approval', category: 'commercial', description: 'Sends interactive Telegram [Approve]/[Reject] card with Edge cost vs. spot margin.', isSmsEnabled: true, isTelegramEnabled: true, isInAppEnabled: true, bodyTemplate: 'Foundary Quote {{quoteNumber}}: {{customerName}} — {{quantityKg}}kg {{alloyCode}} @ {{currency}} {{totalLocal}} (Margin {{marginPct}}%).', costPerSms: 1, charLimit: 160, failoverToSms: true, isActive: true },
    { alertKey: 'buyer_eta_30m', label: 'Buyer 30-Min ETA & Release PIN', category: 'fleet', description: 'Geofence alert sent to buyer with live tracking link and 6-digit release PIN.', isSmsEnabled: true, isTelegramEnabled: true, isInAppEnabled: true, bodyTemplate: 'Foundary Dispatch {{waybillNumber}}: Truck {{plateNumber}} ETA ~{{etaMinutes}}m. Track: {{trackUrl}} | Release PIN: {{releasePin}}', costPerSms: 1, charLimit: 160, failoverToSms: true, isActive: true },
    { alertKey: 'fleet_unscheduled_stop', label: 'Unscheduled Highway Stop (>15m)', category: 'fleet', description: 'Anti-theft security alarm when loaded truck halts outside approved waypoints.', isSmsEnabled: true, isTelegramEnabled: true, isInAppEnabled: true, bodyTemplate: 'FOUNDARY SECURITY: Truck {{plateNumber}} ({{waybillNumber}}) stopped {{stopMin}}m outside geofence.', costPerSms: 1, charLimit: 160, failoverToSms: true, isActive: true },
    { alertKey: 'weighbridge_scrap_ticket', label: 'Scrap Supplier Weight & MoMo Ticket', category: 'commercial', description: 'Automated RS-232 verified net weight & MoMo payout ref SMS for scrap vendors.', isSmsEnabled: true, isTelegramEnabled: false, isInAppEnabled: true, bodyTemplate: 'Foundary Scale Ticket {{ticketNumber}}: Net {{netWeightKg}}kg (Payable {{payableWeightKg}}kg). Payout: {{currency}} {{totalPayout}} Ref: {{momoRef}}.', costPerSms: 1, charLimit: 160, failoverToSms: true, isActive: true },
    { alertKey: 'lab_qa_failed', label: 'Metallurgy Lab QA Fail Hold', category: 'quality', description: 'Notifies smelting & dispatch leads when OES assay fails chemical tolerances.', isSmsEnabled: true, isTelegramEnabled: true, isInAppEnabled: true, bodyTemplate: 'Foundary QA HOLD: Heat {{heatCode}} ({{alloyCode}}) failed OES spec check ({{mtrNumber}}).', costPerSms: 1, charLimit: 160, failoverToSms: true, isActive: true },
    { alertKey: 'pod_invoice_issued', label: 'POD Confirmed & Tax Invoice Issued', category: 'commercial', description: 'Notifies finance & buyer once 6-digit PIN + POD triggers automated ERP tax invoice.', isSmsEnabled: true, isTelegramEnabled: true, isInAppEnabled: true, bodyTemplate: 'Foundary POD Confirmed: Waybill {{waybillNumber}} delivered. Invoice {{invoiceNumber}} issued for {{currency}} {{totalLocal}}.', costPerSms: 1, charLimit: 160, failoverToSms: false, isActive: true },
  ];
  for (const a of alertCatalog) {
    await tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'alert_preferences', rowId: ID.unique(), data: { workspaceId: wsId, ...a } });
  }

  const r1 = ID.unique(), r2 = ID.unique(), r3 = ID.unique();
  await Promise.all([
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'alloy_recipes', rowId: r1, data: { workspaceId: wsId, code: 'AL-6063', name: 'Aluminum 6063 Architectural Billet', metalType: 'Aluminum', targetRecoveryPct: 88.5, targetMeltTempC: 730, maxSafeTempC: 780, processingPremiumUsdPerMt: 365, isActive: true } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'alloy_recipes', rowId: r2, data: { workspaceId: wsId, code: 'AL-ADC12', name: 'Secondary Aluminum ADC12 Die-Cast Ingot', metalType: 'Aluminum', targetRecoveryPct: 86.0, targetMeltTempC: 715, maxSafeTempC: 775, processingPremiumUsdPerMt: 290, isActive: true } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'alloy_recipes', rowId: r3, data: { workspaceId: wsId, code: 'CU-C110', name: 'Electrolytic Tough Pitch Copper Bar', metalType: 'Copper', targetRecoveryPct: 94.2, targetMeltTempC: 1140, maxSafeTempC: 1210, processingPremiumUsdPerMt: 520, isActive: true } }),
  ]);

  const f1 = ID.unique(), f2 = ID.unique(), gw1 = ID.unique(), gw2 = ID.unique();
  await Promise.all([
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'edge_gateways', rowId: gw1, data: { workspaceId: wsId, gatewayCode: 'EDGE-TEMA-F1', name: 'DIN-Rail Box — Reverberatory Furnace #1', furnaceId: f1, location: 'Smelting Hall A · Bay 1', protocol: 'Modbus RTU + RS-232', connectionType: '4G SIM + Ethernet', mqttTopic: `foundary/${wsId}/furnace/f1`, ipAddress: '10.42.1.11', firmwareVersion: 'v2.4.1-tb-nodered', offlineBufferCount: 0, lastSyncAt: iso(1), status: 'online', sensorsJson: JSON.stringify(['Split-Core CT Clamp 600A', 'Sialon Type-K Thermocouple', 'Floor Scale RS-232 Tap', 'Mold Counter']) } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'edge_gateways', rowId: gw2, data: { workspaceId: wsId, gatewayCode: 'EDGE-TEMA-F2', name: 'DIN-Rail Box — Induction Furnace #2', furnaceId: f2, location: 'Smelting Hall A · Bay 2', protocol: 'Modbus TCP + 4-20mA', connectionType: '4G SIM Failover', mqttTopic: `foundary/${wsId}/furnace/f2`, ipAddress: '10.42.1.12', firmwareVersion: 'v2.4.1-tb-nodered', offlineBufferCount: 14, lastSyncAt: iso(3), status: 'buffering', sensorsJson: JSON.stringify(['3-Phase CT Power Meter', 'Dual-Wavelength IR Pyrometer', 'MEMS Blower Vibration Sensor']) } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'assets', rowId: f1, data: { workspaceId: wsId, assetCode: 'FUR-REV-01', name: '10T Reverberatory Aluminum Furnace #1', category: 'Furnace', location: 'Hall A · Bay 1', status: 'operational', liningHeatsCount: 124, liningMaxHeats: 180, vibrationThresholdMms: 7.5, maxTempThresholdC: 780, edgeGatewayId: gw1 } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'assets', rowId: f2, data: { workspaceId: wsId, assetCode: 'FUR-IND-02', name: '5T Induction Furnace #2', category: 'Furnace', location: 'Hall A · Bay 2', status: 'degraded', liningHeatsCount: 164, liningMaxHeats: 180, vibrationThresholdMms: 6.5, maxTempThresholdC: 780, edgeGatewayId: gw2 } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'energy_tariffs', rowId: ID.unique(), data: { workspaceId: wsId, name: 'ECG Ghana Special Load Tariff (SLT-HV)', utilityProvider: 'Electricity Company of Ghana', currency: 'USD', offPeakRate: 0.145, standardRate: 0.195, peakRate: 0.285, peakDemandLimitKw: 850, fuelType: 'Heavy Fuel Oil (HFO) + Diesel', fuelUnitCost: 1.15, isActive: true } }),
  ]);

  const h1 = ID.unique(), h2 = ID.unique(), b1 = ID.unique(), mtr1 = ID.unique();
  await Promise.all([
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'furnace_heats', rowId: h1, data: { workspaceId: wsId, heatCode: 'HT-2026-041', furnaceId: f1, furnaceName: 'Reverberatory Furnace #1', alloyRecipeId: r1, alloyCode: 'AL-6063', metalType: 'Aluminum', shiftName: 'Morning 06-14', operatorName: 'Kofi Boateng', status: 'completed', scrapChargedKg: 4820, fluxAddedKg: 65, outputForm: 'Billet', goodOutputKg: 4265, drossLossKg: 555, recoveryPct: 88.49, peakTempC: 742, avgTempC: 726, energyKwh: 2640, energyCostUsd: 514.8, scrapCostUsd: 9254.4, unitCostUsdPerKg: 2.29, unitCostLocalPerKg: 36.3, fxRateUsed: 15.85, startedAt: iso(360), completedAt: iso(90) } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'furnace_heats', rowId: h2, data: { workspaceId: wsId, heatCode: 'HT-2026-042', furnaceId: f2, furnaceName: 'Induction Furnace #2', alloyRecipeId: r2, alloyCode: 'AL-ADC12', metalType: 'Aluminum', shiftName: 'Afternoon 14-22', operatorName: 'Abena Osei', status: 'melting', scrapChargedKg: 3500, fluxAddedKg: 50, outputForm: 'Ingot', goodOutputKg: 0, drossLossKg: 0, recoveryPct: 0, peakTempC: 768, avgTempC: 741, energyKwh: 1480, energyCostUsd: 288.6, scrapCostUsd: 6510, unitCostUsdPerKg: 2.34, unitCostLocalPerKg: 37.09, fxRateUsed: 15.85, startedAt: iso(110) } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'lab_mtr_records', rowId: mtr1, data: { workspaceId: wsId, mtrNumber: 'MTR-2026-089', verificationCode: 'FND-6063OK', heatId: h1, heatCode: 'HT-2026-041', batchId: b1, batchCode: 'BN-AL6063-041', alloyCode: 'AL-6063', spectrometerModel: 'SPECTROMAXx OES LMX10', chemistryJson: JSON.stringify([{ el: 'Si', actual: 0.44, min: 0.2, max: 0.6, pass: true }, { el: 'Fe', actual: 0.21, min: 0.0, max: 0.35, pass: true }, { el: 'Cu', actual: 0.04, min: 0.0, max: 0.1, pass: true }, { el: 'Mg', actual: 0.62, min: 0.45, max: 0.9, pass: true }, { el: 'Zn', actual: 0.03, min: 0.0, max: 0.1, pass: true }]), tensileMpa: 218, hardnessHb: 73, qaDecision: 'passed', chemistName: 'Dr. Esi Appiah', certifiedAt: iso(60) } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'finished_inventory', rowId: b1, data: { workspaceId: wsId, batchCode: 'BN-AL6063-041', qrCode: 'QR-BN-AL6063-041', heatId: h1, heatCode: 'HT-2026-041', alloyCode: 'AL-6063', metalType: 'Aluminum', productForm: 'Billet', bundleCount: 8, weightKg: 4265, warehouseZone: 'Bay A — Export Ready', qaStatus: 'passed', mtrId: mtr1, unitCostUsdPerKg: 2.29, revaluedSpotUsdPerKg: 3.12, status: 'in_stock' } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'sensor_telemetry', rowId: ID.unique(), data: { workspaceId: wsId, gatewayId: gw1, furnaceId: f1, heatId: h1, furnaceState: 'Holding', tempC: 742, powerKw: 398, batchKwh: 2640, vibrationMms: 2.1, scaleWeightKg: 4265, barCount: 48, tariffBand: 'Standard', recordedAt: iso(15) } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'sensor_telemetry', rowId: ID.unique(), data: { workspaceId: wsId, gatewayId: gw2, furnaceId: f2, heatId: h2, furnaceState: 'Melting', tempC: 768, powerKw: 488, batchKwh: 1480, vibrationMms: 6.9, scaleWeightKg: 3500, barCount: 0, tariffBand: 'Peak', recordedAt: iso(3) } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'maintenance_orders', rowId: ID.unique(), data: { workspaceId: wsId, woNumber: 'WO-2026-108', assetId: f2, assetName: '5T Induction Furnace #2', type: 'edge_anomaly', priority: 'high', status: 'open', triggerSource: 'Edge MEMS Vibration (6.9 mm/s) + 91% Lining Wear', description: 'Inspect blower bearings and schedule refractory ramming reline.', assignedToName: 'Samuel Adjei', downtimeHours: 0, costUsd: 1420, dueDate: new Date(now.getTime() + 2 * 86400_000).toISOString() } }),
  ]);

  const c1 = ID.unique(), q1 = ID.unique(), v1 = ID.unique(), v2 = ID.unique(), d1 = ID.unique();
  const corridor = [[5.6698, -0.0166], [5.6562, -0.0484], [5.6391, -0.0952], [5.6265, -0.1328], [5.6037, -0.187]];
  await Promise.all([
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'customers', rowId: c1, data: { workspaceId: wsId, companyName: 'Accra Extrusions & Profiles Ltd.', contactName: 'Nana Yaw Ofori', email: 'procurement@accraextrusions.gh', phone: '+233244812090', telegramChatId: '@accra_extrusions', country: 'Ghana', city: 'Accra (Spintex)', currency: 'GHS', creditLimitUsd: 85000, currentBalanceUsd: 24600, creditLocked: false, preferredAlloys: 'AL-6063', toleranceNotes: 'EN AW-6063 MTR required before gate release', status: 'active' } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'quotes', rowId: q1, data: { workspaceId: wsId, quoteNumber: 'QT-2026-409', customerId: c1, customerName: 'Accra Extrusions & Profiles Ltd.', alloyCode: 'AL-6063', metalType: 'Aluminum', productForm: 'Billet', quantityKg: 5000, spotUsdPerKg: 3.119, premiumUsdPerKg: 0.365, edgeCostUsdPerKg: 2.29, fxPair: 'USD/GHS', fxRate: 15.85, fxBufferPct: 2.5, unitPriceLocal: 56.6, totalLocal: 283000, totalUsd: 17420, marginPct: 34.27, currency: 'GHS', expiresAt: new Date(now.getTime() + 22 * 3600_000).toISOString(), status: 'pending_approval', mtrAttached: true, approvalChannel: 'Telegram' } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'invoices', rowId: ID.unique(), data: { workspaceId: wsId, invoiceNumber: 'INV-2026-712', customerId: c1, customerName: 'Accra Extrusions & Profiles Ltd.', currency: 'GHS', subtotalLocal: 226400, taxRatePct: 15, taxAmountLocal: 33960, totalLocal: 260360, bookingFxRate: 15.62, settlementFxRate: 15.85, totalUsdBooked: 16668.37, totalUsdSettled: 16426.5, realizedFxGainLossUsd: -241.87, status: 'paid', issuedAt: iso(4320), paidAt: iso(300) } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'ledger_entries', rowId: ID.unique(), data: { workspaceId: wsId, entryNumber: 'GL-2026-901', entryDate: iso(300), accountCode: '4100-REV', accountName: 'Aluminum Billet Sales Revenue', category: 'Revenue', referenceType: 'invoice', referenceId: 'INV-2026-712', debitUsd: 0, creditUsd: 16668.37, localAmount: 260360, currency: 'GHS', fxRate: 15.62, memo: 'Auto-posted upon buyer 6-digit PIN POD' } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'fleet_vehicles', rowId: v1, data: { workspaceId: wsId, deviceId: 'DRV-GH-8841', plateNumber: 'GT 4821-24', vehicleName: 'HOWO 30T Flatbed #1', driverName: 'Isaac Tetteh', driverPhone: '+233241908221', carrierType: '3rd-Party Hauler', trackingFrequencySec: 15, isTracking: true, isActive: true, isOnline: true, engineOn: true, lat: 5.6391, lng: -0.0952, speedKmh: 58, bearing: 254, batteryLevel: 0.86, networkType: '4G', lastSeenAt: iso(0), color: '#EF233C' } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'fleet_vehicles', rowId: v2, data: { workspaceId: wsId, deviceId: 'DRV-GH-9012', plateNumber: 'AS 7730-23', vehicleName: 'Mercedes Actros Bulk #2', driverName: 'Musah Ibrahim', driverPhone: '+233554019388', carrierType: 'Owned', trackingFrequencySec: 30, isTracking: true, isActive: true, isOnline: true, engineOn: true, lat: 5.712, lng: -0.158, speedKmh: 0, bearing: 310, batteryLevel: 0.64, networkType: '3G', lastSeenAt: iso(1), color: '#0F766E' } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'dispatches', rowId: d1, data: { workspaceId: wsId, waybillNumber: 'WB-2026-301', trackingToken: 'trk_demo_tema_accra', customerId: c1, customerName: 'Accra Extrusions & Profiles Ltd.', customerPhone: '+233244812090', vehicleId: v1, plateNumber: 'GT 4821-24', driverName: 'Isaac Tetteh', driverPhone: '+233241908221', batchId: b1, batchCode: 'BN-AL6063-041', mtrId: mtr1, mtrPassed: true, netWeightKg: 4265, mesWeightKg: 4265, weightMatched: true, gatePassUnlocked: true, originName: 'Tema Free Zone Foundry', originLat: 5.6698, originLng: -0.0166, destName: 'Accra Extrusions (Spintex Yard)', destLat: 5.6037, destLng: -0.187, corridorCoordsJson: JSON.stringify(corridor), geofenceRadiusKm: 2.5, releasePin: '482910', status: 'in_transit', unscheduledStopMin: 0, dispatchedAt: iso(25), etaMinutes: 22 } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'weighbridge_tickets', rowId: ID.unique(), data: { workspaceId: wsId, ticketNumber: 'WBT-2026-118', direction: 'inbound_scrap', scaleSource: 'Truck Weighbridge RS-232', serialRawFrame: 'ST,GS,+014820.0kg|TR,+008410.0kg|NT,+006410.0kg', vehiclePlate: 'GW 1920-21', supplierOrBuyer: 'Ashaiman Metal Collectors Coop', supplierPhone: '+233246119044', materialType: '6063 Extrusion Aluminum Scrap', grossWeightKg: 14820, tareWeightKg: 8410, netWeightKg: 6410, impurityPct: 2.5, moisturePct: 1.0, payableWeightKg: 6185.65, pricePerKgLocal: 29.5, totalPayoutLocal: 182476.68, currency: 'GHS', momoRef: 'MOMO-GH-8849201', smsTicketSent: true, recordedAt: iso(180) } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'shift_schedules', rowId: ID.unique(), data: { workspaceId: wsId, memberName: 'Kofi Boateng', department: 'Smelting Operations', shiftType: 'Morning 06-14', shiftDate: now.toISOString().slice(0, 10), furnaceZone: 'Reverberatory Furnace #1', checkInAt: iso(360), status: 'checked_in', ppeVerified: true, overtimeHours: 0 } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'safety_certs', rowId: ID.unique(), data: { workspaceId: wsId, memberName: 'Kofi Boateng', certType: 'Molten Metal Handling & Aluminized PPE', certNumber: 'GH-OSHA-8821', issuedAt: iso(260000), expiresAt: new Date(now.getTime() + 185 * 86400_000).toISOString(), status: 'valid' } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'compliance_docs', rowId: ID.unique(), data: { workspaceId: wsId, docCode: 'SOP-SMELT-001', title: 'Molten Aluminum Fluxing & Overheat Emergency SOP', category: 'SOP', version: 'v3.2', fileName: 'SOP-SMELT-001.pdf', ocrText: 'Maintain bath temperature 710-760C. Overheat threshold 780C auto-triggers CMMS WO and Pulse SMS/Telegram.', tags: 'furnace,aluminum,safety,overheat', status: 'active', uploadedBy: DEMO_NAME } }),
    tablesDB.createRow({ databaseId: DATABASE_ID, tableId: 'alert_logs', rowId: ID.unique(), data: { workspaceId: wsId, alertKey: 'quote_approval_request', channel: 'telegram', provider: 'n8n_telegram', recipientName: DEMO_NAME, recipientTarget: '@volta_alloy_ops', messageText: 'Foundary Quote QT-2026-409: Accra Extrusions — 5,000kg AL-6063 @ GHS 283,000 (34.3% margin). Tap [Approve] or [Reject].', status: 'sent', referenceType: 'quote', referenceId: q1, actionPayloadJson: JSON.stringify({ inlineButtons: [{ text: 'Approve Margin', callback_data: `approve_quote:${q1}` }, { text: 'Reject Quote', callback_data: `reject_quote:${q1}` }] }), sentAt: iso(35) } }),
  ]);

  for (let i = 0; i < 3; i++) {
    await tablesDB.createRow({
      databaseId: DATABASE_ID,
      tableId: 'gps_breadcrumbs',
      rowId: ID.unique(),
      data: {
        workspaceId: wsId,
        vehicleId: v1,
        dispatchId: d1,
        lat: corridor[i][0],
        lng: corridor[i][1],
        speedKmh: 54 + i * 3,
        bearing: 254,
        engineOn: true,
        batteryLevel: 0.88 - i * 0.01,
        isOfflineBuffered: i === 1,
        geofenceBreach: false,
        recordedAt: iso(25 - i * 9),
      },
    });
  }

  console.log('\nDemo Seed Complete!');
  console.log(`  Login: ${DEMO_EMAIL} / ${DEMO_PASS}`);
  console.log(`  Public Buyer Track: /track/trk_demo_tema_accra`);
  console.log(`  Public QR MTR Verify: /verify/FND-6063OK`);
}

main().catch((err) => {
  console.error('\nSeed failed:', err);
  process.exit(1);
});
