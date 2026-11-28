/**
 * Foundary (foundary.hypertron.ai) — Idempotent Appwrite TablesDB Schema & Storage Bootstrap
 * Target: Appwrite 2.7.2+ TablesDB + Storage
 * Project: 6b0a9347000e30409e5a | DB: 6b0a93610010f7c648df
 * Usage:  npm run schema:setup
 */
import fs from 'node:fs';
import path from 'node:path';
import { Client, TablesDB, Storage, Permission, Role, TablesDBIndexType, Query } from 'node-appwrite';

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

if (!ENDPOINT || !PROJECT_ID || !DATABASE_ID || !API_KEY) {
  console.error('Missing required Appwrite environment variables in .env.local');
  process.exit(1);
}

const client = new Client().setEndpoint(ENDPOINT).setProject(PROJECT_ID).setKey(API_KEY);
const tablesDB = new TablesDB(client);
const storage = new Storage(client);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const USERS_PERMS = [
  Permission.create(Role.users()),
  Permission.read(Role.users()),
  Permission.update(Role.users()),
  Permission.delete(Role.users()),
];

const vc = (key, size = 255, required = false, xdefault = undefined) => ({ kind: 'varchar', key, size, required, xdefault });
const txt = (key, required = false, xdefault = undefined) => ({ kind: 'text', key, required, xdefault });
const intCol = (key, required = false, xdefault = undefined) => ({ kind: 'integer', key, required, xdefault });
const fltCol = (key, required = false, xdefault = undefined) => ({ kind: 'float', key, required, xdefault });
const boolCol = (key, required = false, xdefault = undefined) => ({ kind: 'boolean', key, required, xdefault });
const dtCol = (key, required = false, xdefault = undefined) => ({ kind: 'datetime', key, required, xdefault });

const BUCKETS = [
  { id: 'foundry_docs', name: 'Foundry Compliance & MTR Docs', maximumFileSize: 50 * 1024 * 1024 },
  { id: 'dispatch_media', name: 'Dispatch Seal & POD Media', maximumFileSize: 25 * 1024 * 1024 },
  { id: 'avatars', name: 'Workspace & User Avatars', maximumFileSize: 10 * 1024 * 1024 },
];

const TABLES = [
  // ── CORE PLATFORM & TENANCY (Pulse Pattern — 5 tables)
  {
    id: 'workspaces',
    name: 'Workspaces',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('name', 255, true),
      vc('slug', 255, true),
      txt('description'),
      vc('industry', 120, false, 'Secondary Aluminum & Iron Smelting'),
      vc('country', 120, false, 'Ghana'),
      vc('city', 120, false, 'Tema'),
      vc('baseCurrency', 16, false, 'GHS'),
      fltCol('fxBufferPct', false, 2.5),
      vc('timezone', 120, false, 'Africa/Accra'),
      vc('logo', 500),
      vc('color', 40, false, '#EF233C'),
      vc('ownerId', 255, true),
      vc('ownerEmail', 255, true),
      vc('plan', 60, false, 'enterprise'),
      fltCol('aiCreditsBalance', false, 500),
      boolCol('onboardingComplete', false, false),
      boolCol('isActive', false, true),
      boolCol('isDeleted', false, false),
    ],
    indexes: [
      { key: 'idx_ws_owner', type: 'key', columns: ['ownerId'] },
      { key: 'idx_ws_slug', type: 'unique', columns: ['slug'] },
    ],
  },
  {
    id: 'members',
    name: 'Members',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('userId', 255, true),
      vc('email', 255, true),
      vc('name', 255, true),
      vc('role', 60, true), // Owner | Admin | PlantManager | Operator | Driver
      vc('title', 160),
      vc('department', 120),
      vc('shiftGroup', 60),
      vc('phone', 40),
      vc('telegramChatId', 80),
      vc('avatarColor', 40),
      vc('ppeStatus', 40, false, 'Compliant'),
      dtCol('safetyCertExpiry'),
      fltCol('hourlyRateUsd', false, 8.5),
      vc('status', 40, false, 'active'),
      boolCol('isActive', false, true),
      boolCol('isDeleted', false, false),
    ],
    indexes: [
      { key: 'idx_mem_ws', type: 'key', columns: ['workspaceId'] },
      { key: 'idx_mem_user', type: 'key', columns: ['userId'] },
      { key: 'idx_mem_email', type: 'key', columns: ['email'] },
    ],
  },
  {
    id: 'teams',
    name: 'Teams',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('name', 255, true),
      vc('department', 120),
      vc('shiftPattern', 80, false, '3-Shift 24/7'),
      vc('color', 40, false, '#EF233C'),
      vc('leadMemberId', 255),
      boolCol('isDeleted', false, false),
    ],
    indexes: [{ key: 'idx_team_ws', type: 'key', columns: ['workspaceId'] }],
  },
  {
    id: 'foundry_settings',
    name: 'Foundry Settings',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('baseCurrency', 16, false, 'GHS'),
      fltCol('fxBufferPct', false, 2.5),
      fltCol('fxSpikeAlertPct', false, 2.0),
      fltCol('furnaceOverheatTempC', false, 780),
      intCol('unscheduledStopMin', false, 15),
      intCol('defaultQuoteLockHours', false, 24),
      vc('metalsApiProvider', 80, false, 'LME Reference + Frankfurter v2'),
      vc('metalsApiKey', 255),
      vc('telegramBotToken', 255),
      vc('telegramDefaultChatId', 120),
      vc('smsGatewayProvider', 60, false, 'n8n-pulse-hubtel'),
      vc('smsSenderId', 40, false, 'FOUNDARY'),
      vc('n8nSmsWebhookUrl', 500),
      vc('n8nTelegramWebhookUrl', 500),
      vc('mqttBrokerUrl', 255, false, 'mqtts://broker.foundary.hypertron.ai:8883'),
      vc('edgeApiKey', 255),
    ],
    indexes: [{ key: 'idx_fset_ws', type: 'unique', columns: ['workspaceId'] }],
  },
  {
    id: 'notifications',
    name: 'Notifications',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('recipientUserId', 255, true),
      vc('type', 80, true),
      vc('severity', 30, false, 'info'), // info | warning | critical
      vc('title', 255, true),
      txt('message', true),
      vc('link', 255),
      boolCol('isRead', false, false),
      vc('actorName', 160),
      txt('metaJson'),
    ],
    indexes: [
      { key: 'idx_notif_ws', type: 'key', columns: ['workspaceId'] },
      { key: 'idx_notif_user', type: 'key', columns: ['recipientUserId'] },
    ],
  },

  // ── PILLAR 1: PLANT SMELTING OPERATIONS (MES CORE — 3 tables)
  {
    id: 'alloy_recipes',
    name: 'Alloy Recipes',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('code', 60, true),
      vc('name', 255, true),
      vc('metalType', 60, true), // Aluminum | Iron | Copper | Zinc | Brass
      fltCol('targetRecoveryPct', false, 88),
      fltCol('targetMeltTempC', false, 720),
      fltCol('maxSafeTempC', false, 780),
      fltCol('processingPremiumUsdPerMt', false, 340),
      txt('specMinMaxJson'),
      txt('componentsJson'),
      boolCol('isActive', false, true),
    ],
    indexes: [
      { key: 'idx_rec_ws', type: 'key', columns: ['workspaceId'] },
      { key: 'idx_rec_code', type: 'key', columns: ['workspaceId', 'code'] },
    ],
  },
  {
    id: 'furnace_heats',
    name: 'Furnace Heats',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('heatCode', 80, true),
      vc('furnaceId', 255),
      vc('furnaceName', 160, true),
      vc('alloyRecipeId', 255),
      vc('alloyCode', 60, true),
      vc('metalType', 60, true),
      vc('shiftName', 60),
      vc('operatorName', 160),
      vc('status', 40, false, 'charging'), // charging | melting | refining | pouring | completed | aborted
      fltCol('scrapChargedKg', false, 0),
      fltCol('fluxAddedKg', false, 0),
      vc('outputForm', 40, false, 'Ingot'), // Ingot | Bar | Billet | Nugget
      fltCol('goodOutputKg', false, 0),
      fltCol('drossLossKg', false, 0),
      fltCol('recoveryPct', false, 0),
      fltCol('peakTempC', false, 0),
      fltCol('avgTempC', false, 0),
      fltCol('energyKwh', false, 0),
      fltCol('energyCostUsd', false, 0),
      fltCol('scrapCostUsd', false, 0),
      fltCol('unitCostUsdPerKg', false, 0),
      fltCol('unitCostLocalPerKg', false, 0),
      fltCol('fxRateUsed', false, 15.8),
      dtCol('startedAt'),
      dtCol('completedAt'),
      txt('notes'),
    ],
    indexes: [
      { key: 'idx_heat_ws', type: 'key', columns: ['workspaceId'] },
      { key: 'idx_heat_code', type: 'key', columns: ['workspaceId', 'heatCode'] },
      { key: 'idx_heat_status', type: 'key', columns: ['workspaceId', 'status'] },
    ],
  },
  {
    id: 'finished_inventory',
    name: 'Finished Inventory',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('batchCode', 80, true),
      vc('qrCode', 120, true),
      vc('heatId', 255),
      vc('heatCode', 80),
      vc('alloyCode', 60, true),
      vc('metalType', 60, true),
      vc('productForm', 40, true), // Ingot | Bar | Billet | Nugget
      intCol('bundleCount', false, 1),
      fltCol('weightKg', false, 0),
      vc('warehouseZone', 80, false, 'Bay A — Export'),
      vc('qaStatus', 40, false, 'pending'), // pending | passed | quarantined
      vc('mtrId', 255),
      fltCol('unitCostUsdPerKg', false, 0),
      fltCol('revaluedSpotUsdPerKg', false, 0),
      vc('status', 40, false, 'in_stock'), // in_stock | reserved | dispatched
    ],
    indexes: [
      { key: 'idx_inv_ws', type: 'key', columns: ['workspaceId'] },
      { key: 'idx_inv_batch', type: 'key', columns: ['workspaceId', 'batchCode'] },
    ],
  },

  // ── PILLAR 2 & 5: INDUSTRIAL EDGE GATEWAY, RETROFIT IOT & EMS (3 tables)
  {
    id: 'edge_gateways',
    name: 'Edge Gateways',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('gatewayCode', 80, true),
      vc('name', 200, true),
      vc('furnaceId', 255),
      vc('location', 160),
      vc('protocol', 60, false, 'Modbus RTU + RS-232'),
      vc('connectionType', 40, false, '4G SIM + Ethernet'),
      vc('mqttTopic', 200),
      vc('ipAddress', 60),
      vc('firmwareVersion', 60, false, 'v2.4.1-tb-nodered'),
      intCol('offlineBufferCount', false, 0),
      dtCol('lastSyncAt'),
      vc('status', 40, false, 'online'), // online | buffering | offline
      txt('sensorsJson'),
      txt('configJson'),
    ],
    indexes: [{ key: 'idx_eg_ws', type: 'key', columns: ['workspaceId'] }],
  },
  {
    id: 'sensor_telemetry',
    name: 'Sensor Telemetry',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('gatewayId', 255, true),
      vc('furnaceId', 255),
      vc('heatId', 255),
      vc('furnaceState', 40, false, 'Melting'), // Idle | Charging | Melting | Holding | Overheat
      fltCol('tempC', false, 0),
      fltCol('powerKw', false, 0),
      fltCol('batchKwh', false, 0),
      fltCol('vibrationMms', false, 0),
      fltCol('scaleWeightKg', false, 0),
      intCol('barCount', false, 0),
      vc('tariffBand', 40, false, 'Standard'), // Off-Peak | Standard | Peak
      dtCol('recordedAt'),
    ],
    indexes: [
      { key: 'idx_stel_ws', type: 'key', columns: ['workspaceId'] },
      { key: 'idx_stel_gw', type: 'key', columns: ['gatewayId'] },
    ],
  },
  {
    id: 'energy_tariffs',
    name: 'Energy Tariffs',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('name', 200, true),
      vc('utilityProvider', 160, false, 'ECG Ghana Industrial'),
      vc('currency', 16, false, 'USD'),
      fltCol('offPeakRate', false, 0.14),
      fltCol('standardRate', false, 0.19),
      fltCol('peakRate', false, 0.28),
      fltCol('peakDemandLimitKw', false, 850),
      vc('fuelType', 60, false, 'Diesel / Heavy Fuel Oil'),
      fltCol('fuelUnitCost', false, 1.18),
      boolCol('isActive', false, true),
    ],
    indexes: [{ key: 'idx_et_ws', type: 'key', columns: ['workspaceId'] }],
  },

  // ── PILLAR 3: COMMODITY MARKET INTELLIGENCE & FX PRICING (2 tables)
  {
    id: 'commodity_rates',
    name: 'Commodity Rates',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('metalType', 60, true),
      vc('symbol', 30, true),
      vc('exchange', 60, false, 'LME'),
      fltCol('spotUsdPerMt', false, 0),
      fltCol('spotUsdPerKg', false, 0),
      fltCol('change24hPct', false, 0),
      vc('source', 80, false, 'LME Cash Benchmark'),
      dtCol('recordedAt'),
    ],
    indexes: [{ key: 'idx_cr_ws', type: 'key', columns: ['workspaceId'] }],
  },
  {
    id: 'fx_rates',
    name: 'FX Rates',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('baseCurrency', 16, false, 'USD'),
      vc('quoteCurrency', 16, true),
      fltCol('liveRate', false, 1),
      fltCol('bufferPct', false, 2.5),
      fltCol('effectiveRate', false, 1),
      fltCol('change24hPct', false, 0),
      boolCol('spikeAlertTriggered', false, false),
      vc('source', 80, false, 'Frankfurter v2'),
      dtCol('recordedAt'),
    ],
    indexes: [{ key: 'idx_fx_ws', type: 'key', columns: ['workspaceId'] }],
  },

  // ── PILLAR 4: ASSET MAINTENANCE — CMMS (2 tables)
  {
    id: 'assets',
    name: 'Assets',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('assetCode', 60, true),
      vc('name', 200, true),
      vc('category', 60, true), // Furnace | Crane | Mold | Blower | Weighbridge | Spectrometer
      vc('location', 160),
      vc('status', 40, false, 'operational'), // operational | degraded | maintenance | offline
      intCol('liningHeatsCount', false, 0),
      intCol('liningMaxHeats', false, 180),
      dtCol('lastServiceAt'),
      dtCol('nextServiceDue'),
      fltCol('vibrationThresholdMms', false, 7.5),
      fltCol('maxTempThresholdC', false, 780),
      vc('edgeGatewayId', 255),
    ],
    indexes: [{ key: 'idx_ast_ws', type: 'key', columns: ['workspaceId'] }],
  },
  {
    id: 'maintenance_orders',
    name: 'Maintenance Orders',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('woNumber', 60, true),
      vc('assetId', 255),
      vc('assetName', 200, true),
      vc('type', 40, false, 'preventive'), // preventive | breakdown | edge_anomaly | refractory_reline
      vc('priority', 30, false, 'medium'), // critical | high | medium | low
      vc('status', 40, false, 'open'), // open | in_progress | waiting_parts | completed
      vc('triggerSource', 80, false, 'Manual'),
      txt('description'),
      vc('assignedToName', 160),
      fltCol('downtimeHours', false, 0),
      txt('partsUsedJson'),
      fltCol('costUsd', false, 0),
      dtCol('dueDate'),
      dtCol('completedAt'),
    ],
    indexes: [
      { key: 'idx_mo_ws', type: 'key', columns: ['workspaceId'] },
      { key: 'idx_mo_status', type: 'key', columns: ['workspaceId', 'status'] },
    ],
  },

  // ── PILLAR 6 & 8: CRM & MULTI-CURRENCY ERP (4 tables)
  {
    id: 'customers',
    name: 'Customers',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('companyName', 255, true),
      vc('contactName', 160),
      vc('email', 255),
      vc('phone', 40),
      vc('telegramChatId', 80),
      vc('country', 100, false, 'Ghana'),
      vc('city', 100, false, 'Accra'),
      vc('currency', 16, false, 'GHS'),
      fltCol('creditLimitUsd', false, 50000),
      fltCol('currentBalanceUsd', false, 0),
      boolCol('creditLocked', false, false),
      vc('preferredAlloys', 255),
      txt('toleranceNotes'),
      vc('status', 40, false, 'active'),
    ],
    indexes: [{ key: 'idx_cust_ws', type: 'key', columns: ['workspaceId'] }],
  },
  {
    id: 'quotes',
    name: 'Quotes',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('quoteNumber', 60, true),
      vc('customerId', 255),
      vc('customerName', 255, true),
      vc('alloyCode', 60, true),
      vc('metalType', 60, true),
      vc('productForm', 40, false, 'Bar'),
      fltCol('quantityKg', false, 1000),
      fltCol('spotUsdPerKg', false, 0),
      fltCol('premiumUsdPerKg', false, 0),
      fltCol('edgeCostUsdPerKg', false, 0),
      vc('fxPair', 20, false, 'USD/GHS'),
      fltCol('fxRate', false, 15.8),
      fltCol('fxBufferPct', false, 2.5),
      fltCol('unitPriceLocal', false, 0),
      fltCol('totalLocal', false, 0),
      fltCol('totalUsd', false, 0),
      fltCol('marginPct', false, 0),
      vc('currency', 16, false, 'GHS'),
      dtCol('expiresAt'),
      vc('status', 40, false, 'pending_approval'), // draft | pending_approval | sent | accepted | expired | rejected
      boolCol('mtrAttached', false, true),
      vc('approvalChannel', 40, false, 'Telegram'),
      vc('approvedBy', 160),
    ],
    indexes: [
      { key: 'idx_qt_ws', type: 'key', columns: ['workspaceId'] },
      { key: 'idx_qt_status', type: 'key', columns: ['workspaceId', 'status'] },
    ],
  },
  {
    id: 'invoices',
    name: 'Invoices',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('invoiceNumber', 60, true),
      vc('customerId', 255),
      vc('customerName', 255, true),
      vc('dispatchId', 255),
      vc('quoteId', 255),
      vc('currency', 16, false, 'GHS'),
      fltCol('subtotalLocal', false, 0),
      fltCol('taxRatePct', false, 15),
      fltCol('taxAmountLocal', false, 0),
      fltCol('totalLocal', false, 0),
      fltCol('bookingFxRate', false, 15.8),
      fltCol('settlementFxRate', false, 15.8),
      fltCol('totalUsdBooked', false, 0),
      fltCol('totalUsdSettled', false, 0),
      fltCol('realizedFxGainLossUsd', false, 0),
      vc('status', 40, false, 'issued'), // draft | issued | paid | overdue
      dtCol('issuedAt'),
      dtCol('dueDate'),
      dtCol('paidAt'),
    ],
    indexes: [{ key: 'idx_inv2_ws', type: 'key', columns: ['workspaceId'] }],
  },
  {
    id: 'ledger_entries',
    name: 'Ledger Entries',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('entryNumber', 60, true),
      dtCol('entryDate'),
      vc('accountCode', 40, true),
      vc('accountName', 160, true),
      vc('category', 60, true), // Revenue | Scrap Procurement | Energy COGS | FX Gain/Loss | Inventory Revaluation | Tax
      vc('referenceType', 60),
      vc('referenceId', 255),
      fltCol('debitUsd', false, 0),
      fltCol('creditUsd', false, 0),
      fltCol('localAmount', false, 0),
      vc('currency', 16, false, 'GHS'),
      fltCol('fxRate', false, 15.8),
      txt('memo'),
    ],
    indexes: [{ key: 'idx_gl_ws', type: 'key', columns: ['workspaceId'] }],
  },

  // ── PILLAR 7: CONTENT & COMPLIANCE MANAGEMENT — CMS (1 table)
  {
    id: 'compliance_docs',
    name: 'Compliance Docs',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('docCode', 60, true),
      vc('title', 255, true),
      vc('category', 60, true), // SOP | MSDS | Safety Inspection | Emissions Report | ISO Certificate | Regulatory Audit
      vc('version', 30, false, 'v1.0'),
      vc('fileId', 255),
      vc('fileName', 255),
      txt('ocrText'),
      vc('tags', 255),
      dtCol('expiresAt'),
      vc('status', 40, false, 'active'), // active | review_due | expired | archived
      vc('uploadedBy', 160),
    ],
    indexes: [{ key: 'idx_cdoc_ws', type: 'key', columns: ['workspaceId'] }],
  },

  // ── PILLAR 9: EMPLOYEE MANAGEMENT — HRMS (2 tables)
  {
    id: 'shift_schedules',
    name: 'Shift Schedules',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('memberId', 255),
      vc('memberName', 160, true),
      vc('department', 120),
      vc('shiftType', 60, true), // Morning 06-14 | Afternoon 14-22 | Night 22-06
      vc('shiftDate', 20, true),
      vc('furnaceZone', 120),
      dtCol('checkInAt'),
      dtCol('checkOutAt'),
      vc('status', 40, false, 'scheduled'), // scheduled | checked_in | completed | absent | leave
      boolCol('ppeVerified', false, true),
      fltCol('overtimeHours', false, 0),
    ],
    indexes: [{ key: 'idx_shf_ws', type: 'key', columns: ['workspaceId'] }],
  },
  {
    id: 'safety_certs',
    name: 'Safety Certs',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('memberId', 255),
      vc('memberName', 160, true),
      vc('certType', 120, true),
      vc('certNumber', 80, true),
      dtCol('issuedAt'),
      dtCol('expiresAt'),
      txt('ppeIssuedJson'),
      vc('status', 40, false, 'valid'), // valid | expiring_soon | expired
    ],
    indexes: [{ key: 'idx_sc_ws', type: 'key', columns: ['workspaceId'] }],
  },

  // ── PILLAR 10: FLEET, DISPATCH & CARGO TELEMETRY — PULSE DEVICES ENGINE (3 tables)
  {
    id: 'fleet_vehicles',
    name: 'Fleet Vehicles',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('deviceId', 80, true),
      vc('plateNumber', 40, true),
      vc('vehicleName', 160, true),
      vc('driverName', 160),
      vc('driverPhone', 40),
      vc('carrierType', 40, false, '3rd-Party Hauler'), // Owned | 3rd-Party Hauler
      intCol('trackingFrequencySec', false, 30),
      boolCol('isTracking', false, true),
      boolCol('isActive', false, true),
      boolCol('isOnline', false, true),
      boolCol('engineOn', false, true),
      fltCol('lat', false, 5.6698),
      fltCol('lng', false, -0.0166),
      fltCol('speedKmh', false, 0),
      fltCol('bearing', false, 0),
      fltCol('batteryLevel', false, 0.85),
      vc('networkType', 30, false, '4G'),
      dtCol('lastSeenAt'),
      vc('color', 30, false, '#EF233C'),
    ],
    indexes: [{ key: 'idx_fv_ws', type: 'key', columns: ['workspaceId'] }],
  },
  {
    id: 'dispatches',
    name: 'Dispatches',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('waybillNumber', 60, true),
      vc('trackingToken', 80, true),
      vc('customerId', 255),
      vc('customerName', 255, true),
      vc('customerPhone', 40),
      vc('vehicleId', 255),
      vc('plateNumber', 40),
      vc('driverName', 160),
      vc('driverPhone', 40),
      vc('batchId', 255),
      vc('batchCode', 80),
      vc('mtrId', 255),
      boolCol('mtrPassed', false, false),
      vc('weighbridgeTicketId', 255),
      fltCol('netWeightKg', false, 0),
      fltCol('mesWeightKg', false, 0),
      boolCol('weightMatched', false, false),
      boolCol('gatePassUnlocked', false, false),
      vc('originName', 160, false, 'Tema Free Zones Foundry'),
      fltCol('originLat', false, 5.6698),
      fltCol('originLng', false, -0.0166),
      vc('destName', 160, true),
      fltCol('destLat', false, 5.6037),
      fltCol('destLng', false, -0.187),
      txt('corridorCoordsJson'),
      fltCol('geofenceRadiusKm', false, 2.5),
      vc('releasePin', 16, true),
      vc('status', 40, false, 'qa_hold'), // qa_hold | gate_ready | in_transit | stop_alert | arriving | delivered
      intCol('unscheduledStopMin', false, 0),
      vc('sealPhotoId', 255),
      vc('podPhotoId', 255),
      dtCol('dispatchedAt'),
      dtCol('deliveredAt'),
      intCol('etaMinutes', false, 45),
    ],
    indexes: [
      { key: 'idx_dsp_ws', type: 'key', columns: ['workspaceId'] },
      { key: 'idx_dsp_token', type: 'unique', columns: ['trackingToken'] },
    ],
  },
  {
    id: 'gps_breadcrumbs',
    name: 'GPS Breadcrumbs',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('vehicleId', 255, true),
      vc('dispatchId', 255),
      fltCol('lat', true),
      fltCol('lng', true),
      fltCol('speedKmh', false, 0),
      fltCol('bearing', false, 0),
      boolCol('engineOn', false, true),
      fltCol('batteryLevel', false, 0.85),
      boolCol('isOfflineBuffered', false, false),
      boolCol('geofenceBreach', false, false),
      dtCol('recordedAt'),
    ],
    indexes: [
      { key: 'idx_gps_ws', type: 'key', columns: ['workspaceId'] },
      { key: 'idx_gps_veh', type: 'key', columns: ['vehicleId'] },
    ],
  },

  // ── PILLAR 11: OMNICHANNEL ALERTING & BOT HUB — PULSE SMS & TELEGRAM ENGINE (2 tables)
  {
    id: 'alert_preferences',
    name: 'Alert Preferences',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('alertKey', 80, true),
      vc('label', 160, true),
      vc('category', 40, true), // furnace | fx | fleet | quality | commercial
      txt('description'),
      boolCol('isSmsEnabled', false, true),
      boolCol('isTelegramEnabled', false, true),
      boolCol('isInAppEnabled', false, true),
      txt('bodyTemplate'),
      fltCol('costPerSms', false, 1),
      intCol('charLimit', false, 160),
      boolCol('failoverToSms', false, true),
      boolCol('isActive', false, true),
    ],
    indexes: [
      { key: 'idx_ap_ws', type: 'key', columns: ['workspaceId'] },
      { key: 'idx_ap_ws_key', type: 'unique', columns: ['workspaceId', 'alertKey'] },
    ],
  },
  {
    id: 'alert_logs',
    name: 'Alert Logs',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('alertKey', 80, true),
      vc('channel', 30, true), // telegram | sms | in_app
      vc('provider', 60, false, 'n8n_pulse'),
      vc('recipientName', 160),
      vc('recipientTarget', 160),
      txt('messageText', true),
      vc('status', 40, false, 'sent'), // sent | failed | failover_sent | approved | rejected
      vc('referenceType', 60),
      vc('referenceId', 255),
      txt('actionPayloadJson'),
      dtCol('sentAt'),
    ],
    indexes: [{ key: 'idx_al_ws', type: 'key', columns: ['workspaceId'] }],
  },

  // ── PILLAR 12 & 13: WEIGHBRIDGE AUTOMATION & METALLURGY LAB / QA MTR (2 tables)
  {
    id: 'weighbridge_tickets',
    name: 'Weighbridge Tickets',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('ticketNumber', 60, true),
      vc('direction', 40, true), // inbound_scrap | outbound_finished
      vc('scaleSource', 80, false, 'Truck Weighbridge RS-232'),
      vc('serialRawFrame', 255),
      vc('vehiclePlate', 40),
      vc('supplierOrBuyer', 200, true),
      vc('supplierPhone', 40),
      vc('materialType', 120, true),
      fltCol('grossWeightKg', false, 0),
      fltCol('tareWeightKg', false, 0),
      fltCol('netWeightKg', false, 0),
      fltCol('impurityPct', false, 0),
      fltCol('moisturePct', false, 0),
      fltCol('payableWeightKg', false, 0),
      fltCol('pricePerKgLocal', false, 0),
      fltCol('totalPayoutLocal', false, 0),
      vc('currency', 16, false, 'GHS'),
      vc('momoRef', 80),
      boolCol('smsTicketSent', false, false),
      dtCol('recordedAt'),
    ],
    indexes: [{ key: 'idx_wb_ws', type: 'key', columns: ['workspaceId'] }],
  },
  {
    id: 'lab_mtr_records',
    name: 'Lab MTR Records',
    permissions: USERS_PERMS,
    rowSecurity: true,
    columns: [
      vc('workspaceId', 255, true),
      vc('mtrNumber', 60, true),
      vc('verificationCode', 80, true),
      vc('heatId', 255),
      vc('heatCode', 80),
      vc('batchId', 255),
      vc('batchCode', 80),
      vc('alloyCode', 60, true),
      vc('spectrometerModel', 120, false, 'SPECTROMAXx OES LMX10'),
      txt('chemistryJson'),
      fltCol('tensileMpa', false, 0),
      fltCol('hardnessHb', false, 0),
      vc('qaDecision', 30, false, 'pending'), // pending | passed | failed
      vc('chemistName', 160),
      dtCol('certifiedAt'),
      txt('notes'),
    ],
    indexes: [
      { key: 'idx_mtr_ws', type: 'key', columns: ['workspaceId'] },
      { key: 'idx_mtr_code', type: 'unique', columns: ['verificationCode'] },
    ],
  },
];

async function ensureBuckets() {
  console.log(`\n── Provisioning ${BUCKETS.length} Storage Buckets ──`);
  for (const b of BUCKETS) {
    try {
      await storage.getBucket({ bucketId: b.id });
      console.log(`  [exists] bucket ${b.id}`);
    } catch {
      await storage.createBucket({
        bucketId: b.id,
        name: b.name,
        permissions: USERS_PERMS,
        fileSecurity: false,
        enabled: true,
        maximumFileSize: b.maximumFileSize,
        encryption: true,
        antivirus: false,
      });
      console.log(`  [created] bucket ${b.id}`);
    }
  }
}

async function createColumn(tableId, col) {
  const base = {
    databaseId: DATABASE_ID,
    tableId,
    key: col.key,
    required: Boolean(col.required),
    ...(col.xdefault !== undefined && !col.required ? { xdefault: col.xdefault } : {}),
  };
  switch (col.kind) {
    case 'varchar':
      return tablesDB.createVarcharColumn({ ...base, size: col.size || 255 });
    case 'text':
      return tablesDB.createTextColumn(base);
    case 'integer':
      return tablesDB.createIntegerColumn(base);
    case 'float':
      return tablesDB.createFloatColumn(base);
    case 'boolean':
      return tablesDB.createBooleanColumn(base);
    case 'datetime':
      return tablesDB.createDatetimeColumn(base);
    default:
      throw new Error(`Unsupported column kind: ${col.kind}`);
  }
}

async function waitForColumnsAvailable(tableId, expectedKeys) {
  const start = Date.now();
  while (Date.now() - start < 90_000) {
    const res = await tablesDB.listColumns({
      databaseId: DATABASE_ID,
      tableId,
      queries: [Query.limit(100)],
    });
    const byKey = new Map(res.columns.map((c) => [c.key, c]));
    const failed = expectedKeys.filter((k) => byKey.get(k)?.status === 'failed');
    if (failed.length) throw new Error(`Columns failed on ${tableId}: ${failed.join(', ')}`);
    const pending = expectedKeys.filter((k) => byKey.get(k)?.status !== 'available');
    if (pending.length === 0) return;
    await sleep(400);
  }
  throw new Error(`Timeout waiting for columns on ${tableId}`);
}

async function waitForIndexesAvailable(tableId, expectedKeys) {
  const start = Date.now();
  while (Date.now() - start < 90_000) {
    const res = await tablesDB.listIndexes({
      databaseId: DATABASE_ID,
      tableId,
      queries: [Query.limit(100)],
    });
    const byKey = new Map(res.indexes.map((i) => [i.key, i]));
    const failed = expectedKeys.filter((k) => byKey.get(k)?.status === 'failed');
    if (failed.length) throw new Error(`Indexes failed on ${tableId}: ${failed.join(', ')}`);
    const pending = expectedKeys.filter((k) => byKey.get(k)?.status !== 'available');
    if (pending.length === 0) return;
    await sleep(400);
  }
  throw new Error(`Timeout waiting for indexes on ${tableId}`);
}

async function provisionTable(spec) {
  let existingCols = new Set();
  let existingIdxs = new Set();
  try {
    await tablesDB.getTable({ databaseId: DATABASE_ID, tableId: spec.id });
    const [colRes, idxRes] = await Promise.all([
      tablesDB.listColumns({ databaseId: DATABASE_ID, tableId: spec.id, queries: [Query.limit(100)] }),
      tablesDB.listIndexes({ databaseId: DATABASE_ID, tableId: spec.id, queries: [Query.limit(100)] }),
    ]);
    existingCols = new Set((colRes.columns || []).map((c) => c.key));
    existingIdxs = new Set((idxRes.indexes || []).map((i) => i.key));
    console.log(`  [exists] table ${spec.id} (${existingCols.size} cols, ${existingIdxs.size} idxs)`);
  } catch {
    await tablesDB.createTable({
      databaseId: DATABASE_ID,
      tableId: spec.id,
      name: spec.name,
      permissions: spec.permissions,
      rowSecurity: spec.rowSecurity,
      enabled: true,
    });
    console.log(`  [created] table ${spec.id}`);
  }

  const missingCols = spec.columns.filter((c) => !existingCols.has(c.key));
  for (const col of missingCols) {
    try {
      await createColumn(spec.id, col);
    } catch (err) {
      if (!String(err?.message || '').toLowerCase().includes('already exists')) {
        throw new Error(`Failed column ${spec.id}.${col.key}: ${err.message}`);
      }
    }
  }
  if (missingCols.length > 0) {
    await waitForColumnsAvailable(spec.id, spec.columns.map((c) => c.key));
    console.log(`    + ${missingCols.length} columns available on ${spec.id}`);
  }

  const missingIdxs = (spec.indexes || []).filter((idx) => !existingIdxs.has(idx.key));
  for (const idx of missingIdxs) {
    const idxType = idx.type === 'unique' ? TablesDBIndexType.Unique : TablesDBIndexType.Key;
    try {
      await tablesDB.createIndex({
        databaseId: DATABASE_ID,
        tableId: spec.id,
        key: idx.key,
        type: idxType,
        columns: idx.columns,
      });
    } catch (err) {
      if (!String(err?.message || '').toLowerCase().includes('already exists')) {
        throw new Error(`Failed index ${spec.id}.${idx.key}: ${err.message}`);
      }
    }
  }
  if (missingIdxs.length > 0) {
    await waitForIndexesAvailable(spec.id, (spec.indexes || []).map((i) => i.key));
    console.log(`    + ${missingIdxs.length} indexes available on ${spec.id}`);
  }
}

async function main() {
  console.log(`Foundary Schema Bootstrap -> ${ENDPOINT} (project=${PROJECT_ID}, db=${DATABASE_ID})`);
  await ensureBuckets();
  console.log(`\n── Provisioning ${TABLES.length} TablesDB Tables ──`);
  for (const spec of TABLES) {
    await provisionTable(spec);
  }
  console.log(`\nDone! All ${TABLES.length} tables, columns, indexes, and ${BUCKETS.length} buckets are available.`);
}

main().catch((err) => {
  console.error('\nSchema bootstrap failed:', err);
  process.exit(1);
});
