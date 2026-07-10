import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { LoginForm } from "@/components/auth/forms/LoginForm";
import { AuthPanel } from "@/components/auth/ui/AuthPanel";
import { GoogleSignInButton } from "@/components/auth/ui/GoogleSignInButton";
import { authOptions, isGoogleAuthConfigured } from "@/lib/auth/config";

type LoginPageProps = {
  searchParams?: Promise<{
    registered?: string;
    reset?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const session = await getServerSession(authOptions);
  const params = await searchParams;
  const isGoogleEnabled = isGoogleAuthConfigured();

  if (session?.user) {
    redirect("/");
  }

  return (
    <AuthPanel
      title="Sign in"
      description="Access your private Clipora notes with email and password or Google."
      footerText="No account yet?"
      footerHref="/auth/register"
      footerLinkText="Create one"
    >
      {params?.registered ? (
        <p className="mb-4 rounded-lg border border-[#cde7d8] bg-[#f1fbf5] p-3 text-sm text-[#137333]">
          Account created. You can sign in now.
        </p>
      ) : null}
      {params?.reset ? (
        <p className="mb-4 rounded-lg border border-[#cde7d8] bg-[#f1fbf5] p-3 text-sm text-[#137333]">
          Password updated. You can sign in now.
        </p>
      ) : null}
      <div className="space-y-5">
        {isGoogleEnabled ? (
          <>
            <GoogleSignInButton />
            <div className="flex items-center gap-3 text-xs uppercase tracking-wide text-[#5f6368]">
              <span className="h-px flex-1 bg-[#e0e0e0]" />
              or
              <span className="h-px flex-1 bg-[#e0e0e0]" />
            </div>
          </>
        ) : null}
        <LoginForm />
        <Link href="/auth/forgot-password" className="block text-center text-sm font-semibold text-[#0b57d0]">
          Forgot password?
        </Link>
      </div>
    </AuthPanel>
  );
}
