# Foundary (`foundary.hypertron.ai`) — Master Architecture & Implementation Plan

> **Repository:** `https://github.com/Jay-709/foundary.git` (Branch: `dev`)  
> **Product:** **Foundary** — Multi-Tenant Industrial Metal Foundry SaaS + Hardware-as-a-Service (HaaS) Edge IoT Platform  
> **Design & Infrastructure Lineage:** **Pulse** UI shell, multi-tenant workspaces, role portals, Devices/Vehicles Leaflet GPS tracking engine, and n8n SMS + Telegram omnichannel alerting; **Appwrite 2.7.2 TablesDB + Storage + Appwrite Sites SSR** (`https://dev-appwrite.hypertron.ai/v1`).  
> **Target Appwrite Project:** `6b0a9347000e30409e5a` | **Database (`tablesdb`):** `6b0a93610010f7c648df`

---

## 1. Architectural Blueprint

```mermaid
flowchart LR
  subgraph Edge["Plant Floor & Fleet Edge"]
    Sensors["Legacy Furnaces: CT Clamps, Type K/N Thermocouples, IR Pyrometers, Vibration"]
    Scales["Weighbridge RS-232 / Floor Scale RS-485"]
    EdgeBox["DIN-Rail Edge Gateway (ThingsBoard Gateway / Node-RED / PyModbus / pySerial)"]
    DriverApp["Driver Cell App PWA (Offline Store-and-Forward GPS + 6-Digit PIN + Photo POD)"]
    Spec["Optical Emission Spectrometer"]
  end

  subgraph Core["Foundary Cloud (Next.js 16 App Router + Appwrite Sites SSR)"]
    API["Next.js /api/* Domain Engine (Dual JWT/Session Auth Bridge)"]
    FX["Live FX & Metals Engine (Frankfurter v2 USD->GHS/NGN/INR/EUR + LME Spot)"]
    AlertHub["Omnichannel Alert Hub (Pulse n8n SMS + Telegram Bot + Hubtel/Arkesel Failover)"]
    UI["Pulse-Aligned Red Industrial UI (5 Role Portals + Leaflet Live Fleet Map + SCADA)"]
  end

  subgraph Appwrite["Appwrite 2.7.2 Dev (6b0a9347000e30409e5a)"]
    TablesDB["TablesDB (6b0a93610010f7c648df — 29 Normalized Tables + 40+ Relationships)"]
    Auth["Appwrite Auth (Email/Pass, OAuth2, Recovery)"]
    Storage["Appwrite Storage (foundry_docs, dispatch_media, avatars)"]
  end

  Sensors --> EdgeBox
  Scales --> EdgeBox
  EdgeBox -->|"MQTT-TLS / HTTPS Batch Sync"| API
  DriverApp -->|"GPS Breadcrumbs + POD"| API
  Spec -->|"Heat Chemistry QA"| API
  UI <--> Auth
  UI <--> API
  API <--> FX
  API <--> AlertHub
  API <--> TablesDB
  API <--> Storage
```

---

## 2. All 13 Functional Pillars Mapped to Appwrite TablesDB & Modules

| # | Functional Pillar | TablesDB Tables | Backend APIs & Capabilities | Interactive UI & Workflows |
|---|---|---|---|---|
| **1** | **Plant Smelting Operations (MES Core)** | `alloy_recipes`, `furnace_heats`, `finished_inventory` | `/api/smelting`, `/api/recipes`, `/api/inventory` — Auto-calculates recovery %, dross loss kg, batch energy cost & unit cost/kg (USD & local FX), creates QR-tagged finished bar/ingot/billet/nugget stock | Live Heat Control Room, Alloy Recipe BOM editor, Yield/Dross waterfall analytics, Finished Goods QR tags |
| **2** | **Industrial Edge Gateway & Legacy Retrofit IoT** | `edge_gateways`, `sensor_telemetry` | `/api/edge`, `/api/edge/ingest` — Accepts DIN-rail gateway batch payloads (CT clamp power, Type K/N thermocouple, IR pyrometer, vibration, RS-232 scale), offline buffer sync, auto-triggers overheat CMMS WO + SMS/Telegram alarms (`>780°C`) | Live Furnace SCADA Cards, Sensor Sparklines, Edge Box Online/Buffering status, Exportable ThingsBoard Gateway / Node-RED / PyModbus / pySerial retrofit templates |
| **3** | **Commodity Market Intelligence & FX Pricing** | `commodity_rates`, `fx_rates` | `/api/market` — Live **Frankfurter v2** (`api.frankfurter.dev/v2/rates?base=USD`) for `GHS`, `NGN`, `INR`, `EUR`, `GBP` + LME/COMEX Aluminum, Copper, Zinc, Iron Ore benchmarks + FX volatility spike (`>2%`) alarm engine | Live Metal Ticker, Multi-Currency FX Spread Desk, Interactive Margin & Quote Formula Calculator: `(Spot + Premium) × (Live FX + Buffer)` |
| **4** | **Asset Maintenance (CMMS)** | `assets`, `maintenance_orders` | `/api/cmms` — Furnace refractory lining heat-cycle tracker, cranes/molds/blowers health, auto-WO generation from Edge vibration/overheat anomalies | Asset Health Matrix, Refractory Wear Progress Bars, Preventive & Breakdown Work Order Kanban/Table |
| **5** | **Energy Management System (EMS)** | `energy_tariffs`, `sensor_telemetry`, `furnace_heats` | `/api/ems` — Real-time kWh/MWh per heat, peak-tariff demand warnings, kWh/ton efficiency by shift, utility cost allocation | Live Power Load Gauge, Peak Tariff Warning Banner, Shift-vs-Shift kWh/MT Efficiency Charts |
| **6** | **ERP (Multi-Currency Accounting & Procurement)** | `invoices`, `ledger_entries` | `/api/erp` — Multi-currency General Ledger, automated waybill-to-invoice conversion upon POD delivery, realized FX gain/loss posting, balance-sheet inventory revaluation against live LME spot | Multi-Currency Ledger, Invoice Lifecycle (Draft -> Issued -> Paid w/ FX Gain/Loss), Live Inventory Revaluation Sheet |
| **7** | **Content & Compliance Management (CMS)** | `compliance_docs` + `foundry_docs` bucket | `/api/compliance` — Versioned SOPs, MSDS, ISO, Emissions & Audit storage with full-text OCR search and expiry tracking | Searchable Document Vault (Paperless-ngx UX), OCR Text Preview, Expiry Alerts, Appwrite Storage upload/download |
| **8** | **Customer Management System (CRM)** | `customers`, `quotes` | `/api/crm` — Buyer accounts, chemical tolerance specs, credit limit lock enforcement, commodity-indexed quotes with 24-hour GHS auto-expiry countdown, Telegram `[Approve]/[Reject]` trigger, MTR attachment | Buyer Pipeline, Credit Limit Guardrails, Live Quote Builder w/ Countdown Lock & One-Click Telegram/SMS Dispatch |
| **9** | **Employee Management System (HRMS)** | `members`, `teams`, `shift_schedules`, `safety_certs` | `/api/hrms` — 24/7 3-shift furnace rotation rosters (Morning/Afternoon/Night), biometric check-in/out, high-heat PPE & safety cert expiry tracking | 24/7 Shift Roster Grid, Attendance Check-In, High-Heat PPE & Safety Certification Compliance Tracker |
| **10** | **Fleet, Dispatch & Cargo Telemetry (Pulse Devices)** | `fleet_vehicles`, `dispatches`, `gps_breadcrumbs` | `/api/fleet`, `/api/fleet/telemetry`, `/api/track/[token]` — **Ported directly from Pulse Devices/Vehicles**: Leaflet `MapCanvas`, `LiveVehicleMarker` (gliding directional arrow, Running/Idling/Parked/Offline status), `LiveCalloutCard`, route gap splitting, geofence corridor breach & unscheduled stop (`>15m`) alarms, gate-pass QA+weight lock, 6-digit buyer release PIN + POD photo -> auto ERP invoice | Live Accra–Tema–Kumasi Highway Fleet Map, Driver Cell App PWA (`/driver`) with Offline Store-and-Forward GPS + PIN + Photo POD, Public Buyer Tracking Page (`/track/[token]`) |
| **11** | **Omnichannel Alerting & Bot Hub (Pulse SMS & Telegram)** | `alert_preferences`, `alert_logs` | `/api/alerts`, `/api/alerts/preferences`, `/api/send-message`, `/api/telegram/webhook` — **Ported directly from Pulse**: per-alert SMS & Telegram toggle matrix, `{{var}}` message templates, n8n `pulse-send-message` webhook + Telegram Bot API + Hubtel/Arkesel/Twilio SMS failover, interactive `/spot`, `/track`, `[Approve]`/`[Reject]` commands | Pulse-Identical Alerts Preferences Matrix, Live Dispatch & Failover Audit Log, Interactive Telegram Bot Simulator & Webhook Config, Public `/sms-consent` Page |
| **12** | **Weighbridge Automation & Scrap Procurement** | `weighbridge_tickets` | `/api/weighbridge` — RS-232/RS-485 raw serial frame capture (gross/tare/net), anti-tamper lock, impurity & moisture deduction calculator, auto SMS weight ticket + MoMo payout reference | Digital Weighbridge Terminal (Live RS-232 Stream Simulator & Serial Ingest), Scrap Moisture/Impurity Deduction Calculator, Supplier MoMo Payout Ticket |
| **13** | **Metallurgy Lab, Quality & Batch Traceability** | `lab_mtr_records`, `finished_inventory` | `/api/lab`, `/api/verify/[code]` — Optical Emission Spectrometer element check against alloy recipe tolerances, Pass/Fail dispatch gate, printable Mill Test Report (MTR) PDF + QR code | Spectrometer Assay Entry & Spec Tolerance Gauge, Pass/Fail Gate Control, Printable MTR Certificate with QR Code (`/verify/[code]`) |

---

## 3. Role-Scoped Portals (Pulse Pattern)

| Role | Rank | Portal Prefix | Scope |
|---|---|---|---|
| **Owner** | 5 | `/dashboard` | Full 13-pillar executive command center, FX/margin approvals, ERP ledger, billing & workspace settings |
| **Admin** | 4 | `/admin` | Full plant operations, compliance, HRMS, members/teams, omnichannel alert policies |
| **Plant Manager** | 3 | `/manager` | Smelting MES, Edge SCADA, EMS, CMMS, Weighbridge, Metallurgy Lab, Fleet Dispatch |
| **Operator** | 2 | `/operator` | Furnace Heats, Edge Telemetry, Weighbridge Intake, Lab Assays, Shift Check-in |
| **Driver** | 1 | `/driver` | Mobile-optimized Driver Cell App: Offline GPS Store-and-Forward, Active Waybill, Gate Seal Photo, 6-Digit Buyer Release PIN & POD |

---

## 4. Core Cross-Pillar Data Flows Verified End-to-End

1. **Legacy Floor → Live Costing:** RS-232 Floor Scale & CT Clamp telemetry → `sensor_telemetry` → updates `furnace_heats` (kWh, peak temp, recovery %, dross loss, true USD & GHS cost/kg) → creates QR-tagged `finished_inventory` batch. Overheat (`>780°C`) auto-creates a Critical `maintenance_orders` WO + fires Pulse SMS/Telegram alert!
2. **Real-Time Margin Quoting:** Live Frankfurter v2 `USD→GHS` rate + LME Aluminum/Copper spot + Edge-verified heat unit cost → `quotes` with 24h lock countdown → sends interactive Telegram `[Approve]/[Reject]` + SMS failover alert!
3. **Tamper-Proof Dispatch → Instant Invoicing:** `lab_mtr_records` QA Passed + `weighbridge_tickets` net weight matches MES bundle weight → unlocks `dispatches` Gate Pass → Driver App streams GPS breadcrumbs onto Pulse Fleet Map → Buyer receives live `/track/[token]` link + 6-digit release PIN via SMS/Telegram → Driver enters PIN + offload POD photo → marks Delivered & **auto-generates multi-currency `invoices` + `ledger_entries` with realized FX gain/loss**!
