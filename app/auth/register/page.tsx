import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { RegisterForm } from "@/components/auth/forms/RegisterForm";
import { AuthPanel } from "@/components/auth/ui/AuthPanel";
import { authOptions } from "@/lib/auth/config";

export default async function RegisterPage() {
  const session = await getServerSession(authOptions);

  if (session?.user) {
    redirect("/");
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
