import { notFound } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { AdminNav } from "@/components/admin/AdminNav";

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
    <div className="flex min-h-screen flex-col bg-ink lg:flex-row">
      <aside className="border-b border-line bg-surface/40 lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-6 py-5 lg:block lg:py-7">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-gold">
              Admin
            </p>
            <p className="mt-1 truncate text-sm text-slate">{user.name}</p>
          </div>
          <Link
            href="/"
            className="text-[11px] uppercase tracking-[0.18em] text-slate transition-colors hover:text-gold lg:mt-4 lg:block"
          >
            View shop →
          </Link>
        </div>

        <AdminNav />
      </aside>

      {/* Deliberately plain and dense — this is a tool used daily, not a
          storefront. It does not inherit the Midnight & Gold styling. */}
      <main className="flex-1 px-6 py-8 sm:px-10 sm:py-12">{children}</main>
    </div>
  );
}
