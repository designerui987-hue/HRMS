import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  FileCheck2,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { requirePermission, hasPermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";

const hiringStages = [
  {
    number: "01",
    title: "Requisition",
    description: "Role brief, headcount approval and hiring owner.",
    icon: BriefcaseBusiness,
  },
  {
    number: "02",
    title: "Source",
    description: "Sourcing channels, referrals and candidate intake.",
    icon: Search,
  },
  {
    number: "03",
    title: "Evaluate",
    description: "Screening, interview loops and structured feedback.",
    icon: Users,
  },
  {
    number: "04",
    title: "Offer",
    description: "Compensation review, approvals and offer release.",
    icon: FileCheck2,
  },
  {
    number: "05",
    title: "Onboard",
    description: "Convert the accepted offer into an employee journey.",
    icon: CalendarDays,
  },
];

export default async function RecruitmentPage() {
  const session = await requirePermission(PERMISSIONS.RECRUITMENT_READ);
  const canManageRecruitment = hasPermission(session, PERMISSIONS.RECRUITMENT_WRITE);

  return (
    <div className="atlas-recruitment-page flex flex-col gap-6">
      <PageHeader
        eyebrow="TALENT / ACQUISITION"
        title="Recruitment & ATS"
        badge="Phase 4 · UI preview"
        description="A considered hiring workspace, from approved headcount to a confident first day."
      />

      <div className="flex items-start gap-3 rounded-xl border border-info/20 bg-info/5 p-4">
        <div className="grid size-9 shrink-0 place-items-center rounded-lg border border-info/20 bg-card text-info">
          <Sparkles className="size-4" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <strong className="text-sm font-semibold">ATS workspace preview</strong>
            <Badge variant="outline">Phase 4</Badge>
          </div>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            The hiring journey and candidate workspace are designed, but requisition and candidate records are not connected yet. No sample pipeline data is presented as live activity.
          </p>
        </div>
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="atlas-eyebrow">THE HIRING JOURNEY</p>
            <h2 className="mt-1 text-lg font-semibold tracking-[-0.04em]">One connected candidate experience</h2>
          </div>
          <span className="text-xs text-muted-foreground">Workflow architecture preview</span>
        </div>
        <div className="atlas-hiring-stages">
          {hiringStages.map((stage, index) => {
            const Icon = stage.icon;
            return (
              <div className="atlas-hiring-stage" key={stage.number}>
                <div className="atlas-stage-topline">
                  <span>{stage.number}</span>
                  <Icon className="size-4" />
                </div>
                <h3>{stage.title}</h3>
                <p>{stage.description}</p>
                <div className="atlas-stage-footer">
                  <span>Workflow step</span>
                  {index < hiringStages.length - 1 && <ArrowRight className="size-3.5" />}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <Card className="atlas-card-surface rounded-2xl">
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div>
              <CardTitle className="text-base">Candidate pipeline</CardTitle>
              <CardDescription>Stage-based hiring board</CardDescription>
            </div>
            <Badge variant="outline">Awaiting ATS data</Badge>
          </CardHeader>
          <CardContent>
            <div className="atlas-recruitment-empty">
              <div className="atlas-recruitment-empty-icon">
                <Users className="size-6" />
              </div>
              <h3>Your next great hire starts here.</h3>
              <p>
                The candidate board will populate when requisition and candidate
                records are connected. No sample candidates or pipeline totals
                are being shown as live data.
              </p>
              <div className="atlas-recruitment-empty-steps">
                <span><i /> Requisition records</span>
                <span><i /> Candidate profiles</span>
                <span><i /> Interview feedback</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="atlas-card-surface rounded-2xl">
          <CardHeader>
            <CardTitle className="text-base">Built for a considered hiring process</CardTitle>
            <CardDescription>Experience principles for the ATS rollout</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="atlas-recruitment-principle">
              <span className="atlas-recruitment-principle-icon"><ShieldCheck className="size-4" /></span>
              <div>
                <strong>Clear ownership</strong>
                <p>Requisition owners, hiring managers and approvers stay visible at each step.</p>
              </div>
            </div>
            <div className="atlas-recruitment-principle">
              <span className="atlas-recruitment-principle-icon"><Users className="size-4" /></span>
              <div>
                <strong>Structured evaluation</strong>
                <p>Interview feedback and decisions follow a consistent, reviewable process.</p>
              </div>
            </div>
            <div className="atlas-recruitment-principle">
              <span className="atlas-recruitment-principle-icon"><FileCheck2 className="size-4" /></span>
              <div>
                <strong>Secure offer handoff</strong>
                <p>Approved offers connect cleanly to onboarding and the employee record.</p>
              </div>
            </div>
            <div className="atlas-recruitment-note">
              <span className="atlas-status-indicator" />
              <span>
                {canManageRecruitment
                  ? "Your role is ready for recruitment management when the ATS data layer is enabled."
                  : "Your role can review recruitment workspace information when the ATS data layer is enabled."}
              </span>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
