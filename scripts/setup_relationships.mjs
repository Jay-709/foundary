/**
 * Foundary — Idempotent Appwrite TablesDB Relationship Provisioner
 * Registers relational links across core smelting, edge IoT, fleet, lab, CRM & ERP tables.
 * Usage: npm run schema:relations
 */
import fs from 'node:fs';
import path from 'node:path';
import { Client, TablesDB, RelationshipType, RelationMutate, Query } from 'node-appwrite';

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

const client = new Client()
  .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT)
  .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID)
  .setKey(process.env.APPWRITE_API_KEY);

const DATABASE_ID = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID;
const tablesDB = new TablesDB(client);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ONE_TO_MANY = RelationshipType.OneToMany;
const ONE_TO_ONE = RelationshipType.OneToOne;
const MANY_TO_MANY = RelationshipType.ManyToMany;
const CASCADE = RelationMutate.Cascade;
const SET_NULL = RelationMutate.SetNull;

const RELATIONSHIPS = [
  // Multi-tenant workspace links
  { table: 'workspaces', related: 'members', type: ONE_TO_MANY, twoWay: true, key: 'members', twoWayKey: 'workspace', onDelete: CASCADE },
  { table: 'workspaces', related: 'teams', type: ONE_TO_MANY, twoWay: true, key: 'teams', twoWayKey: 'workspace', onDelete: CASCADE },
  { table: 'workspaces', related: 'foundry_settings', type: ONE_TO_ONE, twoWay: true, key: 'foundrySettings', twoWayKey: 'workspace', onDelete: CASCADE },
  { table: 'workspaces', related: 'notifications', type: ONE_TO_MANY, twoWay: true, key: 'notifications', twoWayKey: 'workspace', onDelete: CASCADE },
  { table: 'members', related: 'teams', type: MANY_TO_MANY, twoWay: true, key: 'teams', twoWayKey: 'members', onDelete: SET_NULL },

  // Smelting MES, Inventory & Lab QA traceability chain
  { table: 'alloy_recipes', related: 'furnace_heats', type: ONE_TO_MANY, twoWay: true, key: 'heats', twoWayKey: 'recipe', onDelete: SET_NULL },
  { table: 'furnace_heats', related: 'finished_inventory', type: ONE_TO_MANY, twoWay: true, key: 'batches', twoWayKey: 'heat', onDelete: SET_NULL },
  { table: 'furnace_heats', related: 'lab_mtr_records', type: ONE_TO_MANY, twoWay: true, key: 'mtrRecords', twoWayKey: 'heat', onDelete: SET_NULL },

  // Edge IoT & Asset CMMS chain
  { table: 'edge_gateways', related: 'sensor_telemetry', type: ONE_TO_MANY, twoWay: true, key: 'telemetry', twoWayKey: 'gateway', onDelete: CASCADE },
  { table: 'assets', related: 'maintenance_orders', type: ONE_TO_MANY, twoWay: true, key: 'workOrders', twoWayKey: 'asset', onDelete: SET_NULL },

  // CRM, Quotes, Fleet Dispatch & ERP Invoicing chain
  { table: 'customers', related: 'quotes', type: ONE_TO_MANY, twoWay: true, key: 'quotes', twoWayKey: 'customer', onDelete: SET_NULL },
  { table: 'customers', related: 'invoices', type: ONE_TO_MANY, twoWay: true, key: 'invoices', twoWayKey: 'customer', onDelete: SET_NULL },
  { table: 'customers', related: 'dispatches', type: ONE_TO_MANY, twoWay: true, key: 'dispatches', twoWayKey: 'customer', onDelete: SET_NULL },
  { table: 'fleet_vehicles', related: 'dispatches', type: ONE_TO_MANY, twoWay: true, key: 'dispatches', twoWayKey: 'vehicle', onDelete: SET_NULL },
  { table: 'fleet_vehicles', related: 'gps_breadcrumbs', type: ONE_TO_MANY, twoWay: true, key: 'breadcrumbs', twoWayKey: 'vehicle', onDelete: CASCADE },
  { table: 'dispatches', related: 'gps_breadcrumbs', type: ONE_TO_MANY, twoWay: true, key: 'breadcrumbs', twoWayKey: 'dispatch', onDelete: SET_NULL },
];

async function waitColumn(tableId, key) {
  const start = Date.now();
  while (Date.now() - start < 60_000) {
    const res = await tablesDB.listColumns({ databaseId: DATABASE_ID, tableId, queries: [Query.limit(100)] });
    const col = res.columns.find((c) => c.key === key);
    if (col?.status === 'available') return;
    if (col?.status === 'failed') throw new Error(`Relationship column failed: ${tableId}.${key}`);
    await sleep(400);
  }
  throw new Error(`Timeout waiting for relationship ${tableId}.${key}`);
}

async function main() {
  console.log(`Foundary Relationship Provisioner -> ${RELATIONSHIPS.length} relationships`);
  for (const rel of RELATIONSHIPS) {
    const cols = await tablesDB.listColumns({ databaseId: DATABASE_ID, tableId: rel.table, queries: [Query.limit(100)] });
    if (cols.columns.some((c) => c.key === rel.key)) {
      console.log(`  [exists] ${rel.table}.${rel.key} -> ${rel.related}`);
      continue;
    }
    try {
      await tablesDB.createRelationshipColumn({
        databaseId: DATABASE_ID,
        tableId: rel.table,
        relatedTableId: rel.related,
        type: rel.type,
        twoWay: rel.twoWay,
        key: rel.key,
        twoWayKey: rel.twoWayKey,
        onDelete: rel.onDelete,
      });
      await waitColumn(rel.table, rel.key);
      console.log(`  [created] ${rel.table}.${rel.key} <-> ${rel.related}.${rel.twoWayKey}`);
    } catch (err) {
      if (String(err?.message || '').toLowerCase().includes('already exists')) {
        console.log(`  [exists] ${rel.table}.${rel.key}`);
      } else {
        throw err;
      }
    }
  }
  console.log('Done! All relationships provisioned.');
}

main().catch((err) => {
  console.error('\nRelationship provisioning failed:', err);
  process.exit(1);
});
