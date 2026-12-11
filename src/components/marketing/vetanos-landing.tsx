"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  BellRing,
  Building2,
  CalendarClock,
  ChartNoAxesCombined,
  CheckCircle2,
  ChevronRight,
  FileCheck2,
  GitBranch,
  Landmark,
  Layers3,
  LockKeyhole,
  Menu,
  ShieldCheck,
  Sparkles,
  Users,
  WalletCards,
  X,
} from "lucide-react";
import { SkyTearCanvas } from "@/components/marketing/sky-tear-canvas";

const AVATAR_SHEET = "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_094139_ba6408ec-3977-49ad-bba9-e0e20f5f557a.png&w=200&q=85";
const STATUE_COLLAGE = "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_094339_21b17037-cb1b-43e1-9e92-030a5e55fb67.png&w=1400&q=88";

const featureTabs = [
  {
    label: "People",
    title: "Give every employee moment a clear place.",
    paragraph: "Keep employee records, reporting lines, locations and lifecycle changes together in a role-aware people workspace.",
    icon: Users,
    tag: "Core HR",
    features: [
      ["Employee records", "A consistent employee profile and history."],
      ["Org structure", "See teams, departments and reporting lines."],
      ["Lifecycle", "Support employee changes from join to exit."],
      ["Self service", "Give employees a focused personal workspace."],
    ],
    bars: [36, 58, 46, 82, 66, 42, 72],
    highlight: 3,
    guide: 56,
  },
  {
    label: "Time & Leave",
    title: "Make time, attendance and leave easier to follow.",
    paragraph: "Bring shifts, check-ins, time-off balances and approval queues into one consistent operational view.",
    icon: CalendarClock,
    tag: "Time & leave",
    features: [
      ["Attendance", "Daily records with clear status."],
      ["Shift planning", "Keep working patterns visible."],
      ["Leave balances", "Show allocated, used and pending time."],
      ["Approvals", "Make the next action easy to find."],
    ],
    bars: [46, 72, 62, 88, 54, 36, 64],
    highlight: 3,
    guide: 63,
  },
  {
    label: "Payroll",
    title: "Bring payroll work into a controlled workflow.",
    paragraph: "Organise pay structures, payroll cycles, review steps and payslip access with permissions around sensitive information.",
    icon: WalletCards,
    tag: "Payroll",
    features: [
      ["Pay structures", "Keep configurable components organised."],
      ["Payroll runs", "Track each cycle and its status."],
      ["Maker-checker", "Separate preparation and approval."],
      ["Payslips", "Give employees secure access to records."],
    ],
    bars: [30, 52, 68, 62, 90, 58, 76],
    highlight: 4,
    guide: 48,
  },
  {
    label: "Insights",
    title: "Turn everyday people activity into useful context.",
    paragraph: "Review tenant-scoped workforce, attendance and leave information, with payroll visibility controlled by role permissions.",
    icon: ChartNoAxesCombined,
    tag: "Workforce insights",
    features: [
      ["Headcount", "Review active workforce by team."],
      ["Attendance trends", "Understand recorded time signals."],
      ["Leave activity", "See requests and approval states."],
      ["Access controls", "Keep sensitive views permission-aware."],
    ],
    bars: [40, 54, 48, 76, 92, 58, 70],
    highlight: 4,
    guide: 51,
  },
] as const;

const moduleNames = [
  "CORE HR",
  "TIME & ATTENDANCE",
  "LEAVE",
  "PAYROLL",
  "TALENT",
  "WORKFLOWS",
  "REPORTS",
];

function BrandMark() {
  return (
    <span className="vt-brand-symbol" aria-hidden="true">
      <svg viewBox="0 0 32 32" fill="none">
        <path d="M6 25.5V6.5h19" stroke="currentColor" strokeWidth="1.8" />
        <path d="M6 25.5A19 19 0 0 0 25 6.5" stroke="currentColor" strokeWidth="1.8" />
        <path d="M11 25.5A14 14 0 0 0 25 11.5" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    </span>
  );
}

function AvatarStack() {
  return (
    <div className="vt-avatar-stack" aria-hidden="true">
      <span className="vt-avatar vt-avatar--one" style={{ backgroundImage: `url(${AVATAR_SHEET})` }} />
      <span className="vt-avatar vt-avatar--two" style={{ backgroundImage: `url(${AVATAR_SHEET})` }} />
      <span className="vt-avatar vt-avatar--three" style={{ backgroundImage: `url(${AVATAR_SHEET})` }} />
      <span className="vt-avatar vt-avatar--four" style={{ backgroundImage: `url(${AVATAR_SHEET})` }} />
    </div>
  );
}

function ModuleMarquee() {
  return (
    <div className="vt-marquee" aria-label="VetanOS modules">
      <div className="vt-marquee-track">
        {[0, 1, 2].map((copy) => (
          <div className="vt-marquee-set" key={copy} aria-hidden={copy > 0}>
            {moduleNames.map((name, index) => (
              <span className="vt-marquee-item" key={name}>
                <span className={`vt-marquee-glyph vt-marquee-glyph--${index + 1}`} />
                {name}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function FeatureChart({ tab }: { tab: (typeof featureTabs)[number] }) {
  return (
    <div className="vt-chart-glass" aria-label="Illustrative module activity visual">
      <div className="vt-chart-panel">
        <div className="vt-chart-topline">
          <div>
            <span className="vt-chart-kicker">WORKSPACE PREVIEW</span>
            <strong>{tab.tag}</strong>
          </div>
          <span className="vt-chart-menu"><i /><i /><i /></span>
        </div>
        <div className="vt-chart-area">
          <div className="vt-chart-guide" style={{ bottom: `${tab.guide}%` }}>
            <span>Illustrative</span>
          </div>
          <div className="vt-chart-bars">
            {tab.bars.map((height, index) => (
              <span
                className={index === tab.highlight ? "is-highlighted" : ""}
                key={index}
                style={{ height: `${height}%`, transitionDelay: `${index * 45}ms` }}
              >
                {index === tab.highlight && <i />}
              </span>
            ))}
          </div>
        </div>
        <div className="vt-chart-days">
          {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
            <span key={index}>{day}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function VetanOSLanding() {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [manualTabs, setManualTabs] = React.useState(false);
  const [revealed, setRevealed] = React.useState(false);
  const active = featureTabs[activeTab];
  const ActiveIcon = active.icon;

  React.useEffect(() => {
    if (paused || manualTabs) return;
    const timer = window.setTimeout(() => {
      setActiveTab((value) => (value + 1) % featureTabs.length);
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [activeTab, paused, manualTabs]);

  React.useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>(".vt-reveal"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      nodes.forEach((node) => node.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -30px 0px" });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    const hideHint = () => setRevealed(true);
    window.addEventListener("pointermove", hideHint, { once: true, passive: true });
    return () => window.removeEventListener("pointermove", hideHint);
  }, []);

  return (
    <main className="vt-page">
      <section className="vt-hero" aria-label="VetanOS introduction">
        <SkyTearCanvas variant="hero" className="vt-sky-canvas" />
        <div className="vt-hero-shade" />
        <header className="vt-nav">
          <div className="vt-nav-brand">
            <Link href="/" className="vt-brand-lockup" aria-label="VetanOS home">
              <BrandMark />
              <span>VetanOS</span>
              <small>HRMS</small>
            </Link>
            <button
              className={`vt-menu-button ${menuOpen ? "is-open" : ""}`}
              type="button"
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((value) => !value)}
            >
              {menuOpen ? <X size={18} /> : <><i /><i /></>}
            </button>
          </div>
          <nav className="vt-nav-actions" aria-label="Main navigation">
            <Link className="vt-sign-in" href="/login">Sign In</Link>
            <Link className="vt-nav-cta" href="/login">Explore VetanOS <ArrowUpRight size={15} /></Link>
          </nav>
          {menuOpen && (
            <div className="vt-menu-panel">
              <span className="vt-menu-label">WORKSPACE MODULES</span>
              {[
                ["People", Users],
                ["Attendance", CalendarClock],
                ["Leave", FileCheck2],
                ["Payroll", WalletCards],
                ["Reports", ChartNoAxesCombined],
              ].map(([label, Icon]) => {
                const MenuIcon = Icon as React.ComponentType<{ size?: number }>;
                return (
                  <Link href="/login" key={label as string} onClick={() => setMenuOpen(false)}>
                    <MenuIcon size={15} />
                    {label as string}
                    <ChevronRight size={14} />
                  </Link>
                );
              })}
              <p>Sign in to open your organisation workspace.</p>
            </div>
          )}
        </header>

        <div className="vt-hero-copy">
          <p className="vt-eyebrow"><span /> PEOPLE OPERATIONS, CONNECTED</p>
          <h1>People,<br /><em>in rhythm.</em></h1>
          <p className="vt-hero-subtitle">
            A clearer way to bring employee records, time, leave and payroll work together.
          </p>
          <div className="vt-hero-buttons">
            <Link className="vt-button vt-button--blue" href="/login">Enter your workspace <ArrowUpRight size={16} /></Link>
            <a className="vt-button vt-button--text" href="#platform">Discover the platform <ArrowDownRight size={16} /></a>
          </div>
        </div>
        <div className={`vt-hero-hint ${revealed ? "is-hidden" : ""}`}>MOVE TO REVEAL THE WORKSPACE</div>
        <div className="vt-hero-index"><span>VETANOS ATLAS</span><span>01 / 03</span></div>
      </section>

      <section className="vt-intro vt-reveal" id="platform">
        <div className="vt-social-proof">
          <span className="vt-hairline" />
          <AvatarStack />
          <span className="vt-social-copy">A people-first workspace for modern Indian teams</span>
          <span className="vt-hairline" />
        </div>
        <div className="vt-intro-title-mask">
          <h2>People. Time. Payroll.<br /><em>One connected workspace.</em></h2>
        </div>
        <p className="vt-intro-description">
          VetanOS brings the everyday work of HR into one considered system — from employee records and attendance to leave, payroll operations and workforce insights.
        </p>
      </section>

      <ModuleMarquee />

      <section className="vt-features vt-reveal" id="features">
        <div className="vt-feature-copy">
          <div
            className="vt-tab-bar"
            role="tablist"
            aria-label="VetanOS capabilities"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            {featureTabs.map((tab, index) => (
              <button
                key={tab.label}
                type="button"
                role="tab"
                id={`vt-tab-${index}`}
                aria-selected={activeTab === index}
                aria-controls="vt-feature-panel"
                className={activeTab === index ? "is-active" : ""}
                onClick={() => {
                  setActiveTab(index);
                  setManualTabs(true);
                }}
              >
                {tab.label}
                {activeTab === index && !manualTabs && <span className={paused ? "vt-tab-progress is-paused" : "vt-tab-progress"} />}
              </button>
            ))}
          </div>

          <div className="vt-feature-content" id="vt-feature-panel" role="tabpanel" aria-labelledby={`vt-tab-${activeTab}`}>
            <div className="vt-feature-heading">
              <span className="vt-feature-kicker"><ActiveIcon size={15} /> {active.tag}</span>
              <h2 key={active.title}>{active.title}</h2>
              <p key={active.paragraph}>{active.paragraph}</p>
            </div>
            <div className="vt-feature-grid">
              {active.features.map(([label, detail], index) => {
                const icons = [CheckCircle2, GitBranch, BellRing, ShieldCheck];
                const Icon = icons[index];
                return (
                  <div className="vt-feature-item" key={label}>
                    <Icon size={18} strokeWidth={1.6} />
                    <div><strong>{label}</strong><span>{detail}</span></div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="vt-feature-visual">
          <div className="vt-statue-image" style={{ backgroundImage: `url(${STATUE_COLLAGE})` }} role="img" aria-label="Classical stone sculptures against a clouded sky" />
          <FeatureChart tab={active} />
          <div className="vt-image-caption"><span>VETANOS ATLAS</span><span>PEOPLE OPERATIONS, CONSIDERED</span></div>
        </div>
      </section>

      <section className="vt-principles vt-reveal">
        <div className="vt-principles-heading">
          <span className="vt-section-kicker">BUILT AROUND REAL HR WORK</span>
          <h2>Clarity for the work<br /><em>that keeps teams moving.</em></h2>
        </div>
        <div className="vt-principle-list">
          <article>
            <span className="vt-principle-icon"><Landmark size={18} /></span>
            <div><h3>India-first operations</h3><p>Work with Indian employee, location, legal-entity and payroll structures.</p></div>
            <span className="vt-principle-number">01</span>
          </article>
          <article>
            <span className="vt-principle-icon"><LockKeyhole size={18} /></span>
            <div><h3>Access with purpose</h3><p>Keep workspace actions and sensitive views scoped to roles and permissions.</p></div>
            <span className="vt-principle-number">02</span>
          </article>
          <article>
            <span className="vt-principle-icon"><Layers3 size={18} /></span>
            <div><h3>One connected system</h3><p>Bring people, attendance, leave, payroll and reporting into a shared experience.</p></div>
            <span className="vt-principle-number">03</span>
          </article>
          <article>
            <span className="vt-principle-icon"><Building2 size={18} /></span>
            <div><h3>Multi-entity ready</h3><p>Support tenant and legal-entity context as organisations grow.</p></div>
            <span className="vt-principle-number">04</span>
          </article>
        </div>
      </section>

      <section className="vt-night-band">
        <SkyTearCanvas variant="night" className="vt-sky-canvas" />
        <div className="vt-night-overlay" />
        <div className="vt-night-heading">
          <span className="vt-eyebrow"><span /> FROM ACTIVITY TO CLARITY</span>
          <h2>Turn people data<br /><em>into decisions.</em></h2>
        </div>
        <p className="vt-night-copy">Employee information, time, leave and payroll workflows — together, so the next step is easier to see.</p>
        <Link className="vt-night-cta" href="/login">Sign in to VetanOS <ArrowUpRight size={16} /></Link>
        <span className="vt-night-index">02 / 03</span>
      </section>

      <footer className="vt-footer">
        <Link href="/" className="vt-footer-brand"><BrandMark /><span>VetanOS</span><small>HRMS</small></Link>
        <span className="vt-footer-center">People · Time · Payroll · India</span>
        <span className="vt-footer-copyright">© {new Date().getFullYear()} VetanOS</span>
      </footer>
    </main>
  );
}
