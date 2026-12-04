"use client";

import Link from "next/link";
import { ShieldCheck, FileText, MapPin, MessageCircle, Mail, Phone } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export default function PrivacyTermsPage() {
  const { settings, waLink } = useStore();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="bg-white border border-[#E5E8F0] rounded-3xl p-6 sm:p-8 shadow-xs space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F3E8FF] text-[#3B006B] text-xs font-extrabold">
          <ShieldCheck className="w-4 h-4" />
          <span>attips Trust & Policies</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-[#1A1D21]">
          Privacy Policy, Terms & Serviceable Areas
        </h1>
        <p className="text-sm text-[#64748B]">
          Transparent customer data handling, WhatsApp-first ordering terms, and local delivery coverage for attips.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <div className="bg-white border border-[#E5E8F0] rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#3B006B]">
            <ShieldCheck className="w-5 h-5" />
            <h2 className="text-lg font-extrabold">Privacy & Data Protection</h2>
          </div>
          <p className="text-sm text-[#475569] leading-relaxed whitespace-pre-line">
            {settings.privacy_text ||
              "attips collects only your name, phone number, and delivery address solely to process and deliver your WhatsApp and local store orders. We never sell or share customer information with third-party advertisers. All account sessions use signed HTTP-only cookies and encrypted passwords."}
          </p>
          <p className="text-xs text-[#64748B]">
            To request data export or deletion, write to{" "}
            <a href={`mailto:${settings.store_email}`} className="font-bold text-[#3B006B] underline">
              {settings.store_email}
            </a>
            .
          </p>
        </div>

        <div className="bg-white border border-[#E5E8F0] rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#0C831F]">
            <FileText className="w-5 h-5" />
            <h2 className="text-lg font-extrabold">Terms & Ordering Policy</h2>
          </div>
          <p className="text-sm text-[#475569] leading-relaxed whitespace-pre-line">
            {settings.terms_text ||
              "All orders placed on attips are confirmed via WhatsApp or our local store desk. Prices include applicable GST where specified. Fresh vegetables, groceries, and chilled meat items should be inspected at the time of doorstep delivery. Cancellations are accepted while the order is in pending or approved stage."}
          </p>
          {Number(settings.min_order_amount || 0) > 0 && (
            <div className="p-3 rounded-xl bg-[#F4F6FB] text-xs font-bold text-[#1A1D21]">
              Minimum Order Value: ₹{settings.min_order_amount} • Free Delivery above ₹{settings.free_delivery_threshold}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white border border-[#E5E8F0] rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-[#3B006B]">
          <MapPin className="w-5 h-5" />
          <h2 className="text-lg font-extrabold">Active Delivery Zones</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {(settings.serviceable_areas || "Benz Circle, MG Road, Patamata, Moghalrajpuram, Suryaraopet, Vijayawada, AP")
            .split(",")
            .map((area) => area.trim())
            .filter(Boolean)
            .map((area) => (
              <span
                key={area}
                className="px-3.5 py-1.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-xs font-bold text-[#1A1D21]"
              >
                {area}
              </span>
            ))}
        </div>

        <div className="pt-4 border-t border-[#E5E8F0] flex flex-wrap items-center justify-between gap-4 text-sm">
          <div className="flex flex-wrap items-center gap-4 text-[#475569]">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Phone className="w-4 h-4 text-[#0C831F]" />
              {settings.whatsapp_display || "+91 7780339449"} / {settings.secondary_phone || "+91 7780339559"}
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Mail className="w-4 h-4 text-[#3B006B]" />
              {settings.store_email}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={waLink("Hello attips! I have a policy/support inquiry.")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#25D366] text-white text-xs font-extrabold"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Chat on WhatsApp</span>
            </a>
            <Link href="/orders" className="text-xs font-extrabold text-[#3B006B] hover:underline">
              Raise Support Request →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
