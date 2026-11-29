import { NextResponse } from "next/server";
import { getClearedSessionCookieConfig } from "@/lib/auth";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(getClearedSessionCookieConfig());
  return res;
}
