"use client";

import React, { useState } from "react";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export default function ContactPage() {
  const { settings, waLink } = useStore();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");

  const handleWhatsAppContact = (e: React.FormEvent) => {
    e.preventDefault();
    const text = `Hello ATTIPS Support!\nName: ${name}\nPhone: ${phone}\nMessage: ${message}`;
    window.open(waLink(text), "_blank", "noopener,noreferrer");
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="text-center space-y-1">
        <h1 className="text-3xl sm:text-4xl font-black text-[#1A1D21]">Need Help? Chat With Us</h1>
        <p className="text-sm text-[#64748B]">Instant support on WhatsApp for orders, stock & cabs.</p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-[#3B006B] text-white rounded-2xl p-6 space-y-4">
          <h2 className="text-xl font-extrabold text-[#F8CB46]">ATTIPS Store Info</h2>
          <div className="space-y-3 text-xs sm:text-sm">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#F8CB46] shrink-0 mt-0.5" />
              <span>{settings.store_address || "Ground Floor, Bus Stand Rd, Usha Bala Nagar, Nuzividu, Andhra Pradesh 521201"}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-[#F8CB46] shrink-0" />
              <span>{settings.whatsapp_display || "+91 7780339449"} / {settings.secondary_phone || "+91 7780339559"}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[#F8CB46] shrink-0" />
              <span>{settings.store_email}</span>
            </div>
          </div>
          <a
            href={waLink("Hello ATTIPS Support!")}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 rounded-xl bg-[#25D366] text-white font-extrabold text-xs flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Open WhatsApp Chat</span>
          </a>
        </div>

        <form onSubmit={handleWhatsAppContact} className="lg:col-span-7 bg-white border border-[#E5E8F0] rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-[#1A1D21]">Send a Quick Message</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your Name *"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
            />
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone Number *"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
            />
          </div>
          <textarea
            required
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="How can we help?"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
          />
          <button
            type="submit"
            className="px-6 py-3 rounded-xl bg-[#0C831F] text-white font-extrabold text-xs inline-flex items-center gap-2 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Send on WhatsApp</span>
          </button>
        </form>
      </div>
    </div>
  );
}
