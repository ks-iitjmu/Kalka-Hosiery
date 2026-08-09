import { redirect } from "next/navigation";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { AccountNav } from "@/components/account/AccountNav";
import { getCurrentUser } from "@/lib/auth";

export default async function AccountLayout({
  children,
}: LayoutProps<"/account">) {
  // Middleware already redirects signed-out visitors, but it only reads the
  // cookie. This is the real check: the account must still exist and the
  // session must postdate any password reset.
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");

  return (
    <>
      <div className="border-b border-line bg-surface/25 pt-32 pb-12 sm:pt-40 sm:pb-16">
        <Container size="wide">
          <p className="eyebrow">Your Account</p>
          <h1 className="display-lg mt-5 text-ivory">{user.name}</h1>
          {/* Email addresses have no spaces to break at, so a long one would
              push the page wider than the phone screen. */}
          <p className="mt-4 wrap-break-word text-sm text-slate">{user.email}</p>
          {user.role === "admin" && (
            <Link
              href="/admin"
              className="link-underline mt-6 inline-block text-[11px] uppercase tracking-[0.22em] text-gold"
            >
              Go to admin dashboard
            </Link>
          )}
        </Container>
      </div>

      <Container size="wide" className="py-14 sm:py-20">
        {/* `min-w-0` on both columns is load-bearing. A grid item defaults to
            `min-width: auto`, which resolves to the min-content width of what
            is inside it — so a wide nav or a table would stretch its track and
            push the whole page sideways instead of scrolling within itself. */}
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="min-w-0 lg:col-span-3">
            <AccountNav />
          </div>
          <div className="min-w-0 lg:col-span-9">{children}</div>
        </div>
      </Container>
    </>
  );
}
