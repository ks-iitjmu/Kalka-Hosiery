import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { getSiteSettings } from "@/lib/queries";
import { getSession } from "@/lib/auth";

/**
 * Shell for every customer-facing page. The admin panel lives outside this
 * group so it never inherits the storefront chrome.
 */
export default async function StorefrontLayout({
  children,
}: LayoutProps<"/">) {
  // The cookie claims are enough to decide what the header shows. Pages that
  // actually act on the user's behalf call `getCurrentUser()` and hit the
  // database instead — this is presentation only.
  const [settings, session] = await Promise.all([
    getSiteSettings(),
    getSession(),
  ]);

  return (
    <>
      <Header
        businessName={settings.businessName}
        user={session && { name: session.name, role: session.role }}
      />
      <main className="flex-1">{children}</main>
      <Footer settings={settings} />
    </>
  );
}
