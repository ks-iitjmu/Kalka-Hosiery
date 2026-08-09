import type { Metadata } from "next";
import { AuthLink, AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = { title: "Create Account" };

export default async function RegisterPage({
  searchParams,
}: PageProps<"/register">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;

  return (
    <AuthShell
      eyebrow="Join Us"
      heading="Create an account"
      body="An account keeps your addresses and order history in one place, so ordering next winter takes a minute."
      footer={
        <>
          Already have an account?{" "}
          <AuthLink href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}>
            Sign in
          </AuthLink>
        </>
      }
    >
      <RegisterForm next={next} />
    </AuthShell>
  );
}
