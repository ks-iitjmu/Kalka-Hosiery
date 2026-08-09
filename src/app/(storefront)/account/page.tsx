import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/account/ProfileForm";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Your Profile" };

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");

  return (
    <div>
      <h2 className="font-display text-3xl text-ivory">Your details</h2>
      <div className="rule-gold mt-5 mb-9" />
      <div className="max-w-lg">
        <ProfileForm name={user.name} phone={user.phone} email={user.email} />
      </div>
    </div>
  );
}
