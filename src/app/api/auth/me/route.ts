import { NextResponse } from "next/server";
import { getSessionUser, type UserRole } from "@/lib/auth";
import { asBool, dbGet } from "@/lib/db-adapter";
import { getPermissionsMapForRole } from "@/lib/api-helpers";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ user: null, permissions: {} });
  }
  const user = await dbGet<{
    id: string;
    email: string;
    phone: string | null;
    full_name: string;
    role: UserRole;
    is_active: boolean | number;
  }>("SELECT id, email, phone, full_name, role, is_active FROM users WHERE id = ?", [session.id]);

  if (!user || !asBool(user.is_active)) {
    return NextResponse.json({ user: null, permissions: {} });
  }
  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      phone: user.phone,
      full_name: user.full_name,
      role: user.role,
    },
    permissions: await getPermissionsMapForRole(user.role),
  });
}
