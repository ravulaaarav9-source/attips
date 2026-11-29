"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag, ArrowRight } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export function StickyCartBar() {
  const pathname = usePathname();
  const { cartCount, cartSubtotal, setCartOpen } = useStore();

  if (
    cartCount === 0 ||
    pathname === "/checkout" ||
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/manager") ||
    pathname?.startsWith("/employee") ||
    pathname?.startsWith("/delivery")
  ) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-1/2 sm:-translate-x-1/2 sm:max-w-lg z-30 animate-fade-slide">
      <div className="rounded-2xl bg-[#0C831F] text-white px-4 py-3 shadow-2xl flex items-center justify-between gap-3 border border-white/20">
        <button
          onClick={() => setCartOpen(true)}
          className="flex items-center gap-3 text-left cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
            <ShoppingBag className="w-5 h-5 text-[#F8CB46]" />
          </div>
          <div>
            <div className="text-xs font-medium text-white/85">
              {cartCount} {cartCount === 1 ? "Item" : "Items"} in Cart
            </div>
            <div className="text-base font-extrabold leading-tight">₹{cartSubtotal.toFixed(0)}</div>
          </div>
        </button>

        <Link
          href="/checkout"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#0C831F] text-xs sm:text-sm font-extrabold hover:bg-[#F8CB46] hover:text-[#1A1D21] transition-colors"
        >
          <span>View Cart & Order</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
