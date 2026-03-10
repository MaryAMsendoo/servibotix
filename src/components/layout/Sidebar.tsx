"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Bot,
  MessageCircle,
  BarChart2,
  Receipt,
  Settings,
  CreditCard,
  LogOut,
  X,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { useAuth } from "../../contexts/AuthContext";

interface NavItem {
  href: string;
  icon: React.ReactNode;
  label: string;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", icon: <LayoutDashboard size={18} />, label: "Overview" },
  { href: "/products", icon: <Package size={18} />, label: "Products" },
  { href: "/orders", icon: <ShoppingCart size={18} />, label: "Orders" },
  { href: "/customers", icon: <Users size={18} />, label: "Customers" },
  { href: "/bot", icon: <Bot size={18} />, label: "Bot Management" },
  { href: "/whatsapp", icon: <MessageCircle size={18} />, label: "WhatsApp" },
  { href: "/analytics", icon: <BarChart2 size={18} />, label: "Analytics" },
  { href: "/transactions", icon: <Receipt size={18} />, label: "Transactions" },
];

const BOTTOM_ITEMS: NavItem[] = [
  { href: "/account", icon: <Settings size={18} />, label: "Account" },
  { href: "/subscription", icon: <CreditCard size={18} />, label: "Subscription" },
];

interface SidebarProps {
  open?: boolean;
  onClose?: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { logout, user } = useAuth();

  function isActive(href: string) {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
  }

  return (
    <>
      {/* Mobile overlay */}
      {open !== undefined && open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar panel */}
      <aside
        className={cn(
          "fixed top-0 left-0 h-full z-40 flex flex-col",
          "w-60 bg-sidebar-bg text-sidebar-text",
          "transition-transform duration-300",
          // Desktop: always visible
          "lg:translate-x-0",
          // Mobile: slide based on open prop
          open !== undefined
            ? open
              ? "translate-x-0"
              : "-translate-x-full"
            : "translate-x-0"
        )}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-brand-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="text-white font-bold text-sm">S</span>
            </div>
            <span className="font-bold text-white text-lg leading-none">ServiBotix</span>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="lg:hidden p-1 rounded text-sidebar-text hover:text-white"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* User pill */}
        {user && (
          <div className="px-4 py-3 mx-3 mt-3 rounded-lg bg-brand-900/60">
            <p className="text-xs text-brand-300 truncate">{user.business_name || "My Business"}</p>
            <p className="text-xs text-brand-400 truncate">{user.email}</p>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-0.5">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.href} item={item} active={isActive(item.href)} onClose={onClose} />
          ))}

          <div className="my-3 border-t border-brand-800" />

          {BOTTOM_ITEMS.map((item) => (
            <NavLink key={item.href} item={item} active={isActive(item.href)} onClose={onClose} />
          ))}
        </nav>

        {/* Logout */}
        <div className="px-3 pb-4">
          <button
            onClick={() => logout()}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-brand-300 hover:bg-brand-800 hover:text-white transition-colors text-sm font-medium"
          >
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}

function NavLink({
  item,
  active,
  onClose,
}: {
  item: NavItem;
  active: boolean;
  onClose?: () => void;
}) {
  return (
    <Link
      href={item.href}
      onClick={onClose}
      className={cn(
        "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
        active
          ? "bg-brand-700 text-white"
          : "text-brand-300 hover:bg-brand-800 hover:text-white"
      )}
    >
      <span className="flex-shrink-0">{item.icon}</span>
      <span>{item.label}</span>
    </Link>
  );
}
