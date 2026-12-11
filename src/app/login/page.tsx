import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, Building2, ShieldCheck, Users } from "lucide-react";
import { getSession } from "@/modules/auth/session";
import { LoginForm } from "@/components/auth/login-form";

export default async function LoginPage() {
  const session = await getSession();
  if (session) {
    redirect("/dashboard");
  }

  return (
    <main className="sentinel-login">
      <div className="sentinel-scene" aria-hidden="true">
        <div className="sentinel-orbit" />
        <div className="sentinel-scene-glow" />
      </div>

      <header className="sentinel-nav">
        <Link href="/login" className="sentinel-brand" aria-label="VetanOS Atlas home">
          <span className="sentinel-brand-mark">VO</span>
          <span>VETANOS <span className="text-primary">ATLAS</span></span>
        </Link>
        <div className="sentinel-nav-meta">
          <span className="sentinel-nav-dot" />
          INDIA-FIRST PEOPLE OPERATIONS
        </div>
      </header>

      <div className="sentinel-layout">
        <section className="sentinel-copy" aria-labelledby="sentinel-title">
          <p className="sentinel-eyebrow">
            <span className="sentinel-status-dot" />
            ONE WORKSPACE. EVERY PEOPLE MOMENT.
          </p>
          <h1 id="sentinel-title" className="sentinel-title">
            People,
            <br />
            <span>in rhythm.</span>
          </h1>
          <p className="sentinel-subtitle">
            The clarity to lead. The confidence to move.
          </p>
          <p className="sentinel-description">
            Bring your people, workforce operations, leave and payroll into one
            India-first workspace — built for precise decisions and smoother
            everyday work.
          </p>
          <div className="sentinel-proof">
            <span><ShieldCheck /> TENANT-AWARE ACCESS</span>
            <span><Building2 /> MULTI-ENTITY READY</span>
            <span><Users /> PEOPLE-CENTRIC</span>
          </div>
        </section>

        <aside className="sentinel-login-panel" aria-label="Sign in to VetanOS">
          <LoginForm />
        </aside>
      </div>

      <footer className="sentinel-footer">
        <span>VETANOS ATLAS · PEOPLE, TIME & PAY</span>
        <span>SECURE WORKSPACE ACCESS <ArrowUpRight className="inline size-3" /></span>
      </footer>
    </main>
  );
}
