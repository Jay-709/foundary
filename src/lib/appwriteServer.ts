import { Client, TablesDB, Storage, Users, Account, ID, Query } from 'node-appwrite';

export const APPWRITE_ENDPOINT =
  process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || 'https://dev-appwrite.hypertron.ai/v1';
export const APPWRITE_PROJECT_ID =
  process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || '6b0a9347000e30409e5a';
export const DATABASE_ID =
  process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID || '6b0a93610010f7c648df';
export const DOCS_BUCKET_ID =
  process.env.NEXT_PUBLIC_APPWRITE_DOCS_BUCKET_ID || 'foundry_docs';
export const DISPATCH_BUCKET_ID =
  process.env.NEXT_PUBLIC_APPWRITE_DISPATCH_BUCKET_ID || 'dispatch_media';
export const AVATARS_BUCKET_ID =
  process.env.NEXT_PUBLIC_APPWRITE_AVATARS_BUCKET_ID || 'avatars';

export const TABLES = {
  workspaces: 'workspaces',
  members: 'members',
  teams: 'teams',
  foundry_settings: 'foundry_settings',
  notifications: 'notifications',
  alloy_recipes: 'alloy_recipes',
  furnace_heats: 'furnace_heats',
  finished_inventory: 'finished_inventory',
  edge_gateways: 'edge_gateways',
  sensor_telemetry: 'sensor_telemetry',
  energy_tariffs: 'energy_tariffs',
  commodity_rates: 'commodity_rates',
  fx_rates: 'fx_rates',
  assets: 'assets',
  maintenance_orders: 'maintenance_orders',
  customers: 'customers',
  quotes: 'quotes',
  invoices: 'invoices',
  ledger_entries: 'ledger_entries',
  compliance_docs: 'compliance_docs',
  shift_schedules: 'shift_schedules',
  safety_certs: 'safety_certs',
  fleet_vehicles: 'fleet_vehicles',
  dispatches: 'dispatches',
  gps_breadcrumbs: 'gps_breadcrumbs',
  alert_preferences: 'alert_preferences',
  alert_logs: 'alert_logs',
  weighbridge_tickets: 'weighbridge_tickets',
  lab_mtr_records: 'lab_mtr_records',
} as const;

export function getAdminClient() {
  const apiKey = process.env.APPWRITE_API_KEY;
  if (!apiKey) throw new Error('APPWRITE_API_KEY environment variable is not configured');
  return new Client().setEndpoint(APPWRITE_ENDPOINT).setProject(APPWRITE_PROJECT_ID).setKey(apiKey);
}

export function getAdminServices() {
  const client = getAdminClient();
  return {
    client,
    tablesDB: new TablesDB(client),
    storage: new Storage(client),
    users: new Users(client),
    ID,
    Query,
  };
}

export function getUserClient(opts: { jwt?: string | null; session?: string | null }) {
  const client = new Client().setEndpoint(APPWRITE_ENDPOINT).setProject(APPWRITE_PROJECT_ID);
  if (opts.jwt) client.setJWT(opts.jwt);
  else if (opts.session) client.setSession(opts.session);
  return { client, account: new Account(client) };
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  opts: { attempts?: number; delayMs?: number } = {}
): Promise<T> {
  const attempts = opts.attempts ?? 3;
  const delayMs = opts.delayMs ?? 300;
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const code = (err as { code?: number })?.code;
      if (code === 400 || code === 401 || code === 403 || code === 409) throw err;
      if (i < attempts - 1) await new Promise((r) => setTimeout(r, delayMs * (i + 1)));
    }
  }
  throw lastError;
}

export async function listAllRows<T extends Record<string, unknown>>(
  tablesDB: TablesDB,
  tableId: string,
  baseQueries: string[] = []
): Promise<T[]> {
  const pageSize = 100;
  const first = await withRetry(() =>
    tablesDB.listRows({
      databaseId: DATABASE_ID,
      tableId,
      queries: [...baseQueries, Query.limit(pageSize), Query.offset(0)],
    })
  );
  const all = [...(first.rows as unknown as T[])];
  const total = first.total ?? all.length;
  if (total > pageSize) {
    const remaining = Math.ceil((total - pageSize) / pageSize);
    const pages = await Promise.all(
      Array.from({ length: remaining }, (_, idx) =>
        withRetry(() =>
          tablesDB.listRows({
            databaseId: DATABASE_ID,
            tableId,
            queries: [...baseQueries, Query.limit(pageSize), Query.offset((idx + 1) * pageSize)],
          })
        )
      )
    );
    for (const p of pages) all.push(...(p.rows as unknown as T[]));
  }
  return all;
}

export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || 'foundry'
  );
}
