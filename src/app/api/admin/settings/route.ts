import { NextRequest, NextResponse } from "next/server";
import { dbAll, dbRun } from "@/lib/db-adapter";
import { getStoreSettingsMap, jsonError, requirePermission } from "@/lib/api-helpers";
import { formatWhatsAppDigits, formatWhatsAppDisplay } from "@/lib/whatsapp";

const ALLOWED_KEYS = [
  "store_name",
  "tagline",
  "whatsapp_number",
  "whatsapp_display",
  "secondary_phone",
  "delivery_charge",
  "free_delivery_threshold",
  "min_order_amount",
  "upi_id",
  "store_address",
  "store_email",
  "store_hours",
  "serviceable_areas",
  "maintenance_mode",
  "terms_text",
  "privacy_text",
  "hero_title",
  "hero_subtitle",
  "about_text",
];

export async function GET() {
  const auth = await requirePermission("settings", "view");
  if (auth.error) return auth.error;

  const settings = await getStoreSettingsMap();
  const whatsappLogs = await dbAll("SELECT * FROM whatsapp_logs ORDER BY created_at DESC LIMIT 20");

  return NextResponse.json({ settings, whatsappLogs });
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePermission("settings", "edit");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const nowIso = new Date().toISOString();
    const upsertSql = `
      INSERT INTO store_settings (key, value, updated_by, updated_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET
        value = excluded.value,
        updated_by = excluded.updated_by,
        updated_at = excluded.updated_at
    `;

    for (const key of ALLOWED_KEYS) {
      if (body[key] !== undefined) {
        let val = String(body[key]).trim();
        if (key === "whatsapp_number") {
          val = formatWhatsAppDigits(val);
          await dbRun(upsertSql, ["whatsapp_display", formatWhatsAppDisplay(val), auth.user.id, nowIso]);
        }
        await dbRun(upsertSql, [key, val, auth.user.id, nowIso]);
      }
    }

    return NextResponse.json({ settings: await getStoreSettingsMap() });
  } catch {
    return jsonError("Failed to save store settings", 500);
  }
}
