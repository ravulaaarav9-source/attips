"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, X, ShoppingBag, HelpCircle, Truck, Sparkles, Headphones } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export function FloatingWhatsApp() {
  const pathname = usePathname();
  const { settings, waLink } = useStore();
  const [open, setOpen] = useState(false);

  if (
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/manager") ||
    pathname?.startsWith("/employee") ||
    pathname?.startsWith("/delivery")
  ) {
    return null;
  }

  const actions = [
    {
      label: "Ask about products",
      icon: HelpCircle,
      msg: "Hello ATTIPS! I would like to ask about product details and freshness.",
    },
    {
      label: "Check product availability",
      icon: Sparkles,
      msg: "Hello ATTIPS! Could you check current stock availability for an item?",
    },
    {
      label: "Place an order via WhatsApp",
      icon: ShoppingBag,
      msg: "Hello ATTIPS! I would like to place a quick order via WhatsApp.",
    },
    {
      label: "Ask about delivery",
      icon: Truck,
      msg: "Hello ATTIPS! I have a question about delivery timing and tracking.",
    },
    {
      label: "Customer support",
      icon: Headphones,
      msg: "Hello ATTIPS Support! I need help with my order or cab booking.",
    },
  ];

  return (
    <div className="fixed bottom-20 sm:bottom-6 right-5 z-40 flex flex-col items-end gap-3">
      {open && (
        <div className="w-80 rounded-2xl bg-white border border-[#E5E8F0] shadow-2xl overflow-hidden animate-fade-slide">
          <div className="px-4 py-3.5 bg-[#3B006B] text-white flex items-center justify-between">
            <div>
              <div className="text-sm font-extrabold">ATTIPS WhatsApp Support</div>
              <div className="text-[11px] text-white/80">{settings.whatsapp_display}</div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="p-1 rounded-full hover:bg-white/10 cursor-pointer"
              aria-label="Close WhatsApp menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-2.5 space-y-1">
            {actions.map((act) => {
              const Icon = act.icon;
              return (
                <a
                  key={act.label}
                  href={waLink(act.msg)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-[#F4F6FB] transition-colors text-xs font-semibold text-[#1A1D21]"
                >
                  <Icon className="w-4 h-4 text-[#3B006B] shrink-0" />
                  <span>{act.label}</span>
                </a>
              );
            })}
          </div>
          <div className="px-3 py-3 bg-[#F4F6FB] border-t border-[#E5E8F0]">
            <a
              href={waLink("Hello ATTIPS!")}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 rounded-xl bg-[#25D366] text-white text-xs font-extrabold flex items-center justify-center gap-2 hover:brightness-95"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Chat on WhatsApp Now</span>
            </a>
          </div>
        </div>
      )}

      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-4 py-3 rounded-full bg-[#25D366] text-white shadow-xl hover:brightness-95 transition-all cursor-pointer font-extrabold text-xs"
        aria-label="WhatsApp Support"
      >
        <MessageCircle className="w-5 h-5" />
        <span className="hidden sm:inline">WhatsApp</span>
      </button>
    </div>
  );
}
