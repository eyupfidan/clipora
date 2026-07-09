import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { AuthPanel } from "@/components/auth/AuthPanel";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { authOptions } from "@/lib/auth";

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
