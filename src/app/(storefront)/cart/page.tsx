import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";
import { CartView } from "@/components/cart/CartView";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Your Cart",
  robots: { index: false, follow: false },
};

export default async function CartPage() {
  // Only decides which button to show; checkout re-checks properly.
  const session = await getSession();

  return (
    <>
      <PageHeader
        eyebrow="Your Selection"
        heading="Cart"
        body="Check the sizes and colours before you continue. Prices are confirmed against the shop when this page loads."
      />
      <CartView signedIn={Boolean(session)} />
    </>
  );
}
