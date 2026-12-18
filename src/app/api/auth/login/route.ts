import { NextRequest, NextResponse } from "next/server";
import { asBool, dbGet } from "@/lib/db-adapter";
import { getSessionCookieConfig, signSessionToken, verifyPassword, type UserRole } from "@/lib/auth";
import { getPermissionsMapForRole, jsonError } from "@/lib/api-helpers";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawIdentifier = String(body.email || body.identifier || body.phone || "").trim();
    const identifier = rawIdentifier.toLowerCase();
    const password = String(body.password || "");

    if (!identifier || !password) {
      return jsonError("Phone number or email, and password are required", 400);
    }

    const ip = getClientIp(req);
    const limit = checkRateLimit(`login:${ip}:${identifier}`, 15, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please wait a few minutes and try again." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const digits = rawIdentifier.replace(/\D/g, "");
    const last10 = digits.length >= 10 ? digits.slice(-10) : digits;

    let user = await dbGet<{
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
       WHERE lower(email) = ? OR phone = ?
       LIMIT 1`,
      [identifier, rawIdentifier]
    );

    if (!user && digits.length >= 7) {
      user = await dbGet(
        `SELECT id, email, phone, full_name, password_hash, role, is_active
         FROM users
         WHERE REPLACE(REPLACE(REPLACE(REPLACE(COALESCE(phone, ''), ' ', ''), '-', ''), '+', ''), '(', '') = ?
            OR REPLACE(REPLACE(REPLACE(REPLACE(COALESCE(phone, ''), ' ', ''), '-', ''), '+', ''), '(', '') LIKE ?
         ORDER BY created_at DESC
         LIMIT 1`,
        [digits, `%${last10}`]
      );
    }

    if (!user) {
      return jsonError("No account found with that phone number or email. Please check or create a new account.", 401);
    }

    if (!verifyPassword(password, user.password_hash)) {
      return jsonError("Incorrect password. Please try again or ask Admin for a password reset.", 401);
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
      welcome_message: `Welcome back, ${user.full_name}!`,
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
