"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser, showToast } = useStore();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [existingAccount, setExistingAccount] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setExistingAccount(false);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          phone,
          email: email.trim() || undefined,
          default_address: address,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not register");
        setExistingAccount(Boolean(data.existingAccount));
        return;
      }
      await refreshUser();
      showToast(data.welcome_message || `Welcome to attips, ${fullName}!`);
      router.push("/");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white border border-[#E5E8F0] rounded-3xl p-8 shadow-lg space-y-5">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#0C831F] text-white flex items-center justify-center mx-auto">
            <UserPlus className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-black text-[#1A1D21]">Create Account</h1>
          <p className="text-xs text-[#64748B]">Sign up with your mobile number — Email is optional</p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold space-y-2">
            <div>{error}</div>
            {existingAccount && (
              <Link href="/login" className="inline-block font-extrabold text-[#3B006B] underline">
                Go to Sign In Page →
              </Link>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full Name *"
            className="w-full px-4 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
          />
          <input
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Mobile Number (+91 98XXX XXXXX) *"
            className="w-full px-4 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Address (Optional)"
            className="w-full px-4 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
          />
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Default Delivery Address (Optional)"
            className="w-full px-4 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
          />
          <input
            required
            minLength={6}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (6+ characters) *"
            className="w-full px-4 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-[#0C831F] text-white font-extrabold text-sm hover:bg-[#0A6E1A] cursor-pointer"
          >
            {loading ? "Creating..." : "Create Account"}
          </button>
        </form>

        <div className="text-center text-xs text-[#64748B] pt-2 border-t border-[#E5E8F0]">
          Already registered?{" "}
          <Link href="/login" className="font-extrabold text-[#3B006B] hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
