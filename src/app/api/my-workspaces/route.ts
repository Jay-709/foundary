import { NextRequest, NextResponse } from 'next/server';
import { DATABASE_ID, TABLES, getAdminServices } from '@/lib/appwriteServer';
import { resolveApiCaller } from '@/lib/api/auth';
import { FoundryRole, ROLE_RANK } from '@/lib/roles';

export async function GET(req: NextRequest) {
  const caller = await resolveApiCaller(req, { label: 'api/my-workspaces' });
  if (!caller) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  try {
    const { tablesDB, Query } = getAdminServices();
    const [ownedRes, memByUser, memByEmail] = await Promise.all([
      tablesDB.listRows({
        databaseId: DATABASE_ID,
        tableId: TABLES.workspaces,
        queries: [Query.equal('ownerId', caller.userId), Query.limit(50)],
      }),
      tablesDB.listRows({
        databaseId: DATABASE_ID,
        tableId: TABLES.members,
        queries: [Query.equal('userId', caller.userId), Query.limit(100)],
      }),
      caller.email
        ? tablesDB.listRows({
            databaseId: DATABASE_ID,
            tableId: TABLES.members,
            queries: [Query.equal('email', caller.email), Query.limit(100)],
          })
        : Promise.resolve({ rows: [] }),
    ]);

    const memberMap = new Map<string, Record<string, unknown>>();
    for (const r of [...memByUser.rows, ...memByEmail.rows]) {
      const row = r as unknown as Record<string, unknown>;
      if (row.isDeleted === true) continue;
      memberMap.set(String(row.$id), row);
    }
    const members = Array.from(memberMap.values());

    const wsIds = new Set<string>();
    const wsMap = new Map<string, Record<string, unknown>>();
    for (const w of ownedRes.rows) {
      const row = w as unknown as Record<string, unknown>;
      if (row.isDeleted === true) continue;
      wsIds.add(String(row.$id));
      wsMap.set(String(row.$id), row);
    }
    for (const m of members) {
      if (m.workspaceId) wsIds.add(String(m.workspaceId));
    }

    const missingWsIds = Array.from(wsIds).filter((id) => !wsMap.has(id));
    if (missingWsIds.length > 0) {
      const fetched = await Promise.all(
        missingWsIds.map((id) =>
          tablesDB
            .getRow({ databaseId: DATABASE_ID, tableId: TABLES.workspaces, rowId: id })
            .catch(() => null)
        )
      );
      for (const w of fetched) {
        if (w && (w as unknown as Record<string, unknown>).isDeleted !== true) {
          wsMap.set(String((w as unknown as Record<string, unknown>).$id), w as unknown as Record<string, unknown>);
        }
      }
    }

    const memberships = Array.from(wsMap.values()).map((ws) => {
      const wsId = String(ws.$id);
      const wsMembers = members.filter((m) => String(m.workspaceId) === wsId);
      const roleSet = new Set<FoundryRole>();
      let memberId: string | null = null;

      if (String(ws.ownerId) === caller.userId) roleSet.add('Owner');
      for (const m of wsMembers) {
        const rl = String(m.role || '') as FoundryRole;
        if (rl in ROLE_RANK) {
          roleSet.add(rl);
          if (!memberId) memberId = String(m.$id);
        }
      }
      const roles = Array.from(roleSet).sort((a, b) => ROLE_RANK[b] - ROLE_RANK[a]);
      return {
        workspace: ws,
        role: roles[0] || 'Operator',
        roles: roles.length ? roles : (['Operator'] as FoundryRole[]),
        memberId,
      };
    });

    return NextResponse.json({ memberships, members });
  } catch (err) {
    console.error('[api/my-workspaces]', err);
    return NextResponse.json({ error: 'Failed to load workspaces' }, { status: 500 });
  }
}
