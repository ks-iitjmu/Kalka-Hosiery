"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, MapPin, Package, UserRound } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/account", label: "Profile", icon: UserRound },
  { href: "/account/orders", label: "Orders", icon: Package },
  { href: "/account/addresses", label: "Addresses", icon: MapPin },
];

export function AccountNav() {
  const pathname = usePathname();

  // Two-by-two on a phone, one row from `sm`, the vertical rail from `lg`.
  // This was a single row that scrolled sideways, but four items at this
  // tracking need ~570px, so on a phone most of it sat off-screen with nothing
  // to suggest it could be scrolled to.
  return (
    <nav className="grid grid-cols-2 gap-1 border-b border-line pb-2 sm:grid-cols-4 lg:flex lg:flex-col lg:gap-0 lg:border-b-0 lg:border-l lg:pb-0">
      {LINKS.map((link) => {
        // `/account` would otherwise match every child route
        const active =
          link.href === "/account"
            ? pathname === "/account"
            : pathname.startsWith(link.href);

        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "flex items-center gap-2.5 px-3 py-3 text-[11px] uppercase tracking-[0.12em] transition-colors duration-300",
              "sm:gap-3 sm:px-4 sm:tracking-[0.16em] lg:px-5 lg:py-3.5 lg:tracking-[0.18em]",
              "lg:-ml-px lg:border-l-2",
              active
                ? "text-gold lg:border-gold"
                : "text-slate hover:text-ivory lg:border-transparent",
            )}
          >
            <link.icon className="size-4 shrink-0" />
            <span className="truncate">{link.label}</span>
          </Link>
        );
      })}

      <form
        action={logoutAction}
        className="min-w-0 lg:mt-4 lg:border-l-2 lg:border-transparent"
      >
        <button
          type="submit"
          className="flex w-full items-center gap-2.5 px-3 py-3 text-[11px] uppercase tracking-[0.12em] text-slate transition-colors duration-300 hover:text-danger sm:gap-3 sm:px-4 sm:tracking-[0.16em] lg:px-5 lg:py-3.5 lg:tracking-[0.18em]"
        >
          <LogOut className="size-4 shrink-0" />
          <span className="truncate">Sign out</span>
        </button>
      </form>
    </nav>
  );
}
