import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { RegisterForm } from "@/components/auth/forms/RegisterForm";
import { AuthPanel } from "@/components/auth/ui/AuthPanel";
import { authOptions } from "@/lib/auth/config";
import { isRegistrationAllowed } from "@/lib/auth/registration";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const [session, registrationAllowed] = await Promise.all([
    getServerSession(authOptions),
    isRegistrationAllowed()
  ]);

  if (session?.user) {
    redirect("/");
  }

  if (!registrationAllowed) {
    return (
      <AuthPanel
        title="Registration closed"
        description="New signups are disabled on this self-hosted Clipora instance."
        footerText="Already have an account?"
        footerHref="/auth/login"
        footerLinkText="Sign in"
      >
        <div className="space-y-5">
          <p className="rounded-xl border border-[#f1c7c3] bg-[#fce8e6] p-4 text-sm leading-6 text-[#b3261e]">
            Public registration has been disabled by the administrator (<code>ALLOW_REGISTRATION=false</code>).
          </p>
          <Link
            href="/auth/login"
            className="flex h-12 w-full items-center justify-center rounded-xl bg-[#fbbc04] px-4 text-sm font-semibold text-[#202124] shadow-sm transition hover:bg-[#f9ab00]"
          >
            Back to sign in
          </Link>
        </div>
      </AuthPanel>
    );
  }

  return (
    <AuthPanel
      title="Create account"
      description="Register with email and password to keep your notes tied to your account."
      footerText="Already have an account?"
      footerHref="/auth/login"
      footerLinkText="Sign in"
    >
      <RegisterForm />
    </AuthPanel>
  );
}
