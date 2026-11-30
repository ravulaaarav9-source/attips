"use client";

import React, { useState } from "react";
import { Car, CheckCircle2, Clock, MapPin, MessageCircle, Navigation, Phone, Search } from "lucide-react";
import { useStore } from "@/context/StoreContext";

interface CabBooking {
  id: string;
  booking_code: string;
  customer_name: string;
  customer_phone: string;
  pickup_location: string;
  destination: string;
  status: string;
  driver_name: string | null;
  driver_phone: string | null;
}

export default function ServicesPage() {
  const { user, showToast, waLink } = useStore();
  const [customerName, setCustomerName] = useState(
    user?.role === "customer" ? user.full_name : ""
  );
  const [customerPhone, setCustomerPhone] = useState(
    user?.role === "customer" ? user.phone || "" : ""
  );
  const [pickup, setPickup] = useState("");
  const [destination, setDestination] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<{ booking: CabBooking; whatsapp_url: string } | null>(null);

  const [lookupCode, setLookupCode] = useState("");
  const [trackedBookings, setTrackedBookings] = useState<CabBooking[]>([]);
  const [lookupSearched, setLookupSearched] = useState(false);

  const handleBookCab = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/cabs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customerName,
          customer_phone: customerPhone,
          pickup_location: pickup,
          destination,
          ride_type: "Cab Booking",
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) return showToast(data.error || "Failed to book cab");
      setConfirmed(data);
      setTrackedBookings([data.booking]);
      showToast(`Cab booked! Code ${data.booking.booking_code}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupCode.trim()) return;
    setLookupSearched(true);
    const param = lookupCode.trim().toUpperCase().startsWith("CAB-")
      ? `bookingCode=${encodeURIComponent(lookupCode.trim())}`
      : `phone=${encodeURIComponent(lookupCode.trim())}`;
    const res = await fetch(`/api/cabs?${param}`);
    if (res.ok) {
      const data = await res.json();
      setTrackedBookings(data.bookings || []);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="rounded-3xl bg-gradient-to-r from-[#3B006B] to-[#5E17EB] text-white p-6 sm:p-10 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F8CB46] text-[#1A1D21] text-xs font-extrabold">
            <Car className="w-3.5 h-3.5" />
            ATTIPS CABS
          </span>
          <h1 className="text-3xl sm:text-4xl font-black">Book a Cab in Seconds</h1>
          <p className="text-sm text-white/85">Local rides & airport transfers with instant WhatsApp confirmation.</p>
        </div>
        <a
          href={waLink("Hello ATTIPS Cab Desk! I need a cab.")}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#25D366] text-white font-extrabold text-sm"
        >
          <MessageCircle className="w-4 h-4" />
          <span>WhatsApp Cab Desk</span>
        </a>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-[#E5E8F0] rounded-2xl p-6 space-y-5">
          <h2 className="text-xl font-extrabold text-[#1A1D21]">Book Your Ride</h2>

          {confirmed ? (
            <div className="p-5 rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] space-y-4">
              <div className="flex items-center gap-3 text-[#0C831F]">
                <CheckCircle2 className="w-7 h-7" />
                <div>
                  <div className="text-xs font-extrabold uppercase">Booking Confirmed</div>
                  <h3 className="text-2xl font-black">{confirmed.booking.booking_code}</h3>
                </div>
              </div>
              <div className="text-sm space-y-1 text-[#1A1D21]">
                <p><strong>Pickup:</strong> {confirmed.booking.pickup_location}</p>
                <p><strong>Drop:</strong> {confirmed.booking.destination}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <a
                  href={confirmed.whatsapp_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#25D366] text-white text-xs font-extrabold"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Confirm on WhatsApp</span>
                </a>
                <button
                  onClick={() => {
                    setConfirmed(null);
                    setPickup("");
                    setDestination("");
                    setNotes("");
                  }}
                  className="px-5 py-2.5 rounded-xl bg-white border border-[#E5E8F0] text-xs font-bold cursor-pointer"
                >
                  Book Another Cab
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleBookCab} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Your Name *</label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Phone Number *</label>
                  <input
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98XXX XXXXX"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Pickup Location *</label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-[#0C831F] absolute left-3.5 top-3" />
                  <input
                    required
                    value={pickup}
                    onChange={(e) => setPickup(e.target.value)}
                    placeholder="Pickup address or landmark"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Destination *</label>
                <div className="relative">
                  <Navigation className="w-4 h-4 text-[#FF3269] absolute left-3.5 top-3" />
                  <input
                    required
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="Where are you heading?"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
                  />
                </div>
              </div>

              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes (e.g. luggage count, landmark)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
              />

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-[#0C831F] text-white font-extrabold text-sm hover:bg-[#0A6E1A] cursor-pointer"
              >
                {submitting ? "Booking..." : "Book Cab & Confirm on WhatsApp"}
              </button>
            </form>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E5E8F0] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#1A1D21]">
            <Clock className="w-5 h-5 text-[#3B006B]" />
            <h2 className="text-lg font-extrabold">Check Cab Booking Status</h2>
          </div>

          <form onSubmit={handleLookup} className="flex gap-2">
            <input
              value={lookupCode}
              onChange={(e) => setLookupCode(e.target.value)}
              placeholder="Booking code (e.g. CAB-401) or phone"
              className="flex-1 px-3.5 py-2 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#3B006B] text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Check</span>
            </button>
          </form>

          <div className="space-y-2.5">
            {trackedBookings.map((b) => (
              <div key={b.id} className="p-3.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] space-y-1.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-extrabold text-sm text-[#3B006B]">{b.booking_code}</span>
                  <span className="px-2 py-0.5 rounded-md bg-[#0C831F] text-white text-[10px] font-extrabold uppercase">
                    {b.status.replace(/_/g, " ")}
                  </span>
                </div>
                <div>{b.pickup_location} → {b.destination}</div>
                {b.driver_name && (
                  <div className="font-bold text-[#0C831F] flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    <span>Driver: {b.driver_name} ({b.driver_phone})</span>
                  </div>
                )}
              </div>
            ))}
            {lookupSearched && trackedBookings.length === 0 && (
              <p className="text-xs text-[#64748B] text-center py-4">No cab bookings found.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
