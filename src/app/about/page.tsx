"use client";

import Link from "next/link";
import { Car, Leaf, ShieldCheck, Truck, MessageCircle } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export default function AboutPage() {
  const { settings, waLink } = useStore();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="rounded-3xl bg-gradient-to-r from-[#3B006B] to-[#5E17EB] text-white p-8 sm:p-12 space-y-4">
        <span className="inline-block px-3 py-1 rounded-full bg-[#F8CB46] text-[#1A1D21] text-xs font-extrabold">
          ABOUT {settings.store_name}
        </span>
        <h1 className="text-3xl sm:text-5xl font-black">{settings.tagline}</h1>
        <p className="text-sm sm:text-base text-white/85 max-w-2xl leading-relaxed">
          {settings.about_text}
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: Truck, title: "Doorstep Delivery", desc: "Reliable neighborhood dispatch right to your gate." },
          { icon: Leaf, title: "Dawn-Fresh Produce", desc: "Hand-sorted vegetables & greens every morning." },
          { icon: ShieldCheck, title: "Hygienic Cold Chain", desc: "Antibiotic-free meats kept strictly chilled." },
          { icon: Car, title: "On-Demand Cabs", desc: "Reliable local rides & airport transfers anytime." },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="bg-white border border-[#E5E8F0] rounded-2xl p-5 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#F3E8FF] text-[#3B006B] flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="font-extrabold text-base text-[#1A1D21]">{item.title}</h2>
              <p className="text-xs text-[#64748B] leading-relaxed">{item.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="bg-white border border-[#E5E8F0] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-[#1A1D21]">Ready to shop in seconds?</h2>
          <p className="text-xs text-[#64748B]">Explore fresh stock or chat on WhatsApp.</p>
        </div>
        <div className="flex gap-3">
          <Link href="/products" className="px-5 py-2.5 rounded-xl bg-[#0C831F] text-white text-xs font-extrabold">
            Shop Now
          </Link>
          <a
            href={waLink("Hello ATTIPS!")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#25D366] text-white text-xs font-extrabold"
          >
            <MessageCircle className="w-4 h-4" />
            <span>WhatsApp Us</span>
          </a>
        </div>
      </div>
    </div>
  );
}
