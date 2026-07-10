import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ResetPasswordForm } from "@/components/auth/forms/ResetPasswordForm";
import { AuthPanel } from "@/components/auth/ui/AuthPanel";
import { authOptions } from "@/lib/auth/config";

type ResetPasswordPageProps = {
  searchParams?: Promise<{
    token?: string;
  }>;
};

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const [session, params] = await Promise.all([getServerSession(authOptions), searchParams]);

  if (session?.user) {
    redirect("/");
  }

  if (!params?.token) {
    redirect("/auth/forgot-password");
  }

  return (
    <AuthPanel
      title="Choose new password"
      description="Use at least 8 characters. This reset link can only be used once."
      footerText="Back to"
      footerHref="/auth/login"
      footerLinkText="sign in"
    >
      <ResetPasswordForm token={params.token} />
    </AuthPanel>
  );
}
