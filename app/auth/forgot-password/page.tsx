import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ForgotPasswordForm } from "@/components/auth/forms/ForgotPasswordForm";
import { AuthPanel } from "@/components/auth/ui/AuthPanel";
import { authOptions } from "@/lib/auth/config";

export default async function ForgotPasswordPage() {
  const session = await getServerSession(authOptions);

  if (session?.user) {
    redirect("/");
  }

  return (
    <AuthPanel
      title="Reset password"
      description="Enter your email and Clipora will prepare a password reset link."
      footerText="Remembered it?"
      footerHref="/auth/login"
      footerLinkText="Sign in"
    >
      <ForgotPasswordForm />
    </AuthPanel>
  );
}
