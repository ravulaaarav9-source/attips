import { NextRequest, NextResponse } from "next/server";
import { dbGet, dbRun, uid } from "@/lib/db-adapter";
import { getSessionCookieConfig, hashPassword, signSessionToken } from "@/lib/auth";
import { jsonError } from "@/lib/api-helpers";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const limit = checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again shortly." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const body = await req.json();
    const fullName = String(body.full_name || body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const password = String(body.password || "");
    const address = String(body.default_address || "").trim();

    if (!fullName || !EMAIL_RE.test(email) || phone.length < 7 || password.length < 6) {
      return jsonError("Valid name, email, phone, and a password (6+ characters) are required", 400);
    }

    const existing = await dbGet("SELECT id FROM users WHERE lower(email) = ?", [email]);
    if (existing) {
      return jsonError("An account with this email already exists", 409);
    }

    const userId = uid();
    const custId = uid();
    await dbRun(
      `INSERT INTO users (id, email, phone, full_name, password_hash, role, is_active)
       VALUES (?, ?, ?, ?, ?, 'customer', TRUE)`,
      [userId, email, phone, fullName, hashPassword(password)]
    );

    await dbRun(
      `INSERT INTO customers (id, user_id, name, phone, email, default_address, total_orders)
       VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [custId, userId, fullName, phone, email, address || null]
    );

    const token = signSessionToken({
      id: userId,
      email,
      phone,
      full_name: fullName,
      role: "customer",
    });

    const res = NextResponse.json(
      {
        user: {
          id: userId,
          email,
          phone,
          full_name: fullName,
          role: "customer",
        },
      },
      { status: 201 }
    );
    res.cookies.set(getSessionCookieConfig(token));
    return res;
  } catch {
    return jsonError("Registration failed", 500);
  }
}
