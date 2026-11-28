import { NextRequest } from 'next/server';
import {
  APPWRITE_PROJECT_ID,
  DATABASE_ID,
  TABLES,
  getAdminServices,
  getUserClient,
  withRetry,
} from '@/lib/appwriteServer';
import { FoundryRole, ROLE_RANK } from '@/lib/roles';

export interface ResolvedCaller {
  userId: string;
  email: string;
  name: string;
  role: FoundryRole | null;
  roles: FoundryRole[];
  memberId: string | null;
  workspaceId?: string;
}

export const ADMIN_ROLES = new Set<FoundryRole>(['Owner', 'Admin']);
export const PLANT_ROLES = new Set<FoundryRole>(['Owner', 'Admin', 'PlantManager', 'Operator']);

function extractSessionFromCookie(req: NextRequest): string | null {
  const key = `a_session_${APPWRITE_PROJECT_ID}`;
  return req.cookies.get(key)?.value || req.cookies.get(`${key}_legacy`)?.value || null;
}

export async function resolveApiCaller(
  req: NextRequest,
  opts: { workspaceId?: string; label?: string } = {}
): Promise<ResolvedCaller | null> {
  const authHeader = req.headers.get('authorization') || '';
  const bearerJwt = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : null;
  const jwt = req.headers.get('x-foundary-jwt') || bearerJwt || req.headers.get('x-appwrite-jwt');
  const session =
    req.headers.get('x-foundary-session') ||
    req.headers.get('x-appwrite-session') ||
    extractSessionFromCookie(req);

  if (!jwt && !session) return null;

  const { account } = getUserClient({ jwt, session });
  let user: { $id: string; email: string; name: string };
  try {
    user = await withRetry(() => account.get(), { attempts: 3, delayMs: 250 });
  } catch {
    return null;
  }

  let roles: FoundryRole[] = [];
  let memberId: string | null = null;
  const workspaceId = opts.workspaceId || req.nextUrl.searchParams.get('workspaceId') || undefined;

  if (workspaceId) {
    try {
      const { tablesDB, Query } = getAdminServices();
      const [wsRes, memByUser, memByEmail] = await Promise.all([
        tablesDB.getRow({ databaseId: DATABASE_ID, tableId: TABLES.workspaces, rowId: workspaceId }).catch(() => null),
        tablesDB.listRows({
          databaseId: DATABASE_ID,
          tableId: TABLES.members,
          queries: [Query.equal('workspaceId', workspaceId), Query.equal('userId', user.$id), Query.limit(25)],
        }),
        user.email
          ? tablesDB.listRows({
              databaseId: DATABASE_ID,
              tableId: TABLES.members,
              queries: [
                Query.equal('workspaceId', workspaceId),
                Query.equal('email', user.email.toLowerCase()),
                Query.limit(25),
              ],
            })
          : Promise.resolve({ rows: [] }),
      ]);

      const merged = new Map<string, Record<string, unknown>>();
      for (const row of [...memByUser.rows, ...memByEmail.rows]) {
        const r = row as unknown as Record<string, unknown>;
        if (r.isDeleted === true) continue;
        merged.set(String(r.$id), r);
      }

      const activeRows = Array.from(merged.values()).filter((r) => {
        const rl = String(r.role || '') as FoundryRole;
        if (rl === 'Owner' || rl === 'Admin') return true;
        return r.isActive !== false;
      });

      const roleSet = new Set<FoundryRole>();
      for (const r of activeRows) {
        const rl = String(r.role || '') as FoundryRole;
        if (rl in ROLE_RANK) {
          roleSet.add(rl);
          if (
            !memberId ||
            ROLE_RANK[rl] >
              ROLE_RANK[(activeRows.find((x) => x.$id === memberId)?.role as FoundryRole) || 'Driver']
          ) {
            memberId = String(r.$id);
          }
        }
      }

      if (wsRes && String((wsRes as Record<string, unknown>).ownerId) === user.$id) {
        roleSet.add('Owner');
      }
      roles = Array.from(roleSet).sort((a, b) => ROLE_RANK[b] - ROLE_RANK[a]);
    } catch {
      roles = [];
    }
  }

  return {
    userId: user.$id,
    email: (user.email || '').toLowerCase(),
    name: user.name || user.email || 'Operator',
    role: roles[0] ?? null,
    roles,
    memberId,
    workspaceId,
  };
}

export async function assertRowInWorkspace(
  tableId: string,
  rowId: string,
  workspaceId: string
): Promise<Record<string, unknown> | null> {
  if (!rowId || !workspaceId) return null;
  try {
    const { tablesDB } = getAdminServices();
    const row = (await withRetry(() =>
      tablesDB.getRow({ databaseId: DATABASE_ID, tableId, rowId })
    )) as unknown as Record<string, unknown>;
    if (!row || String(row.workspaceId || '') !== workspaceId) return null;
    return row;
  } catch {
    return null;
  }
}

export async function verifyEdgeApiKey(req: NextRequest, workspaceId: string): Promise<boolean> {
  const key = req.headers.get('x-edge-key') || req.headers.get('x-api-key');
  if (!key || !workspaceId) return false;
  try {
    const { tablesDB, Query } = getAdminServices();
    const res = await tablesDB.listRows({
      databaseId: DATABASE_ID,
      tableId: TABLES.foundry_settings,
      queries: [Query.equal('workspaceId', workspaceId), Query.limit(1)],
    });
    const row = res.rows[0] as unknown as Record<string, unknown> | undefined;
    return Boolean(row?.edgeApiKey && String(row.edgeApiKey) === key);
  } catch {
    return false;
  }
}
