import { notFound } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { AdminNav } from "@/components/admin/AdminNav";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export const metadata = {
  title: "Admin",
  // Keep the dashboard out of search results entirely
  robots: { index: false, follow: false },
};

/**
 * The real authorization boundary for the admin area.
 *
 * `proxy.ts` only redirects signed-out visitors — it reads the cookie, which
 * still says "admin" after someone has been demoted. This re-reads the database
 * on every request and 404s anyone who isn't an admin, so the dashboard's
 * existence is never confirmed to a customer.
 */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") notFound();

  return (
    <div className="flex min-h-screen flex-col bg-ink text-ivory lg:flex-row">
      {/* Stays put while a long list of orders or products scrolls past.
          `self-start` is what makes it work: a flex child stretches to the
          height of its row by default, and an element already as tall as its
          container has nothing to stick to. Shrinking it to its own height
          first gives `sticky` something to do.

          `h-screen` plus its own overflow means the nav scrolls internally on a
          short screen rather than having its lower entries cut off. */}
      <aside className="border-b border-line bg-surface/40 lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:self-start lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-6 py-5 lg:block lg:py-7">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-gold">
              Admin
            </p>
            <p className="mt-1 truncate text-sm text-slate">{user.name}</p>
          </div>
          <div className="flex items-center gap-3 lg:mt-4 lg:block">
            <Link
              href="/"
              className="text-[11px] uppercase tracking-[0.18em] text-slate transition-colors hover:text-gold lg:block"
            >
              View shop →
            </Link>
            {/* The storefront header isn't rendered here, so without this the
                only way to change theme would be to leave the dashboard. */}
            <ThemeToggle className="text-slate transition-colors hover:text-gold lg:mt-3 lg:flex" />
          </div>
        </div>

        <AdminNav />
      </aside>

      {/* Deliberately plain and dense — this is a tool used daily, not a
          storefront. It does not inherit the Midnight & Gold styling.

          `min-w-0` keeps a wide table inside its own scroller. A flex child
          defaults to `min-width: auto`, which resolves to the min-content width
          of its contents — and the tables carry `min-w-150` (600px). Without
          this the column stretches to 600px and the whole page scrolls
          sideways, taking the sidebar with it, instead of the table scrolling
          within itself. */}
      <main className="min-w-0 flex-1 px-6 py-8 sm:px-10 sm:py-12">
        {children}
      </main>
    </div>
  );
}
