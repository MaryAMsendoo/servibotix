"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Menu, Bell, ChevronDown, Settings, LogOut, User } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { Avatar } from "../ui/Avatar";
import { cn } from "../../lib/utils";

interface TopbarProps {
  title?: string;
  onMenuClick: () => void;
}

export function Topbar({ title, onMenuClick }: TopbarProps) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  return (
    <header className="h-16 glass bg-white/90 border-b border-gray-100/90 flex items-center justify-between px-4 lg:px-6 sticky top-0 z-20">
      {/* Left */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-all duration-150"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        {title && (
          <h1 className="text-base font-semibold text-gray-900 hidden sm:block">{title}</h1>
        )}
      </div>

      {/* Right */}
      <div className="flex items-center gap-1">
        {/* Notifications */}
        <button className="relative p-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-all duration-150">
          <Bell size={19} />
          <span className="absolute top-2 right-2 w-1.5 h-1.5 bg-red-500 rounded-full ring-1 ring-white" />
        </button>

        {/* Divider */}
        <div className="w-px h-5 bg-gray-200 mx-1" />

        {/* User menu */}
        <div className="relative">
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className={cn(
              "flex items-center gap-2 px-2 py-1.5 rounded-lg transition-all duration-150",
              menuOpen ? "bg-gray-100" : "hover:bg-gray-100"
            )}
          >
            <Avatar name={user?.display_name ?? user?.business_name ?? user?.email} size="sm" />
            <div className="hidden sm:flex flex-col items-start min-w-0">
              <span className="text-sm font-semibold text-gray-800 max-w-32 truncate leading-tight">
                {user?.display_name ?? user?.business_name ?? user?.email}
              </span>
              <span className="text-[11px] text-gray-400 leading-tight">Admin</span>
            </div>
            <ChevronDown
              size={14}
              className={cn(
                "text-gray-400 hidden sm:block transition-transform duration-200",
                menuOpen && "rotate-180"
              )}
            />
          </button>

          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div className="animate-scale-in absolute right-0 top-full mt-1.5 w-52 bg-white rounded-xl border border-gray-100 shadow-lg shadow-gray-200/60 py-1.5 z-20">
                {/* User info header */}
                <div className="px-4 py-2.5 border-b border-gray-50 mb-1">
                  <p className="text-sm font-semibold text-gray-800 truncate">
                    {user?.display_name ?? user?.business_name}
                  </p>
                  <p className="text-xs text-gray-400 truncate">{user?.email}</p>
                </div>
                <button
                  onClick={() => { router.push("/account"); setMenuOpen(false); }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <User size={15} className="text-gray-400" />
                  Account settings
                </button>
                <button
                  onClick={() => { router.push("/subscription"); setMenuOpen(false); }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <Settings size={15} className="text-gray-400" />
                  Subscription
                </button>
                <div className="my-1 mx-2 border-t border-gray-100" />
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                >
                  <LogOut size={15} />
                  Sign out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
