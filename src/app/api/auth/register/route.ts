import { NextRequest, NextResponse } from "next/server";
import { dbGet, dbRun, uid } from "@/lib/db-adapter";
import { getSessionCookieConfig, hashPassword, signSessionToken } from "@/lib/auth";
import { jsonError } from "@/lib/api-helpers";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const limit = checkRateLimit(`register:${ip}`, 15, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again shortly." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const body = await req.json();
    const fullName = String(body.full_name || body.name || "").trim();
    const rawEmail = String(body.email || "").trim().toLowerCase();
    const rawPhone = String(body.phone || "").trim();
    const password = String(body.password || "");
    const address = String(body.default_address || "").trim();

    const phoneDigits = rawPhone.replace(/\D/g, "");
    const last10 = phoneDigits.length >= 10 ? phoneDigits.slice(-10) : phoneDigits;

    if (!fullName || last10.length < 10 || password.length < 6) {
      return jsonError("Full name, a valid 10-digit phone number, and a password (6+ characters) are required", 400);
    }

    if (rawEmail && !EMAIL_RE.test(rawEmail)) {
      return jsonError("Please enter a valid email address or leave email blank", 400);
    }

    const normalizedPhone = phoneDigits.length === 10 ? `+91${phoneDigits}` : `+${phoneDigits}`;
    const storedEmail = rawEmail || `${last10}@phone.attips.local`;

    // Check existing user by phone digits OR email
    const existingByPhone = await dbGet<{ id: string }>(
      `SELECT id FROM users
       WHERE REPLACE(REPLACE(REPLACE(REPLACE(COALESCE(phone, ''), ' ', ''), '-', ''), '+', ''), '(', '') LIKE ?
       LIMIT 1`,
      [`%${last10}`]
    );
    if (existingByPhone) {
      return NextResponse.json(
        {
          error: "An account with this phone number already exists. Please sign in or ask Admin to reset your password.",
          existingAccount: true,
        },
        { status: 409 }
      );
    }

    const existingByEmail = await dbGet<{ id: string }>(
      "SELECT id FROM users WHERE lower(email) = ? LIMIT 1",
      [storedEmail]
    );
    if (existingByEmail) {
      return NextResponse.json(
        {
          error: "An account with this email already exists. Please sign in instead.",
          existingAccount: true,
        },
        { status: 409 }
      );
    }

    const userId = uid();
    await dbRun(
      `INSERT INTO users (id, email, phone, full_name, password_hash, role, is_active)
       VALUES (?, ?, ?, ?, ?, 'customer', TRUE)`,
      [userId, storedEmail, normalizedPhone, fullName, hashPassword(password)]
    );

    // Link existing guest customer record with same phone if present, else create one
    const existingCustomer = await dbGet<{ id: string }>(
      `SELECT id FROM customers
       WHERE REPLACE(REPLACE(REPLACE(REPLACE(COALESCE(phone, ''), ' ', ''), '-', ''), '+', ''), '(', '') LIKE ?
       LIMIT 1`,
      [`%${last10}`]
    );

    if (existingCustomer) {
      await dbRun(
        `UPDATE customers
         SET user_id = ?, name = ?, phone = ?, email = COALESCE(?, email), default_address = COALESCE(?, default_address)
         WHERE id = ?`,
        [userId, fullName, normalizedPhone, rawEmail || null, address || null, existingCustomer.id]
      );
    } else {
      await dbRun(
        `INSERT INTO customers (id, user_id, name, phone, email, default_address, total_orders)
         VALUES (?, ?, ?, ?, ?, ?, 0)`,
        [uid(), userId, fullName, normalizedPhone, rawEmail || null, address || null]
      );
    }

    const token = signSessionToken({
      id: userId,
      email: storedEmail,
      phone: normalizedPhone,
      full_name: fullName,
      role: "customer",
    });

    const res = NextResponse.json(
      {
        welcome_message: `Welcome to attips, ${fullName}!`,
        user: {
          id: userId,
          email: storedEmail,
          phone: normalizedPhone,
          full_name: fullName,
          role: "customer",
        },
      },
      { status: 201 }
    );
    res.cookies.set(getSessionCookieConfig(token));
    return res;
  } catch {
    return jsonError("Registration failed — please verify your details and try again", 500);
  }
}
