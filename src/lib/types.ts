import type { FoundryRole } from '@/lib/roles';

export interface Workspace {
  $id: string;
  name: string;
  slug: string;
  description?: string;
  industry?: string;
  country?: string;
  city?: string;
  baseCurrency?: string;
  fxBufferPct?: number;
  timezone?: string;
  logo?: string;
  color?: string;
  ownerId: string;
  ownerEmail: string;
  plan?: string;
  aiCreditsBalance?: number;
  onboardingComplete?: boolean;
  isActive?: boolean;
  isDeleted?: boolean;
  $createdAt?: string;
}

export interface Member {
  $id: string;
  workspaceId: string;
  userId: string;
  email: string;
  name: string;
  role: FoundryRole;
  title?: string;
  department?: string;
  shiftGroup?: string;
  phone?: string;
  telegramChatId?: string;
  avatarColor?: string;
  ppeStatus?: string;
  safetyCertExpiry?: string;
  hourlyRateUsd?: number;
  status?: string;
  isActive?: boolean;
  isDeleted?: boolean;
}

export interface WorkspaceMembership {
  workspace: Workspace;
  role: FoundryRole;
  roles: FoundryRole[];
  memberId: string | null;
}

export interface FoundrySettings {
  $id?: string;
  workspaceId: string;
  baseCurrency: string;
  fxBufferPct: number;
  fxSpikeAlertPct: number;
  furnaceOverheatTempC: number;
  unscheduledStopMin: number;
  defaultQuoteLockHours: number;
  metalsApiProvider?: string;
  metalsApiKey?: string;
  telegramBotToken?: string;
  telegramDefaultChatId?: string;
  smsGatewayProvider?: string;
  smsSenderId?: string;
  n8nSmsWebhookUrl?: string;
  n8nTelegramWebhookUrl?: string;
  mqttBrokerUrl?: string;
  edgeApiKey?: string;
}

export interface NotificationItem {
  $id: string;
  workspaceId: string;
  recipientUserId: string;
  type: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  actorName?: string;
  metaJson?: string;
  $createdAt?: string;
}

export interface AlloyRecipe {
  $id: string;
  workspaceId: string;
  code: string;
  name: string;
  metalType: string;
  targetRecoveryPct: number;
  targetMeltTempC: number;
  maxSafeTempC: number;
  processingPremiumUsdPerMt: number;
  specMinMaxJson?: string;
  componentsJson?: string;
  isActive?: boolean;
}

export interface FurnaceHeat {
  $id: string;
  workspaceId: string;
  heatCode: string;
  furnaceId?: string;
  furnaceName: string;
  alloyRecipeId?: string;
  alloyCode: string;
  metalType: string;
  shiftName?: string;
  operatorName?: string;
  status: 'charging' | 'melting' | 'refining' | 'pouring' | 'completed' | 'aborted';
  scrapChargedKg: number;
  fluxAddedKg: number;
  outputForm: 'Ingot' | 'Bar' | 'Billet' | 'Nugget';
  goodOutputKg: number;
  drossLossKg: number;
  recoveryPct: number;
  peakTempC: number;
  avgTempC: number;
  energyKwh: number;
  energyCostUsd: number;
  scrapCostUsd: number;
  unitCostUsdPerKg: number;
  unitCostLocalPerKg: number;
  fxRateUsed: number;
  startedAt?: string;
  completedAt?: string;
  notes?: string;
  $createdAt?: string;
}

export interface FinishedInventory {
  $id: string;
  workspaceId: string;
  batchCode: string;
  qrCode: string;
  heatId?: string;
  heatCode?: string;
  alloyCode: string;
  metalType: string;
  productForm: string;
  bundleCount: number;
  weightKg: number;
  warehouseZone: string;
  qaStatus: 'pending' | 'passed' | 'quarantined';
  mtrId?: string;
  unitCostUsdPerKg: number;
  revaluedSpotUsdPerKg: number;
  status: 'in_stock' | 'reserved' | 'dispatched';
  $createdAt?: string;
}

export interface EdgeGateway {
  $id: string;
  workspaceId: string;
  gatewayCode: string;
  name: string;
  furnaceId?: string;
  location?: string;
  protocol: string;
  connectionType: string;
  mqttTopic?: string;
  ipAddress?: string;
  firmwareVersion?: string;
  offlineBufferCount: number;
  lastSyncAt?: string;
  status: 'online' | 'buffering' | 'offline';
  sensorsJson?: string;
  configJson?: string;
}

export interface SensorTelemetry {
  $id: string;
  workspaceId: string;
  gatewayId: string;
  furnaceId?: string;
  heatId?: string;
  furnaceState: 'Idle' | 'Charging' | 'Melting' | 'Holding' | 'Overheat';
  tempC: number;
  powerKw: number;
  batchKwh: number;
  vibrationMms: number;
  scaleWeightKg: number;
  barCount: number;
  tariffBand: 'Off-Peak' | 'Standard' | 'Peak';
  recordedAt: string;
}

export interface CommodityRate {
  $id?: string;
  workspaceId?: string;
  metalType: string;
  symbol: string;
  exchange: string;
  spotUsdPerMt: number;
  spotUsdPerKg: number;
  change24hPct: number;
  source: string;
  recordedAt: string;
}

export interface FxRate {
  $id?: string;
  workspaceId?: string;
  baseCurrency: string;
  quoteCurrency: string;
  liveRate: number;
  bufferPct: number;
  effectiveRate: number;
  change24hPct: number;
  spikeAlertTriggered: boolean;
  source: string;
  recordedAt: string;
}

export interface Asset {
  $id: string;
  workspaceId: string;
  assetCode: string;
  name: string;
  category: string;
  location?: string;
  status: 'operational' | 'degraded' | 'maintenance' | 'offline';
  liningHeatsCount: number;
  liningMaxHeats: number;
  lastServiceAt?: string;
  nextServiceDue?: string;
  vibrationThresholdMms: number;
  maxTempThresholdC: number;
  edgeGatewayId?: string;
}

export interface MaintenanceOrder {
  $id: string;
  workspaceId: string;
  woNumber: string;
  assetId?: string;
  assetName: string;
  type: 'preventive' | 'breakdown' | 'edge_anomaly' | 'refractory_reline';
  priority: 'critical' | 'high' | 'medium' | 'low';
  status: 'open' | 'in_progress' | 'waiting_parts' | 'completed';
  triggerSource?: string;
  description?: string;
  assignedToName?: string;
  downtimeHours: number;
  partsUsedJson?: string;
  costUsd: number;
  dueDate?: string;
  completedAt?: string;
  $createdAt?: string;
}

export interface Customer {
  $id: string;
  workspaceId: string;
  companyName: string;
  contactName?: string;
  email?: string;
  phone?: string;
  telegramChatId?: string;
  country?: string;
  city?: string;
  currency: string;
  creditLimitUsd: number;
  currentBalanceUsd: number;
  creditLocked: boolean;
  preferredAlloys?: string;
  toleranceNotes?: string;
  status: string;
}

export interface Quote {
  $id: string;
  workspaceId: string;
  quoteNumber: string;
  customerId?: string;
  customerName: string;
  alloyCode: string;
  metalType: string;
  productForm: string;
  quantityKg: number;
  spotUsdPerKg: number;
  premiumUsdPerKg: number;
  edgeCostUsdPerKg: number;
  fxPair: string;
  fxRate: number;
  fxBufferPct: number;
  unitPriceLocal: number;
  totalLocal: number;
  totalUsd: number;
  marginPct: number;
  currency: string;
  expiresAt?: string;
  status: 'draft' | 'pending_approval' | 'sent' | 'accepted' | 'expired' | 'rejected';
  mtrAttached: boolean;
  approvalChannel?: string;
  approvedBy?: string;
  $createdAt?: string;
}

export interface Invoice {
  $id: string;
  workspaceId: string;
  invoiceNumber: string;
  customerId?: string;
  customerName: string;
  dispatchId?: string;
  quoteId?: string;
  currency: string;
  subtotalLocal: number;
  taxRatePct: number;
  taxAmountLocal: number;
  totalLocal: number;
  bookingFxRate: number;
  settlementFxRate: number;
  totalUsdBooked: number;
  totalUsdSettled: number;
  realizedFxGainLossUsd: number;
  status: 'draft' | 'issued' | 'paid' | 'overdue';
  issuedAt?: string;
  dueDate?: string;
  paidAt?: string;
}

export interface LedgerEntry {
  $id: string;
  workspaceId: string;
  entryNumber: string;
  entryDate: string;
  accountCode: string;
  accountName: string;
  category: string;
  referenceType?: string;
  referenceId?: string;
  debitUsd: number;
  creditUsd: number;
  localAmount: number;
  currency: string;
  fxRate: number;
  memo?: string;
}

export interface ComplianceDoc {
  $id: string;
  workspaceId: string;
  docCode: string;
  title: string;
  category: string;
  version: string;
  fileId?: string;
  fileName?: string;
  ocrText?: string;
  tags?: string;
  expiresAt?: string;
  status: string;
  uploadedBy?: string;
  $createdAt?: string;
}

export interface ShiftSchedule {
  $id: string;
  workspaceId: string;
  memberId?: string;
  memberName: string;
  department?: string;
  shiftType: string;
  shiftDate: string;
  furnaceZone?: string;
  checkInAt?: string;
  checkOutAt?: string;
  status: string;
  ppeVerified: boolean;
  overtimeHours: number;
}

export interface SafetyCert {
  $id: string;
  workspaceId: string;
  memberId?: string;
  memberName: string;
  certType: string;
  certNumber: string;
  issuedAt?: string;
  expiresAt?: string;
  ppeIssuedJson?: string;
  status: string;
}

export interface FleetVehicle {
  $id: string;
  workspaceId: string;
  deviceId: string;
  plateNumber: string;
  vehicleName: string;
  driverName?: string;
  driverPhone?: string;
  carrierType: string;
  trackingFrequencySec: number;
  isTracking: boolean;
  isActive: boolean;
  isOnline: boolean;
  engineOn: boolean;
  lat: number;
  lng: number;
  speedKmh: number;
  bearing: number;
  batteryLevel: number;
  networkType?: string;
  lastSeenAt?: string;
  color: string;
}

export interface Dispatch {
  $id: string;
  workspaceId: string;
  waybillNumber: string;
  trackingToken: string;
  customerId?: string;
  customerName: string;
  customerPhone?: string;
  vehicleId?: string;
  plateNumber?: string;
  driverName?: string;
  driverPhone?: string;
  batchId?: string;
  batchCode?: string;
  mtrId?: string;
  mtrPassed: boolean;
  weighbridgeTicketId?: string;
  netWeightKg: number;
  mesWeightKg: number;
  weightMatched: boolean;
  gatePassUnlocked: boolean;
  originName: string;
  originLat: number;
  originLng: number;
  destName: string;
  destLat: number;
  destLng: number;
  corridorCoordsJson?: string;
  geofenceRadiusKm: number;
  releasePin: string;
  status: 'qa_hold' | 'gate_ready' | 'in_transit' | 'stop_alert' | 'arriving' | 'delivered';
  unscheduledStopMin: number;
  sealPhotoId?: string;
  podPhotoId?: string;
  dispatchedAt?: string;
  deliveredAt?: string;
  etaMinutes: number;
  $createdAt?: string;
}

export interface GpsBreadcrumb {
  $id: string;
  workspaceId: string;
  vehicleId: string;
  dispatchId?: string;
  lat: number;
  lng: number;
  speedKmh: number;
  bearing: number;
  engineOn: boolean;
  batteryLevel: number;
  isOfflineBuffered: boolean;
  geofenceBreach: boolean;
  recordedAt: string;
}

export interface AlertPreference {
  $id?: string;
  workspaceId: string;
  alertKey: string;
  label: string;
  category: 'furnace' | 'fx' | 'fleet' | 'quality' | 'commercial';
  description: string;
  isSmsEnabled: boolean;
  isTelegramEnabled: boolean;
  isInAppEnabled: boolean;
  bodyTemplate: string;
  costPerSms: number;
  charLimit: number;
  failoverToSms: boolean;
  isActive: boolean;
}

export interface AlertLog {
  $id: string;
  workspaceId: string;
  alertKey: string;
  channel: 'telegram' | 'sms' | 'in_app';
  provider: string;
  recipientName?: string;
  recipientTarget?: string;
  messageText: string;
  status: string;
  referenceType?: string;
  referenceId?: string;
  actionPayloadJson?: string;
  sentAt: string;
}

export interface WeighbridgeTicket {
  $id: string;
  workspaceId: string;
  ticketNumber: string;
  direction: 'inbound_scrap' | 'outbound_finished';
  scaleSource: string;
  serialRawFrame?: string;
  vehiclePlate?: string;
  supplierOrBuyer: string;
  supplierPhone?: string;
  materialType: string;
  grossWeightKg: number;
  tareWeightKg: number;
  netWeightKg: number;
  impurityPct: number;
  moisturePct: number;
  payableWeightKg: number;
  pricePerKgLocal: number;
  totalPayoutLocal: number;
  currency: string;
  momoRef?: string;
  smsTicketSent: boolean;
  recordedAt: string;
}

export interface LabMtrRecord {
  $id: string;
  workspaceId: string;
  mtrNumber: string;
  verificationCode: string;
  heatId?: string;
  heatCode?: string;
  batchId?: string;
  batchCode?: string;
  alloyCode: string;
  spectrometerModel: string;
  chemistryJson: string;
  tensileMpa: number;
  hardnessHb: number;
  qaDecision: 'pending' | 'passed' | 'failed';
  chemistName?: string;
  certifiedAt?: string;
  notes?: string;
}
