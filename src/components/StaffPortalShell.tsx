"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Building2,
  Car,
  ClipboardList,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareWarning,
  Package,
  RefreshCw,
  Settings,
  ShieldCheck,
  Tag,
  Truck,
  Users,
  X,
} from "lucide-react";
import { useStore, type AuthUser } from "@/context/StoreContext";

export interface PortalNavItem {
  id: string;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
}

function resolveDefaultIcon(id: string): React.ComponentType<{ className?: string }> {
  if (id.includes("analytics") || id === "overview") return BarChart3;
  if (id.includes("orders") || id === "active" || id === "tasks") return ClipboardList;
  if (id.includes("products") || id.includes("categories")) return Package;
  if (id.includes("inventory") || id.includes("stock")) return RefreshCw;
  if (id.includes("cabs")) return Car;
  if (id.includes("staff") || id.includes("customers")) return Users;
  if (id.includes("suppliers")) return Building2;
  if (id.includes("complaints")) return MessageSquareWarning;
  if (id.includes("offers")) return Tag;
  if (id.includes("settings")) return Settings;
  if (id.includes("delivery") || id.includes("history")) return Truck;
  if (id.includes("permission")) return ShieldCheck;
  return LayoutDashboard;
}

export function StaffPortalShell({
  user,
  portalTitle,
  portalSubtitle,
  navItems,
  activeTab,
  onSelectTab,
  onRefresh,
  children,
}: {
  user: AuthUser;
  portalTitle: string;
  portalSubtitle: string;
  navItems: PortalNavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  onRefresh?: () => void;
  children: React.ReactNode;
}) {
  const { logout } = useStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const activeLabel = navItems.find((item) => item.id === activeTab)?.label || portalTitle;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FB] text-[#1A1D21]">
      {/* ATTIPS Website Gradient Top Header */}
      <header className="sticky top-0 z-40 h-18 bg-gradient-to-r from-[#3B006B] via-[#530F8C] to-[#FF3269] text-white px-4 sm:px-6 flex items-center justify-between border-b border-white/15 shadow-md">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen((s) => !s)}
            className="sm:hidden p-2 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
            aria-label="Toggle portal sidebar"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div className="bg-white rounded-xl px-3 py-1 shadow-xs">
            <img
              src="/assets/attips-logo.jpg"
              alt="attips — Everything at your Fingertips"
              className="h-11 sm:h-12 w-auto object-contain"
            />
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-4">
          <Link
            href="/"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-white/90 hover:text-[#F8CB46]"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Storefront</span>
          </Link>
          <div className="hidden md:block text-xs text-white/90">
            Signed in: <strong>{user.full_name}</strong> ({user.role}) • {portalTitle}
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="px-3.5 py-1.5 rounded-xl bg-white text-[#3B006B] text-xs font-extrabold hover:bg-[#F8CB46] hover:text-[#1A1D21] inline-flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex relative">
        {/* Persistent Gradient Purple Sidebar Block */}
        <aside
          className={`${
            sidebarOpen ? "fixed inset-y-18 left-0 z-30 block" : "hidden"
          } sm:block sm:sticky sm:top-18 sm:h-[calc(100vh-4.5rem)] w-56 lg:w-64 shrink-0 bg-gradient-to-b from-[#3B006B] via-[#450778] to-[#240042] text-white/85 border-r border-white/10 overflow-y-auto shadow-lg`}
        >
          <div className="px-4 pt-4 pb-2 text-[10px] font-extrabold uppercase tracking-widest text-[#F8CB46]/90">
            {user.role.toUpperCase()} PORTAL
          </div>
          <nav className="p-3 pt-1 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon || resolveDefaultIcon(item.id);
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-[13px] font-semibold transition-all cursor-pointer text-left ${
                    active
                      ? "bg-gradient-to-r from-[#FF3269] to-[#530F8C] text-white border-l-4 border-[#F8CB46] shadow-sm"
                      : "hover:bg-white/10 text-white/80 hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0 opacity-90" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace Canvas */}
        <main className="flex-1 min-w-0 p-5 sm:p-8 flex flex-col justify-between gap-8">
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-[#3B006B]">{activeLabel}</h1>
              <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">{portalSubtitle}</p>
            </div>
            {children}
          </div>

          <footer className="text-center text-xs text-[#94A3B8] pt-4 border-t border-[#E5E8F0]">
            attips — Everything at your Fingertips
          </footer>
        </main>
      </div>
    </div>
  );
}
