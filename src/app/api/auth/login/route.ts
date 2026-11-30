import { NextRequest, NextResponse } from "next/server";
import { asBool, dbGet } from "@/lib/db-adapter";
import { getSessionCookieConfig, signSessionToken, verifyPassword, type UserRole } from "@/lib/auth";
import { getPermissionsMapForRole, jsonError } from "@/lib/api-helpers";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const identifier = String(body.email || body.identifier || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!identifier || !password) {
      return jsonError("Email/phone and password are required", 400);
    }

    const ip = getClientIp(req);
    const limit = checkRateLimit(`login:${ip}:${identifier}`, 12, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please wait a few minutes and try again." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const user = await dbGet<{
      id: string;
      email: string;
      phone: string | null;
      full_name: string;
      password_hash: string;
      role: UserRole;
      is_active: boolean | number;
    }>(
      `SELECT id, email, phone, full_name, password_hash, role, is_active
       FROM users
       WHERE lower(email) = ? OR phone = ?`,
      [identifier, identifier]
    );

    if (!user || !verifyPassword(password, user.password_hash)) {
      return jsonError("Invalid credentials", 401);
    }
    if (!asBool(user.is_active)) {
      return jsonError("This account has been deactivated by an administrator", 403);
    }

    const token = signSessionToken({
      id: user.id,
      email: user.email,
      phone: user.phone,
      full_name: user.full_name,
      role: user.role,
    });

    const res = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        full_name: user.full_name,
        role: user.role,
      },
      permissions: await getPermissionsMapForRole(user.role),
    });
    res.cookies.set(getSessionCookieConfig(token));
    return res;
  } catch {
    return jsonError("Unable to process login", 500);
  }
}
