import { redirect } from "next/navigation";
import Link from "next/link";
import { Building2, CalendarClock, ShieldCheck, Users } from "lucide-react";
import { getSession } from "@/modules/auth/session";
import { LoginForm } from "@/components/auth/login-form";

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <main className="login-page">
      <div className="login-shell">
        <header className="login-header">
          <Link href="/login" className="login-brand" aria-label="VetanOS home">
            <span className="login-brand-mark">VO</span>
            <span className="login-brand-name">VetanOS <span>HRMS</span></span>
          </Link>
          <p className="login-header-note">India-first people operations platform</p>
        </header>
        <div className="login-layout">
          <section className="login-intro" aria-labelledby="login-page-title">
            <p className="login-eyebrow">PEOPLE OPERATIONS, CONNECTED</p>
            <h1 id="login-page-title" className="login-title">
              A clearer way to manage your workforce.
              <span>Built for the work behind great teams.</span>
            </h1>
            <p className="login-description">
              Bring employee records, attendance, leave and payroll operations together in one secure workspace, designed around the needs of Indian organizations.
            </p>
            <div className="login-feature-grid">
              <div className="login-feature">
                <span className="login-feature-icon"><Users className="size-4" /></span>
                <div><strong>People & lifecycle</strong><span>Keep employee information and key moments organized.</span></div>
              </div>
              <div className="login-feature">
                <span className="login-feature-icon"><CalendarClock className="size-4" /></span>
                <div><strong>Time & leave</strong><span>Give teams a clear view of attendance and time off.</span></div>
              </div>
              <div className="login-feature">
                <span className="login-feature-icon"><Building2 className="size-4" /></span>
                <div><strong>Multi-entity operations</strong><span>Support company structures and role-based access.</span></div>
              </div>
            </div>
          </section>
          <section className="login-auth-card" aria-label="Sign in to VetanOS">
            <LoginForm />
            <p className="login-security-note">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
              Access is scoped to your organization and assigned permissions.
            </p>
          </section>
        </div>
        <footer className="login-footer">
          <span>© {new Date().getFullYear()} VetanOS</span>
          <span>People · Time · Payroll</span>
        </footer>
      </div>
    </main>
  );
}
