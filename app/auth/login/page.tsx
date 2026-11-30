import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { LoginForm } from "@/components/auth/forms/LoginForm";
import { AuthPanel } from "@/components/auth/ui/AuthPanel";
import { GoogleSignInButton } from "@/components/auth/ui/GoogleSignInButton";
import { authOptions, isGoogleAuthConfigured } from "@/lib/auth/config";
import { isRegistrationAllowed } from "@/lib/auth/registration";

export const dynamic = "force-dynamic";

type LoginPageProps = {
  searchParams?: Promise<{
    registered?: string;
    reset?: string;
    error?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const [session, params, registrationAllowed] = await Promise.all([
    getServerSession(authOptions),
    searchParams,
    isRegistrationAllowed()
  ]);
  const isGoogleEnabled = isGoogleAuthConfigured();

  if (session?.user) {
    redirect("/");
  }

  return (
    <AuthPanel
      title="Sign in"
      description="Access your private Clipora notes with email and password or Google."
      footerText={registrationAllowed ? "No account yet?" : undefined}
      footerHref={registrationAllowed ? "/auth/register" : undefined}
      footerLinkText={registrationAllowed ? "Create one" : undefined}
    >
      {params?.error === "RegistrationDisabled" ? (
        <p className="mb-5 rounded-xl border border-[#f1c7c3] bg-[#fce8e6] p-3.5 text-sm text-[#b3261e]">
          New account registration is disabled on this server.
        </p>
      ) : null}
      {params?.registered ? (
        <p className="mb-5 rounded-xl border border-[#cde7d8] bg-[#f1fbf5] p-3.5 text-sm text-[#137333]">
          Account created. You can sign in now.
        </p>
      ) : null}
      {params?.reset ? (
        <p className="mb-5 rounded-xl border border-[#cde7d8] bg-[#f1fbf5] p-3.5 text-sm text-[#137333]">
          Password updated. You can sign in now.
        </p>
      ) : null}
      <div className="space-y-5">
        {isGoogleEnabled ? (
          <>
            <GoogleSignInButton />
            <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-[0.14em] text-[#80868b]">
              <span className="h-px flex-1 bg-[#e0e0e0]" />
              or
              <span className="h-px flex-1 bg-[#e0e0e0]" />
            </div>
          </>
        ) : null}
        <LoginForm />
        <Link href="/auth/forgot-password" className="block rounded text-center text-sm font-semibold text-[#5f6368] underline decoration-[#fbbc04] decoration-2 underline-offset-4 transition hover:text-[#202124] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f9ab00]">
          Forgot password?
        </Link>
      </div>
    </AuthPanel>
  );
}
