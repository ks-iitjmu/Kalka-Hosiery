import type { Metadata } from "next";
import { AuthLink, AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Sign In" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;

  return (
    <AuthShell
      eyebrow="Welcome Back"
      heading="Sign in"
      body="Sign in to place an order, track a delivery or manage your saved addresses."
      footer={
        <>
          Don&rsquo;t have an account?{" "}
          <AuthLink href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}>
            Create one
          </AuthLink>
        </>
      }
    >
      <LoginForm next={next} />
    </AuthShell>
  );
}
