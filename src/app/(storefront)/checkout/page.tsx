import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { CheckoutView } from "@/components/checkout/CheckoutView";
import type { SavedAddress } from "@/components/account/AddressBook";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { serialize } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  // The real guard. Middleware only redirects on a missing cookie.
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=%2Fcheckout");

  await connectDB();
  const record = await User.findById(user.id).select("addresses").lean();
  const addresses = serialize(record?.addresses ?? []) as unknown as SavedAddress[];

  return (
    <>
      <PageHeader
        eyebrow="Almost There"
        heading="Checkout"
        body="Confirm where this is going, then pay securely through Razorpay."
      />
      <CheckoutView addresses={addresses} customerName={user.name} />
    </>
  );
}
