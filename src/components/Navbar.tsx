"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  ShoppingBag,
  MessageCircle,
  User,
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  Car,
} from "lucide-react";
import { useStore, type ProductItem } from "@/context/StoreContext";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/categories", label: "Categories" },
  { href: "/products", label: "Shop All" },
  { href: "/services", label: "Cabs" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Help" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { settings, user, cartCount, cartSubtotal, setCartOpen, logout, waLink, lang, setLang } = useStore();
  const [searchTerm, setSearchTerm] = useState("");
  const [suggestions, setSuggestions] = useState<ProductItem[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const q = searchTerm.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products?search=${encodeURIComponent(q)}`);
        if (!res.ok) return;
        const data = await res.json();
        setSuggestions((data.products || []).slice(0, 5));
      } catch {
        setSuggestions([]);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    setSuggestions([]);
    setMobileOpen(false);
    router.push(`/products?search=${encodeURIComponent(searchTerm.trim())}`);
  };

  const portalPath =
    user?.role === "admin"
      ? "/admin"
      : user?.role === "manager"
      ? "/manager"
      : user?.role === "employee"
      ? "/employee"
      : user?.role === "delivery"
      ? "/delivery"
      : "/orders";

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#E5E8F0] shadow-xs">
      {/* Main Clean Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between gap-3 sm:gap-5">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <img
            src="/assets/attips-logo.jpg"
            alt="attips"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover border border-[#E5E8F0] shadow-xs"
          />
          <div>
            <div className="text-2xl sm:text-[26px] font-black tracking-tight text-[#3B006B] lowercase leading-none">
              {(settings.store_name || "attips").toLowerCase()}
            </div>
            <div className="text-[10px] font-semibold text-[#0C831F] mt-0.5">
              {settings.tagline}
            </div>
          </div>
        </Link>

        {/* Big Prominent Search Bar */}
        <div className="relative flex-1 max-w-xl hidden md:block">
          <form onSubmit={handleSearchSubmit}>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder='Search "tomatoes", "basmati rice", "chicken", "ghee"...'
              className="w-full pl-11 pr-4 py-2.5 text-sm rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] focus:bg-white focus:outline-none focus:border-[#3B006B] transition-colors"
            />
            <Search className="w-4 h-4 text-[#64748B] absolute left-4 top-1/2 -translate-y-1/2" />
          </form>
          {suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-[#E5E8F0] rounded-2xl shadow-xl overflow-hidden z-50">
              {suggestions.map((p) => (
                <Link
                  key={p.id}
                  href={`/product/${p.slug}`}
                  onClick={() => {
                    setSuggestions([]);
                    setSearchTerm("");
                  }}
                  className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#F4F6FB] border-b border-[#F1F5F9] last:border-b-0"
                >
                  <img src={p.image_url} alt={p.name} className="w-10 h-10 rounded-lg object-cover bg-[#F4F6FB]" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-[#1A1D21] truncate">{p.name}</div>
                    <div className="text-xs text-[#64748B]">
                      {p.unit} • <span className="font-bold text-[#0C831F]">₹{p.price}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Simple Navigation Links */}
        <nav className="hidden xl:flex items-center gap-5">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-semibold whitespace-nowrap transition-colors ${
                  active ? "text-[#FF3269]" : "text-[#334155] hover:text-[#3B006B]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "te" : "en")}
            title="Switch Language (English / తెలుగు)"
            className="hidden md:inline-flex items-center px-2.5 py-1.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-[11px] font-extrabold text-[#3B006B] hover:border-[#3B006B] cursor-pointer"
          >
            {lang === "en" ? "తెలుగు" : "EN"}
          </button>
          <a
            href={waLink("Hello ATTIPS! I have a quick question.")}
            target="_blank"
            rel="noopener noreferrer"
            title={`WhatsApp ${settings.whatsapp_display}`}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F0FDF4] text-[#0C831F] text-xs font-extrabold hover:bg-[#DCFCE7]"
          >
            <MessageCircle className="w-4 h-4 text-[#25D366]" />
            <span className="hidden lg:inline">WhatsApp</span>
          </a>
          <Link
            href="/services"
            className="hidden sm:inline-flex xl:hidden items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F4F6FB] text-xs font-bold text-[#3B006B]"
          >
            <Car className="w-4 h-4 text-[#FF3269]" />
            <span>Cabs</span>
          </Link>

          {user ? (
            <div className="hidden sm:flex items-center gap-1.5">
              <Link
                href={portalPath}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F3E8FF] text-xs font-bold text-[#3B006B] hover:bg-[#E9D5FF]"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>{user.role === "customer" ? "Orders" : user.role.toUpperCase()}</span>
              </Link>
              <button
                onClick={logout}
                title="Sign out"
                className="p-2 rounded-xl bg-[#F4F6FB] text-[#475569] hover:text-[#FF3269] cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold text-[#1A1D21] hover:bg-[#F4F6FB]"
            >
              <User className="w-4 h-4 text-[#3B006B]" />
              <span>Login</span>
            </Link>
          )}

          {/* Crisp Blinkit/Zepto Cart Button */}
          <button
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0C831F] text-white text-xs sm:text-sm font-extrabold hover:bg-[#0A6E1A] transition-colors cursor-pointer shadow-sm"
            aria-label="Open cart"
          >
            <ShoppingBag className="w-4 h-4" />
            {cartCount > 0 ? (
              <span>
                {cartCount} {cartCount === 1 ? "item" : "items"} • ₹{cartSubtotal.toFixed(0)}
              </span>
            ) : (
              <span>My Cart</span>
            )}
          </button>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="xl:hidden p-2 rounded-xl bg-[#F4F6FB] text-[#1A1D21]"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Search Bar Always Visible */}
      <div className="md:hidden px-4 pb-3">
        <form onSubmit={handleSearchSubmit} className="relative">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search vegetables, groceries, meat..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] focus:bg-white focus:outline-none focus:border-[#3B006B]"
          />
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
        </form>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-[#E5E8F0] bg-white px-4 py-4 grid grid-cols-2 gap-2">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2.5 rounded-xl bg-[#F4F6FB] text-sm font-semibold text-[#1A1D21]"
            >
              {link.label}
            </Link>
          ))}
          {user ? (
            <Link
              href={portalPath}
              onClick={() => setMobileOpen(false)}
              className="col-span-2 px-3 py-2.5 rounded-xl bg-[#3B006B] text-white text-sm font-bold text-center"
            >
              Open {user.role.toUpperCase()} Portal
            </Link>
          ) : (
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="col-span-2 px-3 py-2.5 rounded-xl bg-[#3B006B] text-white text-sm font-bold text-center"
            >
              Sign In / Register
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
