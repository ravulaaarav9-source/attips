"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Car,
  MessageCircle,
  Star,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "@/components/ProductCard";

export default function HomePage() {
  const {
    settings,
    categories,
    products: catalogProducts,
    featuredProducts,
    banners,
    testimonials,
    recentlyViewed,
    user,
    lang,
    waLink,
  } = useStore();

  const [activeTab, setActiveTab] = useState("all");

  const displayProducts =
    activeTab === "all"
      ? catalogProducts.length > 0
        ? catalogProducts.slice(0, 12)
        : featuredProducts
      : catalogProducts.filter((p) => p.category_slug === activeTab);

  const heroBanner = banners[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-10">
      {user && (
        <div className="rounded-2xl bg-gradient-to-r from-[#F3E8FF] via-[#FFF1F5] to-[#DCFCE7] border border-[#E5E8F0] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
          <div className="text-xs sm:text-sm font-bold text-[#1A1D21]">
            👋 {lang === "te" ? "స్వాగతం" : "Welcome back"},{" "}
            <span className="text-[#3B006B] font-black">{user.full_name}</span>!{" "}
            <span className="font-medium text-[#475569]">
              {lang === "te"
                ? "ఈరోజు తాజా నిత్యావసరాలు ఆర్డర్ చేయండి."
                : "Everything at your Fingertips — fast WhatsApp ordering & live tracking ready."}
            </span>
          </div>
          <Link
            href="/orders"
            className="text-xs font-extrabold text-[#3B006B] hover:underline whitespace-nowrap"
          >
            My Orders & Wishlist →
          </Link>
        </div>
      )}
      {settings.maintenance_mode && (
        <div className="rounded-2xl bg-amber-50 border border-amber-300 px-4 py-3 text-xs sm:text-sm font-bold text-amber-900 flex flex-wrap items-center justify-between gap-2">
          <span>
            {lang === "te"
              ? "స్టోర్ ప్రస్తుతం నిర్వహణలో ఉంది — అత్యవసర ఆర్డర్ల కోసం WhatsApp లో సంప్రదించండి."
              : "Store maintenance notice active — WhatsApp desk remains open for urgent local orders."}
          </span>
          <a
            href={waLink("Hello attips! Urgent order inquiry.")}
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-extrabold text-[#0C831F]"
          >
            {settings.whatsapp_display}
          </a>
        </div>
      )}
      {/* 1. COMPACT BLINKIT/ZEPTO HERO BANNER */}
      <section className="rounded-3xl bg-gradient-to-r from-[#3B006B] via-[#530F8C] to-[#FF3269] text-white p-6 sm:p-10 shadow-lg grid lg:grid-cols-12 gap-6 items-center overflow-hidden">
        <div className="lg:col-span-7 space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F8CB46] text-[#1A1D21] text-xs font-extrabold">
            <span>{settings.store_name} • {settings.tagline}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black leading-tight">
            {settings.hero_title}
          </h1>

          <p className="text-sm sm:text-base text-white/85 max-w-xl">
            Fresh vegetables, groceries, meats & everyday essentials—plus instant local cabs at your fingertips.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#F8CB46] text-[#1A1D21] font-extrabold text-sm hover:brightness-95 shadow-md"
            >
              <span>Shop Now</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/services"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/15 border border-white/25 text-white font-bold text-sm hover:bg-white/25"
            >
              <Car className="w-4 h-4 text-[#F8CB46]" />
              <span>Book a Cab</span>
            </Link>
            <a
              href={waLink("Hello ATTIPS! I want to place a quick order.")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#25D366] text-white font-extrabold text-sm hover:brightness-95"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp Order</span>
            </a>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-2xl overflow-hidden bg-white/10 border border-white/20 backdrop-blur-xs shadow-xl">
            <img
              src={heroBanner?.image_url || "/assets/hero-harvest.jpg"}
              alt="ATTIPS Express"
              fetchPriority="high"
              decoding="async"
              className="w-full h-56 sm:h-64 object-cover"
            />
          </div>
        </div>
      </section>

      {/* 2. ONE-TAP CATEGORY QUICK TILES */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl font-black text-[#1A1D21]">
            {lang === "te" ? "వర్గాల వారీగా కొనండి" : "Shop by Category"}
          </h2>
          <Link href="/categories" className="text-xs sm:text-sm font-extrabold text-[#0C831F] hover:underline">
            {lang === "te" ? "అన్నీ చూడండి →" : "See all →"}
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/products?category=${cat.slug}`}
              className="group bg-white border border-[#E5E8F0] rounded-2xl p-3 text-center hover:border-[#3B006B] hover:shadow-md transition-all"
            >
              <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#F4F6FB] mb-2.5">
                <img
                  src={cat.image_url}
                  alt={cat.name}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
              </div>
              <div className="font-extrabold text-sm text-[#1A1D21]">{cat.name}</div>
              <div className="text-[11px] font-semibold text-[#0C831F]">
                {cat.product_count ?? 6} items
              </div>
            </Link>
          ))}

          {/* Cab Tile */}
          <Link
            href="/services"
            className="group bg-gradient-to-br from-[#3B006B] to-[#5B1199] text-white rounded-2xl p-3 text-center hover:shadow-md transition-all col-span-2 sm:col-span-1"
          >
            <div className="aspect-[4/3] rounded-xl overflow-hidden bg-white/10 mb-2.5">
              <img
                src="/assets/hero-cab.jpg"
                alt="Book a Cab"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
              />
            </div>
            <div className="font-extrabold text-sm">Local Cabs</div>
            <div className="text-[11px] font-semibold text-[#F8CB46]">Instant Pickup</div>
          </Link>
        </div>
      </section>

      {/* 3. INSTANT FILTERABLE PRODUCT GRID (ADD IN 1 CLICK) */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-[#1A1D21]">
              Fresh & Ready to Deliver
            </h2>
            <p className="text-xs text-[#64748B]">Tap ADD on any item—checkout via WhatsApp in seconds</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveTab("all")}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                activeTab === "all"
                  ? "bg-[#3B006B] text-white"
                  : "bg-white border border-[#E5E8F0] text-[#1A1D21] hover:border-[#3B006B]"
              }`}
            >
              Popular Picks
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setActiveTab(c.slug)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                  activeTab === c.slug
                    ? "bg-[#3B006B] text-white"
                    : "bg-white border border-[#E5E8F0] text-[#1A1D21] hover:border-[#3B006B]"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {displayProducts.map((prod) => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>

        <div className="text-center pt-2">
          <Link
            href="/products"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white border border-[#E5E8F0] text-sm font-extrabold text-[#3B006B] hover:border-[#3B006B] shadow-xs"
          >
            <span>
              {lang === "te"
                ? `మొత్తం ${catalogProducts.length || 24} ఉత్పత్తులు చూడండి`
                : `Browse All ${catalogProducts.length || 24} Products`}
            </span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {recentlyViewed.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl sm:text-2xl font-black text-[#1A1D21]">
              {lang === "te" ? "ఇటీవల చూసినవి" : "Recently Viewed"}
            </h2>
            <Link href="/orders#wishlist" className="text-xs sm:text-sm font-extrabold text-[#3B006B] hover:underline">
              Saved Wishlist →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5">
            {recentlyViewed.slice(0, 4).map((prod) => (
              <ProductCard key={`recent-${prod.id}`} product={prod} />
            ))}
          </div>
        </section>
      )}

      {/* 4. HAPPY CUSTOMERS */}
      <section className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-black text-[#1A1D21]">Loved by Locals</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {testimonials.map((t) => (
            <div
              key={t.id}
              className="bg-white border border-[#E5E8F0] rounded-2xl p-5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex gap-0.5 text-[#F8CB46]">
                  {Array.from({ length: t.rating }).map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-[#F8CB46]" />
                  ))}
                </div>
                <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">“{t.quote}”</p>
              </div>
              <div className="text-xs font-bold text-[#1A1D21]">
                {t.customer_name} <span className="font-normal text-[#64748B]">• {t.neighborhood}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
