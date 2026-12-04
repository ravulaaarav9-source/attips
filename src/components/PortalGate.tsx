"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert, LogOut } from "lucide-react";
import { useStore, type AuthUser } from "@/context/StoreContext";

export function PortalGate({
  allowedRoles,
  title,
  subtitle,
  bare = false,
  children,
}: {
  allowedRoles: AuthUser["role"][];
  title: string;
  subtitle: string;
  bare?: boolean;
  children: (user: AuthUser) => React.ReactNode;
}) {
  const { user, logout } = useStore();

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-14 text-center">
        <div className="bg-white border border-[#E5E8F0] rounded-3xl p-8 shadow-lg space-y-4">
          <ShieldAlert className="w-10 h-10 text-[#3B006B] mx-auto" />
          <h1 className="text-2xl font-black text-[#1A1D21]">{title}</h1>
          <p className="text-sm text-[#64748B]">Sign in with an authorized account to open this portal.</p>
          <Link
            href="/login"
            className="inline-block px-6 py-3 rounded-xl bg-[#3B006B] text-white text-sm font-extrabold"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <div className="max-w-md mx-auto px-4 py-14 text-center">
        <div className="bg-white border border-red-200 rounded-3xl p-8 space-y-4">
          <ShieldAlert className="w-10 h-10 text-[#FF3269] mx-auto" />
          <h1 className="text-2xl font-black text-[#1A1D21]">Access Restricted</h1>
          <p className="text-sm text-[#64748B]">
            Signed in as <strong>{user.full_name}</strong> ({user.role}), which cannot access <strong>{title}</strong>.
          </p>
          <div className="flex justify-center gap-3">
            <Link href="/" className="px-4 py-2 rounded-xl border border-[#E5E8F0] text-xs font-bold">
              Home
            </Link>
            <button
              onClick={logout}
              className="px-4 py-2 rounded-xl bg-[#3B006B] text-white text-xs font-extrabold cursor-pointer"
            >
              Switch Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (bare) {
    return <>{children(user)}</>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-[#3B006B] to-[#5E17EB] text-white p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-extrabold tracking-widest text-[#F8CB46]">
            attips • {user.role.toUpperCase()}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black mt-0.5">{title}</h1>
          <p className="text-xs text-white/80 mt-0.5">
            {subtitle} • {user.full_name}
          </p>
        </div>
        <button
          onClick={logout}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 text-xs font-bold hover:bg-white/25 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
      {children(user)}
    </div>
  );
}
