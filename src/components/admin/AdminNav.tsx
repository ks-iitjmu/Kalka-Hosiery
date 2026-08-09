"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Archive,
  BadgeIndianRupee,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  Settings,
  ShoppingCart,
  Tags,
  Users,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/refunds", label: "Refunds", icon: BadgeIndianRupee },
  { href: "/admin/archive", label: "Archive", icon: Archive },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/enquiries", label: "Enquiries", icon: MessageSquare },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 overflow-x-auto px-4 pb-4 lg:flex-col lg:gap-0.5 lg:px-3 lg:pb-6">
      {LINKS.map((link) => {
        const active = link.exact
          ? pathname === link.href
          : pathname.startsWith(link.href);

        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "flex shrink-0 items-center gap-3 rounded-[2px] px-3.5 py-2.5 text-sm transition-colors",
              active
                ? "bg-gold/12 text-gold"
                : "text-slate hover:bg-surface hover:text-ivory",
            )}
          >
            <link.icon className="size-4" />
            {link.label}
          </Link>
        );
      })}

      <form action={logoutAction} className="lg:mt-6 lg:border-t lg:border-line lg:pt-3">
        <button
          type="submit"
          className="flex w-full shrink-0 items-center gap-3 rounded-[2px] px-3.5 py-2.5 text-sm text-slate transition-colors hover:bg-surface hover:text-danger"
        >
          <LogOut className="size-4" />
          Sign out
        </button>
      </form>
    </nav>
  );
}
