import { NextResponse } from "next/server";
import { dbAll } from "@/lib/db-adapter";
import { getStoreSettingsMap } from "@/lib/api-helpers";
import { formatWhatsAppDigits, formatWhatsAppDisplay } from "@/lib/whatsapp";

export async function GET() {
  const settings = await getStoreSettingsMap();

  const categories = await dbAll(
    `SELECT c.id, c.name, c.slug, c.description, c.image_url, c.display_order,
            (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = TRUE) as product_count
     FROM categories c
     WHERE c.is_active = TRUE
     ORDER BY c.display_order ASC, c.name ASC`
  );

  const featuredProducts = await dbAll(
    `SELECT p.id, p.category_id, c.name as category_name, c.slug as category_slug,
            p.name, p.slug, p.description, p.price, p.mrp, p.unit, p.image_url,
            p.is_featured, COALESCE(i.quantity_available, 0) as quantity_available
     FROM products p
     JOIN categories c ON c.id = p.category_id
     LEFT JOIN inventory i ON i.product_id = p.id
     WHERE p.is_active = TRUE AND p.is_featured = TRUE
     ORDER BY p.created_at DESC
     LIMIT 12`
  );

  const offers = await dbAll(
    `SELECT id, code, title, description, discount_type, discount_value, min_order_amount, banner_badge, expires_at
     FROM offers
     WHERE is_active = TRUE
     ORDER BY min_order_amount ASC`
  );

  const banners = await dbAll(
    `SELECT id, title, subtitle, badge, cta_text, cta_link, image_url, display_order
     FROM banners
     WHERE is_active = TRUE
     ORDER BY display_order ASC`
  );

  const testimonials = await dbAll(
    `SELECT id, customer_name, neighborhood, rating, quote
     FROM testimonials
     WHERE is_active = TRUE`
  );

  const waDigits = formatWhatsAppDigits(settings.whatsapp_number);

  return NextResponse.json({
    settings: {
      store_name: settings.store_name || "ATTIPS",
      tagline: settings.tagline || "Everything at Your Fingertips.",
      whatsapp_number: waDigits,
      whatsapp_display: settings.whatsapp_display || formatWhatsAppDisplay(waDigits),
      delivery_charge: Number(settings.delivery_charge ?? 40),
      free_delivery_threshold: Number(settings.free_delivery_threshold ?? 499),
      upi_id: settings.upi_id || "attips@icici",
      store_address: settings.store_address || "",
      store_email: settings.store_email || "attipsproducts@gmail.com",
      store_hours: settings.store_hours || "",
      hero_title: settings.hero_title || "Everyday Elegance, Delivered at Dawn.",
      hero_subtitle: settings.hero_subtitle || "",
      about_text: settings.about_text || "",
      razorpay_enabled: Boolean(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID),
      razorpay_key_id: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || null,
      google_maps_key: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || null,
    },
    categories,
    featuredProducts,
    offers,
    banners,
    testimonials,
  });
}
