import { redirect } from "next/navigation";
import { Building2, LockKeyhole, ShieldCheck } from "lucide-react";
import { getSession } from "@/modules/auth/session";
import { LoginForm } from "@/components/auth/login-form";

export default async function LoginPage() {
  const session = await getSession();
  if (session) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-background px-4 py-10">
      <div className="mx-auto grid w-full max-w-5xl items-center gap-10 lg:grid-cols-2 lg:gap-14">
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground text-xs font-semibold tracking-tight">
              VO
            </div>
            <span className="text-sm font-semibold tracking-tight text-foreground">
              VetanOS Atlas
            </span>
          </div>

          <div className="flex flex-col gap-3">
            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Human Intelligence.
              <br />
              Enterprise Precision.
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              An India-first, multi-tenant HRMS unifying Core HR, IST Time &
              Attendance, Leave Governance, and Maker-Checker Payroll in one
              auditable workspace.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 pt-2">
            <div className="flex flex-col gap-1 rounded-xl border bg-card p-3.5">
              <ShieldCheck className="size-4 text-primary" />
              <span className="text-xs font-medium mt-1">Tenant Isolated</span>
              <span className="text-[11px] text-muted-foreground">
                Scoped sessions & PII masking
              </span>
            </div>
            <div className="flex flex-col gap-1 rounded-xl border bg-card p-3.5">
              <Building2 className="size-4 text-primary" />
              <span className="text-xs font-medium mt-1">Multi-Entity</span>
              <span className="text-[11px] text-muted-foreground">
                State PT & INR localization
              </span>
            </div>
            <div className="flex flex-col gap-1 rounded-xl border bg-card p-3.5">
              <LockKeyhole className="size-4 text-primary" />
              <span className="text-xs font-medium mt-1">Maker-Checker</span>
              <span className="text-[11px] text-muted-foreground">
                Audited payroll & approvals
              </span>
            </div>
          </div>
        </div>

        <div className="flex justify-center lg:justify-end">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
