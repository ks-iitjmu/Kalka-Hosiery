"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { CartCount } from "./CartCount";
import { ThemeToggle } from "./ThemeToggle";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/products", label: "Shop" },
  { href: "/about", label: "Our Story" },
  { href: "/contact", label: "Contact" },
];

export function Header({
  businessName,
  user,
}: {
  businessName: string;
  /** Null when signed out. Only the display name and role are sent to the client. */
  user: { name: string; role: "customer" | "admin" } | null;
}) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Only the home page has a hero for the header to float over; every other
  // page needs the solid treatment from the first pixel.
  const overHero = pathname === "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the drawer on navigation. Adjusting state during render, rather than
  // in an effect, avoids a wasted render pass with the menu still open.
  const [lastPathname, setLastPathname] = useState(pathname);
  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    setMenuOpen(false);
  }

  // Stop the page scrolling behind the open drawer
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const solid = scrolled || !overHero;

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-500 ease-out-soft",
          solid
            ? "border-b border-line bg-ink/95 backdrop-blur-md"
            : "border-b border-transparent bg-transparent",
        )}
      >
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 sm:px-8 lg:px-12">
          <Link
            href="/"
            className="font-display text-xl tracking-wide text-ivory sm:text-2xl"
          >
            {businessName}
          </Link>

          <nav className="hidden items-center gap-10 md:flex">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "link-underline text-[11px] font-medium uppercase tracking-[0.22em] transition-colors duration-300",
                  pathname.startsWith(link.href)
                    ? "text-gold"
                    : "text-ivory/75 hover:text-ivory",
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1.5">
            {/* Admins bounce between the shop and the dashboard constantly —
                without this the only way back is typing the URL. */}
            {user?.role === "admin" && (
              <Link
                href="/admin"
                className="mr-2 hidden items-center gap-1.5 border border-gold/40 px-3.5 py-2 text-[10px] uppercase tracking-[0.18em] text-gold transition-colors hover:border-gold hover:bg-gold/10 sm:flex"
              >
                <LayoutDashboard className="size-3.5" />
                Admin
              </Link>
            )}

            <ThemeToggle className="relative p-2.5 text-ivory/80 transition-colors duration-300 hover:text-gold" />

            <IconLink href="/products" label="Search products">
              <Search className="size-4.5" />
            </IconLink>

            <IconLink
              href={user ? "/account" : "/login"}
              label={user ? `Account — ${user.name}` : "Sign in"}
            >
              <User className="size-4.5" />
              {user && (
                <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-gold" />
              )}
            </IconLink>

            <IconLink href="/cart" label="Your cart">
              <ShoppingBag className="size-4.5" />
              <CartCount />
            </IconLink>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              className="ml-1 p-2.5 text-ivory/80 transition-colors hover:text-gold md:hidden"
            >
              <Menu className="size-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      <div
        className={cn(
          "fixed inset-0 z-60 md:hidden",
          menuOpen ? "pointer-events-auto" : "pointer-events-none",
        )}
        aria-hidden={!menuOpen}
      >
        <div
          onClick={() => setMenuOpen(false)}
          className={cn(
            "absolute inset-0 bg-ink/80 backdrop-blur-sm transition-opacity duration-400",
            menuOpen ? "opacity-100" : "opacity-0",
          )}
        />

        <div
          className={cn(
            "absolute inset-y-0 right-0 flex w-[82%] max-w-sm flex-col border-l border-line bg-surface",
            "transition-transform duration-500 ease-out-soft",
            menuOpen ? "translate-x-0" : "translate-x-full",
          )}
        >
          <div className="flex h-20 items-center justify-between border-b border-line px-6">
            <span className="font-display text-lg text-ivory">Menu</span>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
              className="p-2 text-ivory/80 transition-colors hover:text-gold"
            >
              <X className="size-5" />
            </button>
          </div>

          <nav className="flex flex-col px-6 py-4">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="border-b border-line/60 py-5 font-display text-2xl text-ivory transition-colors hover:text-gold"
              >
                {link.label}
              </Link>
            ))}
            {user?.role === "admin" && (
              <Link
                href="/admin"
                className="border-b border-line/60 py-5 font-display text-2xl text-gold"
              >
                Admin
              </Link>
            )}
            <Link
              href={user ? "/account" : "/login"}
              className="border-b border-line/60 py-5 font-display text-2xl text-ivory transition-colors hover:text-gold"
            >
              {user ? "Account" : "Sign in"}
            </Link>
            <Link
              href="/cart"
              className="py-5 font-display text-2xl text-ivory transition-colors hover:text-gold"
            >
              Cart
            </Link>
          </nav>
        </div>
      </div>
    </>
  );
}

function IconLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="relative p-2.5 text-ivory/80 transition-colors duration-300 hover:text-gold"
    >
      {children}
    </Link>
  );
}
