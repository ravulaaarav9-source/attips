import { NextRequest, NextResponse } from "next/server";
import { dbAll, dbGet, dbRun, uid } from "@/lib/db-adapter";
import { getSessionUser } from "@/lib/auth";
import { checkRolePermission, getStoreSettingsMap, jsonError } from "@/lib/api-helpers";
import { buildWhatsAppLink, dispatchWhatsAppCloudMessage, formatWhatsAppDigits } from "@/lib/whatsapp";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const RIDE_BASE_FARES: Record<string, number> = {
  "City Hatchback": 180,
  "Luxury Sedan": 320,
  "Executive SUV": 520,
  "Airport Transfer": 1150,
};

export async function GET(req: NextRequest) {
  const bookingCode = req.nextUrl.searchParams.get("bookingCode")?.trim().toUpperCase();
  const phone = req.nextUrl.searchParams.get("phone")?.trim();

  if (bookingCode) {
    const booking = await dbGet("SELECT * FROM cab_bookings WHERE upper(booking_code) = ?", [
      bookingCode,
    ]);
    return NextResponse.json({ bookings: booking ? [booking] : [] });
  }

  if (phone) {
    const bookings = await dbAll(
      "SELECT * FROM cab_bookings WHERE customer_phone LIKE ? ORDER BY created_at DESC",
      [`%${phone.slice(-6)}%`]
    );
    return NextResponse.json({ bookings });
  }

  const session = await getSessionUser();
  if (!session || !(await checkRolePermission(session.role, "cabs", "view"))) {
    return jsonError("Provide bookingCode or phone to check cab status", 401);
  }

  const bookings = await dbAll("SELECT * FROM cab_bookings ORDER BY created_at DESC");
  return NextResponse.json({ bookings });
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const limit = checkRateLimit(`cab_create:${ip}`, 20, 10 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many cab booking requests. Please wait a moment." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const body = await req.json();
    const customerName = String(body.customer_name || "").trim();
    const customerPhone = String(body.customer_phone || "").trim();
    const pickup = String(body.pickup_location || "").trim();
    const destination = String(body.destination || "").trim();
    const rideType = String(body.ride_type || "Luxury Sedan").trim();
    const notes = String(body.notes || "").trim();

    if (!customerName || !customerPhone || !pickup || !destination) {
      return jsonError("Name, phone, pickup location, and destination are required", 400);
    }

    const estimatedFare = RIDE_BASE_FARES[rideType] || 320;
    const bookingId = uid();
    const bookingCode = `CAB-${Math.floor(100 + Math.random() * 899)}`;

    await dbRun(
      `INSERT INTO cab_bookings (
        id, booking_code, customer_name, customer_phone,
        pickup_location, destination, ride_type, estimated_fare,
        status, whatsapp_sent, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'requested', TRUE, ?)`,
      [bookingId, bookingCode, customerName, customerPhone, pickup, destination, rideType, estimatedFare, notes || null]
    );

    const settings = await getStoreSettingsMap();
    const waDigits = formatWhatsAppDigits(settings.whatsapp_number);
    const waMsg =
      `Hello ATTIPS Cab Desk! New Booking *${bookingCode}*\n` +
      `Passenger: ${customerName} (${customerPhone})\n` +
      `Pickup: ${pickup}\n` +
      `Destination: ${destination}\n` +
      `Ride: ${rideType} (Est. ₹${estimatedFare})\n` +
      (notes ? `Notes: ${notes}\n` : "") +
      `Please confirm my cab.`;

    await dispatchWhatsAppCloudMessage({ to: waDigits, message: waMsg });
    await dbRun(
      "INSERT INTO whatsapp_logs (id, recipient, context, message, mode, status) VALUES (?, ?, ?, ?, 'wa_me_fallback', 'sent')",
      [uid(), waDigits, `cab:${bookingCode}`, waMsg]
    );

    const created = await dbGet("SELECT * FROM cab_bookings WHERE id = ?", [bookingId]);
    return NextResponse.json(
      {
        booking: created,
        whatsapp_url: buildWhatsAppLink(waDigits, waMsg),
      },
      { status: 201 }
    );
  } catch {
    return jsonError("Failed to create cab booking", 500);
  }
}
