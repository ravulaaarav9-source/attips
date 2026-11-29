import { NextResponse } from "next/server";
import { getSessionUser, type SessionUser, type UserRole } from "./auth";
import { asBool, dbAll, dbGet } from "./db-adapter";

export type PermissionAction = "view" | "create" | "edit" | "delete";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function requireUser(): Promise<
  { user: SessionUser; error?: undefined } | { user?: undefined; error: NextResponse }
> {
  const session = await getSessionUser();
  if (!session) {
    return { error: jsonError("Authentication required", 401) };
  }
  const dbUser = await dbGet<{
    id: string;
    email: string;
    phone: string | null;
    full_name: string;
    role: UserRole;
    is_active: boolean | number;
  }>("SELECT id, email, phone, full_name, role, is_active FROM users WHERE id = ?", [session.id]);

  if (!dbUser || !asBool(dbUser.is_active)) {
    return { error: jsonError("Account inactive or unavailable", 401) };
  }
  return {
    user: {
      id: dbUser.id,
      email: dbUser.email,
      phone: dbUser.phone,
      full_name: dbUser.full_name,
      role: dbUser.role,
      exp: session.exp,
    },
  };
}

export async function requireRoles(allowed: UserRole[]) {
  const auth = await requireUser();
  if (auth.error) return auth;
  if (!allowed.includes(auth.user.role)) {
    return { error: jsonError("Insufficient role permissions for this resource", 403) };
  }
  return auth;
}

export async function checkRolePermission(
  role: UserRole,
  moduleName: string,
  action: PermissionAction
): Promise<boolean> {
  if (role === "customer") return false;
  if (role === "admin" && (moduleName === "staff" || moduleName === "settings")) {
    return true;
  }
  const row = await dbGet<{
    can_view: boolean | number;
    can_create: boolean | number;
    can_edit: boolean | number;
    can_delete: boolean | number;
  }>(
    "SELECT can_view, can_create, can_edit, can_delete FROM roles_permissions WHERE role = ? AND module = ?",
    [role, moduleName]
  );

  if (!row) return false;
  if (action === "view") return asBool(row.can_view);
  if (action === "create") return asBool(row.can_create);
  if (action === "edit") return asBool(row.can_edit);
  if (action === "delete") return asBool(row.can_delete);
  return false;
}

export async function requirePermission(moduleName: string, action: PermissionAction) {
  const auth = await requireUser();
  if (auth.error) return auth;
  const allowed = await checkRolePermission(auth.user.role, moduleName, action);
  if (!allowed) {
    return {
      error: jsonError(
        `Permission denied: ${auth.user.role.toUpperCase()} lacks "${action}" permission on "${moduleName}".`,
        403
      ),
    };
  }
  return auth;
}

export async function getPermissionsMapForRole(
  role: UserRole
): Promise<Record<string, { view: boolean; create: boolean; edit: boolean; delete: boolean }>> {
  const rows = await dbAll<{
    module: string;
    can_view: boolean | number;
    can_create: boolean | number;
    can_edit: boolean | number;
    can_delete: boolean | number;
  }>(
    "SELECT module, can_view, can_create, can_edit, can_delete FROM roles_permissions WHERE role = ?",
    [role]
  );
  const map: Record<string, { view: boolean; create: boolean; edit: boolean; delete: boolean }> = {};
  for (const r of rows) {
    map[r.module] = {
      view: asBool(r.can_view),
      create: asBool(r.can_create),
      edit: asBool(r.can_edit),
      delete: asBool(r.can_delete),
    };
  }
  return map;
}

export async function getStoreSettingsMap(): Promise<Record<string, string>> {
  const rows = await dbAll<{ key: string; value: string }>(
    "SELECT key, value FROM store_settings"
  );
  const map: Record<string, string> = {};
  for (const r of rows) {
    map[r.key] = r.value;
  }
  return map;
}
