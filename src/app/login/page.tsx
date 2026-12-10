import { redirect } from "next/navigation";
import { getSession } from "@/modules/auth/session";
import { LoginForm } from "@/components/auth/login-form";

export default async function LoginPage() {
  const session = await getSession();
  if (session) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/30 px-4 py-12">
      <LoginForm />
      <p className="mt-6 text-center text-xs text-muted-foreground">
        Multi-tenant isolated sessions · India-first payroll & compliance foundation
      </p>
    </div>
  );
}
