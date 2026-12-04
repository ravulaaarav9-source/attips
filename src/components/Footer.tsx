"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MapPin, Phone, Mail, MessageCircle } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export function Footer() {
  const pathname = usePathname();
  const { settings, categories, waLink } = useStore();
  const brandName = (settings.store_name || "attips").toLowerCase();

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <footer className="bg-[#1A1D21] text-white mt-16 pb-20 sm:pb-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <img
              src="/assets/attips-logo.jpg"
              alt="attips"
              className="w-11 h-11 rounded-xl object-cover border border-white/20"
            />
            <div>
              <div className="text-2xl font-black tracking-tight text-white lowercase leading-none">
                {brandName}
              </div>
              <div className="text-[11px] text-[#F8CB46] font-semibold mt-1">{settings.tagline}</div>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
            Groceries, fresh vegetables, chilled meats, daily essentials, and local cabs—delivered fast and simple.
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href={waLink("Hello attips! I need help.")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#25D366] text-white text-xs font-extrabold hover:brightness-95"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp {settings.whatsapp_display}</span>
            </a>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-extrabold uppercase tracking-wider text-[#F8CB46] mb-4">
            Categories
          </h4>
          <ul className="space-y-2 text-sm text-white/80">
            {categories.map((cat) => (
              <li key={cat.id}>
                <Link href={`/products?category=${cat.slug}`} className="hover:text-[#F8CB46]">
                  {cat.name}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/services" className="hover:text-[#F8CB46]">
                Cab Services
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-extrabold uppercase tracking-wider text-[#F8CB46] mb-4">
            Quick Links & Portals
          </h4>
          <ul className="space-y-2 text-sm text-white/80">
            <li>
              <Link href="/products" className="hover:text-[#F8CB46]">Shop All</Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-[#F8CB46]">About Us</Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-[#F8CB46]">Contact Support</Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-[#F8CB46]">Privacy & Terms</Link>
            </li>
            <li className="pt-2 border-t border-white/10 text-[11px] text-[#F8CB46] uppercase font-bold">
              Staff Portals
            </li>
            <li className="flex flex-wrap gap-3 text-xs">
              <Link href="/admin" className="hover:text-[#F8CB46]">Admin</Link>
              <Link href="/manager" className="hover:text-[#F8CB46]">Manager</Link>
              <Link href="/employee" className="hover:text-[#F8CB46]">Employee</Link>
              <Link href="/delivery" className="hover:text-[#F8CB46]">Delivery</Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-extrabold uppercase tracking-wider text-[#F8CB46] mb-4">
            Store Contact
          </h4>
          <ul className="space-y-2.5 text-xs sm:text-sm text-white/80">
            <li className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#F8CB46] shrink-0 mt-0.5" />
              <span>{settings.store_address}</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#F8CB46] shrink-0" />
              <span>{settings.whatsapp_display} / {settings.secondary_phone || "+91 77803 39559"}</span>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#F8CB46] shrink-0" />
              <span>{settings.store_email}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 px-4 text-center text-xs text-white/55">
        © {new Date().getFullYear()} {settings.store_name} — {settings.tagline}
      </div>
    </footer>
  );
}
