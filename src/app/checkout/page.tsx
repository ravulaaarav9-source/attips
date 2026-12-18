"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, MapPin, MessageCircle, Tag } from "lucide-react";
import { useStore } from "@/context/StoreContext";

interface OrderReceipt {
  order: {
    id: string;
    order_number: string;
    total_amount: number;
    order_status: string;
  };
  whatsapp_url: string;
}

export default function CheckoutPage() {
  const { cart, cartSubtotal, settings, offers, user, clearCart, showToast } = useStore();

  const [name, setName] = useState(user?.role === "customer" ? user.full_name : "");
  const [phone, setPhone] = useState(user?.role === "customer" ? user.phone || "" : "");
  const [address, setAddress] = useState("");
  const [instructions, setInstructions] = useState("");
  const [deliverySlot, setDeliverySlot] = useState("express");
  const [lat, setLat] = useState(16.788);
  const [lng, setLng] = useState(80.846);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsPinUrl, setGpsPinUrl] = useState<string | null>(null);
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<string>("");
  const [placing, setPlacing] = useState(false);
  const [receipt, setReceipt] = useState<OrderReceipt | null>(null);

  const matchingOffer = offers.find(
    (o) => o.code.toUpperCase() === appliedPromo.toUpperCase() && cartSubtotal >= o.min_order_amount
  );
  const discount = matchingOffer
    ? matchingOffer.discount_type === "percent"
      ? Number(((cartSubtotal * matchingOffer.discount_value) / 100).toFixed(2))
      : Math.min(cartSubtotal, matchingOffer.discount_value)
    : 0;
  const deliveryFee = cartSubtotal === 0 ? 0 : settings.delivery_charge;
  const grandTotal = Number(Math.max(0, cartSubtotal - discount + deliveryFee).toFixed(2));

  const applyPromo = () => {
    const code = promoCode.trim().toUpperCase();
    const found = offers.find((o) => o.code.toUpperCase() === code);
    if (!found) return showToast("Invalid promo code");
    if (cartSubtotal < found.min_order_amount) {
      return showToast(`Minimum ₹${found.min_order_amount} needed for ${found.code}`);
    }
    setAppliedPromo(found.code);
    showToast(`Applied ${found.code}!`);
  };

  const detectLocation = () => {
    if (!navigator.geolocation) {
      return showToast("GPS geolocation is not supported in this browser");
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        setLat(nextLat);
        setLng(nextLng);
        setGpsPinUrl(`https://maps.google.com/?q=${nextLat},${nextLng}`);
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 5000);
          const rev = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${nextLat}&lon=${nextLng}`,
            { signal: controller.signal }
          );
          clearTimeout(timer);
          if (rev.ok) {
            const revData = await rev.json();
            if (revData?.display_name) {
              setAddress(revData.display_name);
              showToast("Current GPS address filled automatically!");
              setGpsLoading(false);
              return;
            }
          }
        } catch {
          // Fallback to coordinates text below if reverse geocode fails
        }
        setAddress((prev) =>
          prev.trim()
            ? `${prev.trim()} (GPS: ${nextLat}, ${nextLng})`
            : `GPS Location (${nextLat}, ${nextLng}) — add House/Flat No.`
        );
        showToast("Current GPS coordinates captured");
        setGpsLoading(false);
      },
      (err) => {
        setGpsLoading(false);
        if (err.code === 1) {
          showToast("Location permission denied — please allow Location access in browser settings");
        } else if (err.code === 3) {
          showToast("GPS timed out — please move near a window or type address manually");
        } else {
          showToast("Unable to read GPS signal right now — please enter address manually");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (Number(settings.min_order_amount || 0) > 0 && cartSubtotal < Number(settings.min_order_amount)) {
      showToast(`Minimum order amount is ₹${settings.min_order_amount}`);
      return;
    }
    setPlacing(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: name,
          customer_phone: phone,
          delivery_address: address,
          delivery_instructions: instructions,
          delivery_slot: deliverySlot,
          delivery_lat: lat,
          delivery_lng: lng,
          payment_method: "cod",
          promo_code: appliedPromo,
          items: cart.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not place order");
        return;
      }
      setReceipt(data);
      clearCart();
      showToast(`Order ${data.order.order_number} placed!`);
    } finally {
      setPlacing(false);
    }
  };

  if (receipt) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-white border border-[#E5E8F0] rounded-3xl p-8 shadow-lg space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#DCFCE7] text-[#0C831F] flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <div className="text-xs font-extrabold uppercase text-[#0C831F]">Order Confirmed</div>
              <h1 className="text-2xl sm:text-3xl font-black text-[#1A1D21]">
                {receipt.order.order_number}
              </h1>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#F4F6FB] flex justify-between items-center">
            <span className="text-sm font-semibold text-[#475569]">Order Total</span>
            <span className="text-2xl font-black text-[#1A1D21]">₹{receipt.order.total_amount}</span>
          </div>

          <p className="text-sm text-[#475569]">
            Tap below to send your order details to our WhatsApp desk ({settings.whatsapp_display}) for instant dispatch!
          </p>

          <div className="flex flex-wrap gap-3">
            <a
              href={receipt.whatsapp_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-w-[200px] py-3.5 px-5 rounded-xl bg-[#25D366] text-white font-extrabold text-sm flex items-center justify-center gap-2 hover:brightness-95"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Send Order on WhatsApp</span>
            </a>
            <Link
              href="/products"
              className="py-3.5 px-5 rounded-xl bg-[#3B006B] text-white font-extrabold text-sm"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl sm:text-3xl font-black text-[#1A1D21] mb-6">
        Quick WhatsApp Checkout
      </h1>

      {cart.length === 0 ? (
        <div className="bg-white border border-[#E5E8F0] rounded-2xl p-10 text-center space-y-4">
          <h2 className="text-xl font-extrabold text-[#1A1D21]">Your cart is empty</h2>
          <Link
            href="/products"
            className="inline-block px-6 py-3 rounded-xl bg-[#0C831F] text-white text-sm font-extrabold"
          >
            Add Items
          </Link>
        </div>
      ) : (
        <form onSubmit={handlePlaceOrder} className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white border border-[#E5E8F0] rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-[#1A1D21]">Where should we deliver?</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">Your Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Phone Number *</label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXX XXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold">Delivery Address *</label>
                <button
                  type="button"
                  disabled={gpsLoading}
                  onClick={detectLocation}
                  className="text-xs font-extrabold text-[#3B006B] inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{gpsLoading ? "Detecting GPS..." : "Use Current GPS"}</span>
                </button>
              </div>
              {gpsPinUrl && (
                <div className="mb-1.5 text-[11px] font-bold text-[#0C831F] flex items-center justify-between">
                  <span>GPS Pin Captured ({lat}, {lng})</span>
                  <a href={gpsPinUrl} target="_blank" rel="noopener noreferrer" className="underline text-[#3B006B]">
                    View on Google Maps
                  </a>
                </div>
              )}
              <textarea
                required
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Flat / House No., Building, Street, Area"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Instructions (Optional)</label>
              <input
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g. Call on arrival, leave at gate"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Preferred Delivery Slot</label>
              <select
                value={deliverySlot}
                onChange={(e) => setDeliverySlot(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm font-semibold"
              >
                <option value="express">Express Delivery (Next Available)</option>
                <option value="morning">Morning (7:00 AM – 10:00 AM)</option>
                <option value="afternoon">Afternoon (12:00 PM – 3:00 PM)</option>
                <option value="evening">Evening (5:00 PM – 8:00 PM)</option>
              </select>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#E5E8F0] rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-[#1A1D21]">Bill Summary</h2>
            <div className="space-y-2.5 max-h-56 overflow-y-auto">
              {cart.map((item) => (
                <div key={item.product_id} className="flex justify-between text-sm">
                  <span className="text-[#334155]">
                    {item.name} × {item.quantity}
                  </span>
                  <span className="font-bold text-[#1A1D21]">₹{(item.price * item.quantity).toFixed(0)}</span>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-3 border-t border-[#E5E8F0]">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 text-[#3B006B] absolute left-3 top-3" />
                <input
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="Coupon (ATTIPS10)"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-xs uppercase"
                />
              </div>
              <button
                type="button"
                onClick={applyPromo}
                className="px-4 py-2 rounded-xl bg-[#F3E8FF] text-xs font-extrabold text-[#3B006B] cursor-pointer"
              >
                Apply
              </button>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-[#E5E8F0] text-sm">
              <div className="flex justify-between text-[#64748B]">
                <span>Item Total</span>
                <span>₹{cartSubtotal.toFixed(0)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#0C831F] font-bold">
                  <span>Promo ({appliedPromo})</span>
                  <span>-₹{discount.toFixed(0)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#64748B]">
                <span>Delivery</span>
                <span className="font-bold text-[#0C831F]">
                  {deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}
                </span>
              </div>
              <div className="flex justify-between text-lg font-black text-[#1A1D21] pt-2 border-t border-[#E5E8F0]">
                <span>To Pay</span>
                <span>₹{grandTotal.toFixed(0)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={placing}
              className="w-full py-3.5 rounded-xl bg-[#25D366] text-white font-extrabold text-sm hover:brightness-95 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 shadow-md"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{placing ? "Placing Order..." : `Order via WhatsApp • ₹${grandTotal.toFixed(0)}`}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
