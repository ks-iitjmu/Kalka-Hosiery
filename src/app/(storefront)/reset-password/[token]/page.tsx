import type { Metadata } from "next";
import { AuthLink, AuthShell } from "@/components/auth/AuthShell";
import { ResetPasswordForm } from "@/components/auth/PasswordResetForms";

export const metadata: Metadata = { title: "Choose a New Password" };

export default async function ResetPasswordPage({
  params,
}: PageProps<"/reset-password/[token]">) {
  const { token } = await params;

  return (
    <AuthShell
      eyebrow="Almost Done"
      heading="Choose a new password"
      body="Once you save this, you will be signed in and any other devices will be signed out."
      footer={<AuthLink href="/login">Back to sign in</AuthLink>}
    >
      <ResetPasswordForm token={token} />
    </AuthShell>
  );
}
