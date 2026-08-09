import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AddressBook, type SavedAddress } from "@/components/account/AddressBook";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { serialize } from "@/lib/utils";

export const metadata: Metadata = { title: "Your Addresses" };

export default async function AddressesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account/addresses");

  await connectDB();
  // Scoped to the session's own id — never an id from the URL.
  const record = await User.findById(user.id).select("addresses").lean();
  const addresses = serialize(record?.addresses ?? []) as unknown as SavedAddress[];

  return (
    <div>
      <h2 className="font-display text-3xl text-ivory">Saved addresses</h2>
      <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate">
        Addresses saved here appear at checkout, so ordering next time takes a
        few seconds.
      </p>
      <div className="rule-gold mt-6 mb-9" />
      <AddressBook addresses={addresses} />
    </div>
  );
}
