"use client";

import Link from "next/link";
import { X, Minus, Plus, Trash2, ArrowRight, ShoppingBag } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    cartSubtotal,
    updateCartQty,
    removeFromCart,
    settings,
  } = useStore();

  if (!cartOpen) return null;

  const deliveryFee = cartSubtotal === 0 ? 0 : settings.delivery_charge;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="w-full max-w-md bg-[#F4F6FB] h-full flex flex-col shadow-2xl">
        <div className="px-5 py-4 bg-white border-b border-[#E5E8F0] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0C831F]/10 text-[#0C831F] flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#1A1D21]">My Cart</h2>
              <p className="text-xs text-[#64748B] font-semibold">
                {cart.length} item(s) ready to order
              </p>
            </div>
          </div>
          <button
            onClick={() => setCartOpen(false)}
            className="p-2 rounded-full bg-[#F4F6FB] hover:bg-[#E5E8F0] cursor-pointer"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2.5">
          {cart.length === 0 ? (
            <div className="text-center py-16 space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-white mx-auto flex items-center justify-center text-[#3B006B] shadow-xs">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-extrabold text-[#1A1D21]">Your cart is empty</h3>
              <p className="text-sm text-[#64748B] max-w-xs mx-auto">
                Add fresh vegetables, groceries, meats, or daily essentials in one tap.
              </p>
              <Link
                href="/products"
                onClick={() => setCartOpen(false)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0C831F] text-white text-sm font-bold"
              >
                <span>Start Shopping</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.product_id}
                className="flex items-center gap-3 p-3 rounded-2xl bg-white border border-[#E5E8F0]"
              >
                <img
                  src={item.image_url}
                  alt={item.name}
                  className="w-16 h-16 rounded-xl object-cover shrink-0 bg-[#F6F8FC]"
                />
                <div className="flex-1 min-w-0">
                  <Link
                    href={`/product/${item.slug}`}
                    onClick={() => setCartOpen(false)}
                    className="text-sm font-bold text-[#1A1D21] hover:text-[#3B006B] truncate block"
                  >
                    {item.name}
                  </Link>
                  <p className="text-xs text-[#64748B]">
                    {item.unit} • ₹{item.price}
                  </p>
                  <div className="flex items-center justify-between mt-2">
                    <div className="inline-flex items-center gap-1 bg-[#0C831F] text-white rounded-lg px-1.5 py-0.5">
                      <button
                        onClick={() => updateCartQty(item.product_id, item.quantity - 1)}
                        className="p-0.5 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2 text-xs font-extrabold">{item.quantity}</span>
                      <button
                        onClick={() => updateCartQty(item.product_id, item.quantity + 1)}
                        className="p-0.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-[#1A1D21]">
                        ₹{(item.price * item.quantity).toFixed(0)}
                      </span>
                      <button
                        onClick={() => removeFromCart(item.product_id)}
                        className="text-[#94A3B8] hover:text-[#FF3269] cursor-pointer"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-5 bg-white border-t border-[#E5E8F0] space-y-3">
            <div className="flex justify-between text-sm text-[#475569]">
              <span>Item Total</span>
              <span className="font-bold text-[#1A1D21]">₹{cartSubtotal.toFixed(0)}</span>
            </div>
            <div className="flex justify-between text-sm text-[#475569]">
              <span>Delivery Fee</span>
              <span className="font-bold text-[#0C831F]">
                {deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}
              </span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-[#1A1D21] pt-2 border-t border-[#E5E8F0]">
              <span>Grand Total</span>
              <span>₹{(cartSubtotal + deliveryFee).toFixed(0)}</span>
            </div>
            <Link
              href="/checkout"
              onClick={() => setCartOpen(false)}
              className="w-full py-3.5 rounded-xl bg-[#0C831F] text-white font-extrabold text-sm flex items-center justify-center gap-2 hover:bg-[#0A6E1A] transition-colors"
            >
              <span>Proceed to Order on WhatsApp</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
