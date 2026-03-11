"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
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
  { href: "/dashboard", icon: <LayoutDashboard size={17} />, label: "Overview" },
  { href: "/products", icon: <Package size={17} />, label: "Products" },
  { href: "/orders", icon: <ShoppingCart size={17} />, label: "Orders" },
  { href: "/customers", icon: <Users size={17} />, label: "Customers" },
  { href: "/whatsapp", icon: <MessageCircle size={17} />, label: "WhatsApp" },
  { href: "/analytics", icon: <BarChart2 size={17} />, label: "Analytics" },
  { href: "/transactions", icon: <Receipt size={17} />, label: "Transactions" },
];

const BOTTOM_ITEMS: NavItem[] = [
  { href: "/account", icon: <Settings size={17} />, label: "Account" },
  { href: "/subscription", icon: <CreditCard size={17} />, label: "Subscription" },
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

  const initials = (str: string) => str.trim()[0]?.toUpperCase() ?? "?";

  return (
    <>
      {/* Mobile overlay */}
      {open !== undefined && open && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar panel */}
      <aside
        className={cn(
          "fixed top-0 left-0 h-full z-40 flex flex-col",
          "w-60 bg-sidebar-bg text-sidebar-text",
          "transition-transform duration-300 ease-in-out",
          "lg:translate-x-0",
          open !== undefined
            ? open
              ? "translate-x-0"
              : "-translate-x-full"
            : "translate-x-0"
        )}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-5 h-16 border-b border-white/[0.07] flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 flex-shrink-0">
              <Image
                src="/icon-logo.png"
                alt="ServiBotix icon"
                width={32}
                height={32}
                className="object-contain"
              />
            </div>
            <span className="font-bold text-white text-[15px] leading-none tracking-tight">ServiBotix</span>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-md text-white/40 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* User pill */}
        {user && (
          <div className="px-3 pt-3">
            <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-white/[0.06] border border-white/[0.07]">
              <div className="w-7 h-7 rounded-full bg-brand-600 flex items-center justify-center flex-shrink-0 shadow-sm">
                <span className="text-white text-xs font-bold">
                  {initials(user.business_name || user.display_name || user.email || "?")}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate leading-tight">
                  {user.business_name || user.display_name || "My Business"}
                </p>
                <p className="text-[11px] text-brand-400 truncate leading-tight mt-0.5">{user.email}</p>
              </div>
            </div>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-0.5">
          <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-brand-500/80">
            Main
          </p>
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.href} item={item} active={isActive(item.href)} onClose={onClose} />
          ))}

          <p className="px-2 pt-4 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-brand-500/80">
            Settings
          </p>
          {BOTTOM_ITEMS.map((item) => (
            <NavLink key={item.href} item={item} active={isActive(item.href)} onClose={onClose} />
          ))}
        </nav>

        {/* Logout */}
        <div className="px-3 pb-4 flex-shrink-0 border-t border-white/[0.06] pt-3">
          <button
            onClick={() => logout()}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-brand-300/80 hover:bg-white/[0.06] hover:text-white transition-all duration-150 text-sm font-medium"
          >
            <LogOut size={16} />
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
        "relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150",
        active
          ? "bg-white/[0.1] text-white"
          : "text-brand-300 hover:bg-white/[0.06] hover:text-white"
      )}
    >
      {active && (
        <span className="absolute left-0 inset-y-0 my-2 w-0.5 rounded-r-full bg-brand-400" />
      )}
      <span className={cn("flex-shrink-0 transition-colors", active ? "text-brand-300" : "text-brand-400/80")}>
        {item.icon}
      </span>
      <span className="truncate">{item.label}</span>
    </Link>
  );
}
