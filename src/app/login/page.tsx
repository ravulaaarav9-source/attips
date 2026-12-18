"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ArrowRight } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser, showToast } = useStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        return;
      }
      await refreshUser();
      showToast(data.welcome_message || `Welcome back, ${data.user.full_name}!`);
      const role = data.user.role;
      if (role === "admin") router.push("/admin");
      else if (role === "manager") router.push("/manager");
      else if (role === "employee") router.push("/employee");
      else if (role === "delivery") router.push("/delivery");
      else router.push("/orders");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white border border-[#E5E8F0] rounded-3xl p-8 shadow-lg space-y-5">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#3B006B] text-[#F8CB46] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-black text-[#1A1D21]">Sign In to ATTIPS</h1>
          <p className="text-xs text-[#64748B]">Customer & Staff Portal Login</p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold mb-1">Mobile Number or Email</label>
            <input
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="10-digit Phone or Email"
              className="w-full px-4 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Password</label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full px-4 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-[#3B006B] text-white font-extrabold text-sm flex items-center justify-center gap-2 hover:bg-[#4B0885] cursor-pointer"
          >
            <span>{loading ? "Signing in..." : "Sign In"}</span>
            <ArrowRight className="w-4 h-4 text-[#F8CB46]" />
          </button>
        </form>

        <div className="text-center text-xs text-[#64748B] pt-2 border-t border-[#E5E8F0]">
          New here?{" "}
          <Link href="/register" className="font-extrabold text-[#0C831F] hover:underline">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}
