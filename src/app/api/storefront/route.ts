import { NextRequest, NextResponse } from "next/server";
import { dbAll } from "@/lib/db-adapter";
import { getStoreSettingsMap } from "@/lib/api-helpers";
import { formatWhatsAppDigits, formatWhatsAppDisplay } from "@/lib/whatsapp";

export async function GET(req: NextRequest) {
  const [settings, categories, products, offers, banners, testimonials] = await Promise.all([
    getStoreSettingsMap(),
    dbAll(
      `SELECT c.id, c.name, c.slug, c.description, c.image_url, c.display_order,
              (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = TRUE) as product_count
       FROM categories c
       WHERE c.is_active = TRUE
       ORDER BY c.display_order ASC, c.name ASC`
    ),
    dbAll<{
      id: string;
      category_id: string;
      category_name: string;
      category_slug: string;
      name: string;
      slug: string;
      description: string;
      price: number;
      mrp: number | null;
      unit: string;
      image_url: string;
      is_featured: number | boolean;
      sku: string | null;
      brand: string | null;
      subcategory: string | null;
      gst_rate: number | null;
      expiry_date: string | null;
      specifications: string | null;
      quantity_available: number;
    }>(
      `SELECT p.id, p.category_id, c.name as category_name, c.slug as category_slug,
              p.name, p.slug, p.description, p.price, p.mrp, p.unit, p.image_url,
              p.is_featured, p.sku, p.brand, p.subcategory, p.gst_rate, p.expiry_date, p.specifications,
              COALESCE(i.quantity_available, 0) as quantity_available
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN inventory i ON i.product_id = p.id
       WHERE p.is_active = TRUE AND c.is_active = TRUE
       ORDER BY p.is_featured DESC, p.name ASC`
    ),
    dbAll(
      `SELECT id, code, title, description, discount_type, discount_value, min_order_amount, banner_badge, expires_at
       FROM offers
       WHERE is_active = TRUE
       ORDER BY min_order_amount ASC`
    ),
    dbAll(
      `SELECT id, title, subtitle, badge, cta_text, cta_link, image_url, display_order
       FROM banners
       WHERE is_active = TRUE
       ORDER BY display_order ASC`
    ),
    dbAll(
      `SELECT id, customer_name, neighborhood, rating, quote
       FROM testimonials
       WHERE is_active = TRUE`
    ),
  ]);

  const featuredProducts = products
    .filter((p) => p.is_featured === true || p.is_featured === 1)
    .slice(0, 12);

  const waDigits = formatWhatsAppDigits(settings.whatsapp_number || "917780339449");
  const bypassCache = req.nextUrl.searchParams.has("fresh");

  return NextResponse.json(
    {
      settings: {
        store_name: settings.store_name || "attips",
        tagline: settings.tagline || "Everything at Your Fingertips.",
        whatsapp_number: waDigits,
        whatsapp_display: settings.whatsapp_display || formatWhatsAppDisplay(waDigits),
        secondary_phone: settings.secondary_phone || "+91 7780339559",
        delivery_charge: Number(settings.delivery_charge ?? 40),
        free_delivery_threshold: Number(settings.free_delivery_threshold ?? 499),
        min_order_amount: Number(settings.min_order_amount ?? 0),
        upi_id: settings.upi_id || "attips@icici",
        store_address: settings.store_address || "Ground Floor, Bus Stand Rd, Usha Bala Nagar, Nuzividu, Andhra Pradesh 521201",
        store_email: settings.store_email || "attipsproducts@gmail.com",
        store_hours: settings.store_hours || "",
        serviceable_areas: settings.serviceable_areas || "",
        maintenance_mode: settings.maintenance_mode === "true",
        terms_text: settings.terms_text || "",
        privacy_text: settings.privacy_text || "",
        hero_title: settings.hero_title || "Everyday Elegance, Delivered at Dawn.",
        hero_subtitle: settings.hero_subtitle || "",
        about_text: settings.about_text || "",
        razorpay_enabled: false,
        razorpay_key_id: null,
        google_maps_key: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || null,
      },
      categories,
      products,
      featuredProducts,
      offers,
      banners,
      testimonials,
    },
    {
      headers: bypassCache
        ? { "Cache-Control": "no-store" }
        : {
            "Cache-Control": "public, max-age=15, stale-while-revalidate=120",
            "Netlify-CDN-Cache-Control": "public, durable, max-age=20, stale-while-revalidate=300",
            "Netlify-Cache-Tag": "storefront",
          },
    }
  );
}
