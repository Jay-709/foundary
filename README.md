# Foundary (`foundary.hypertron.ai`)

**Foundary** is a multi-tenant Industrial Metal Foundry SaaS & Hardware-as-a-Service (HaaS) Edge IoT platform engineered for iron, aluminum, and non-ferrous metal smelters operating in high-FX-volatility markets (e.g., Ghana `USD→GHS`) with legacy analog furnaces.

Built on **Next.js 16 App Router + Appwrite 2.7.2 TablesDB & Storage + Pulse UI / Devices GPS Tracking / Pulse n8n SMS & Telegram Engine**.

---

## All 13 Functional Pillars Included

1. **Plant Smelting Operations (MES Core)** — Furnace heats, alloy recipes, dross loss, melt recovery %, true USD/GHS unit cost/kg & QR-tagged bar/ingot/billet/nugget stock.
2. **Industrial Edge Gateway & Legacy Retrofit IoT** — Non-invasive DIN-rail CT clamps, Type K/N thermocouples, IR pyrometers, MEMS vibration, RS-232 scales, offline buffering & exportable ThingsBoard Gateway / Node-RED / PyModbus / pySerial configs.
3. **Commodity Market Intelligence & FX Pricing** — Live **Frankfurter v2** (`USD→GHS/NGN/INR/EUR/GBP/ZAR`) + LME Metal Spot benchmarks + dynamic quoting formula `(Spot + Premium) × (Live FX + Buffer)` + FX spike alarms.
4. **Asset Maintenance (CMMS)** — Furnace refractory lining heat cycles, preventive schedules & Edge-triggered breakdown work orders.
5. **Energy Management System (EMS)** — Live CT power load vs. peak-tariff demand warnings & shift-vs-shift `kWh/MT` efficiency analytics.
6. **ERP (Multi-Currency Accounting & Procurement)** — Automated waybill-to-invoice conversion upon POD, realized FX gain/loss posting & live LME balance-sheet inventory revaluation.
7. **Content & Compliance Management (CMS)** — Versioned SOPs, MSDS, ISO certs & EPA emissions audits with full-text OCR search and Appwrite Storage.
8. **Customer Management System (CRM)** — Buyer accounts, chemical tolerances, credit limit locks, 24h FX-locked quotes & Telegram approval.
9. **Employee Management System (HRMS)** — 24/7 3-shift furnace rosters, attendance check-in & high-heat PPE safety certification tracking.
10. **Fleet, Dispatch & Cargo Telemetry (Pulse Devices Engine)** — Live Leaflet GPS map (`MapCanvas`, directional gliding markers, `LiveCalloutCard`), approved highway geofences, unscheduled stop (`>15m`) alarms, mobile Driver Cell App (`/driver`) with offline store-and-forward GPS, public buyer tracking (`/track/[token]`) & 6-digit buyer release PIN + POD photo.
11. **Omnichannel Alerting & Bot Hub (Pulse SMS & Telegram Engine)** — Pulse-identical SMS & Telegram per-alert channel matrix, n8n `pulse-send-message` webhook + regional SMS failover, interactive Telegram `[Approve]/[Reject]` buttons & `/spot` / `/track` commands.
12. **Weighbridge Automation & Scrap Procurement** — RS-232/RS-485 digital weight frames, impurity/moisture deduction calculator, MoMo payout references & automated supplier SMS tickets.
13. **Metallurgy Lab, Quality & Batch Traceability** — OES spectrometer element tolerances, dispatch QA gate pass lock & publicly verifiable QR Mill Test Reports (`/verify/[code]`).

---

## Quick Start

```bash
npm install
cp .env.example .env.local   # Add APPWRITE_API_KEY
npm run schema:all           # Provision 29 TablesDB tables, 16 relationships & 3 buckets
npm run seed:demo            # Seed Ghana demo foundry (demo@foundary.hypertron.ai / Foundary2026!)
npm run dev                  # Local development
npm run build                # Standalone production build into .out/
npm run deploy:site          # Provision & deploy to Appwrite Sites
```

See [docs/IMPLEMENTATION_PLAN.md](./docs/IMPLEMENTATION_PLAN.md) for the complete architectural blueprint.
