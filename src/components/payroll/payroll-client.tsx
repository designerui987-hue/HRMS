"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  Download,
  Eye,
  IndianRupee,
  Lock,
  Play,
  Plus,
  Send,
  X,
} from "lucide-react";
import { formatIndianDate, formatInr } from "@/lib/format";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";

export interface SerializedPayrollRun {
  id: string;
  status: string;
  totalGrossInr: number;
  totalDedInr: number;
  totalNetInr: number;
  employeeCount: number;
  createdById: string;
  period: { id: string; label: string };
  legalEntity: { id: string; name: string; code: string; ptState: string };
}

export interface SerializedSalaryStructure {
  id: string;
  name: string;
  code: string;
  basicPct: number;
  hraPct: number;
  pfApplicable: boolean;
  esiApplicable: boolean;
  ptApplicable: boolean;
  effectiveFrom: string;
  version: number;
  isDemoDefaults: boolean;
}

export interface SerializedPayslip {
  id: string;
  basicInr: number;
  hraInr: number;
  specialInr: number;
  grossInr: number;
  pfEmployee: number;
  ptInr: number;
  tdsInr: number;
  netPayInr: number;
  isDemoCalc: boolean;
  periodLabel: string;
  legalEntityName: string;
}

interface RunDetailPayslip {
  id: string;
  grossInr: number;
  pfEmployee: number;
  ptInr: number;
  tdsInr: number;
  netPayInr: number;
  employee: {
    employeeCode: string;
    firstName: string;
    lastName: string;
    designation: string;
  };
}

interface PayrollClientProps {
  currentUserId: string;
  runs: SerializedPayrollRun[];
  periods: Array<{ id: string; label: string; status: string }>;
  structures: SerializedSalaryStructure[];
  legalEntities: Array<{ id: string; name: string; code: string; ptState: string }>;
  myPayslips: SerializedPayslip[];
  canRun: boolean;
  canApprove: boolean;
  canDisburse: boolean;
  isPayrollStaff: boolean;
}

export function PayrollClient({
  currentUserId,
  runs,
  periods,
  structures,
  legalEntities,
  myPayslips,
  canRun,
  canApprove,
  canDisburse,
  isPayrollStaff,
}: PayrollClientProps) {
  const router = useRouter();
  const [runOpen, setRunOpen] = React.useState(false);
  const [structOpen, setStructOpen] = React.useState(false);
  const [detailRun, setDetailRun] = React.useState<{
    label: string;
    payslips: RunDetailPayslip[];
  } | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const [runForm, setRunForm] = React.useState({
    legalEntityId: legalEntities[0]?.id ?? "",
    periodId: periods[0]?.id ?? "",
    structureId: structures[0]?.id ?? "",
  });

  const [structForm, setStructForm] = React.useState({
    name: "",
    code: "IT-STD-IN",
    basicPct: "50",
    hraPct: "40",
    pfApplicable: true,
    esiApplicable: false,
    ptApplicable: true,
    effectiveFrom: "2026-12-01",
  });

  async function handleCreateRun(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/payroll/runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(runForm),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to execute payroll run");
        setSubmitting(false);
        return;
      }
      toast.add({
        title: "Payroll run calculated",
        description: "Submitted for maker-checker review.",
      });
      setRunOpen(false);
      setSubmitting(false);
      router.refresh();
    } catch {
      setErrorMsg("Network error while creating payroll run");
      setSubmitting(false);
    }
  }

  async function handleApprove(runId: string, decision: "APPROVED" | "REJECTED") {
    const res = await fetch(`/api/v1/payroll/runs/${runId}/approve`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      toast.add({
        title: "Review action failed",
        description: data.error ?? "Unable to review payroll run",
      });
      return;
    }
    toast.add({
      title: decision === "APPROVED" ? "Payroll run approved" : "Returned to draft",
    });
    router.refresh();
  }

  async function handleTransition(runId: string, action: "LOCK" | "DISBURSE") {
    const res = await fetch(`/api/v1/payroll/runs/${runId}/transition`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      toast.add({
        title: "Action failed",
        description: data.error ?? "Unable to transition payroll run",
      });
      return;
    }
    toast.add({
      title: action === "LOCK" ? "Payroll run locked" : "Payroll marked as paid",
    });
    router.refresh();
  }

  async function openRunDetail(runId: string, label: string) {
    const res = await fetch(`/api/v1/payroll/runs/${runId}`);
    if (!res.ok) return;
    const data = (await res.json()) as {
      run: { payslips: RunDetailPayslip[] };
    };
    setDetailRun({ label, payslips: data.run.payslips });
  }

  async function handleCreateStructure(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/payroll/structures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...structForm,
          basicPct: Number(structForm.basicPct) || 50,
          hraPct: Number(structForm.hraPct) || 40,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to create salary structure");
        setSubmitting(false);
        return;
      }
      toast.add({
        title: "Salary structure version created",
        description: `${structForm.name} (${structForm.code.toUpperCase()}) saved.`,
      });
      setStructOpen(false);
      setSubmitting(false);
      router.refresh();
    } catch {
      setErrorMsg("Network error while saving salary structure");
      setSubmitting(false);
    }
  }

  return (
    <div className="atlas-module-page flex flex-col gap-5">
      <div className="atlas-module-header flex flex-col gap-4 border-b border-border/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="atlas-eyebrow">FINANCE & PAY / 04</p>
          <h1 className="atlas-module-title text-[1.65rem] font-semibold leading-tight tracking-[-0.055em] sm:text-[2.1rem]">
            Payroll & Finance
          </h1>
          <p className="mt-1 max-w-2xl text-[13px] leading-5 text-muted-foreground sm:text-sm">
            India-first configurable payroll runs, maker-checker controls, and
            payslips
          </p>
        </div>

        {canRun && (
          <Dialog open={runOpen} onOpenChange={setRunOpen}>
            <DialogTrigger render={<Button size="sm" />}>
              <Play data-icon="inline-start" />
              Run Payroll
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Execute Payroll Run</DialogTitle>
                <DialogDescription>
                  Calculates earnings & deductions for active employees in the
                  selected legal entity and routes for checker approval.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateRun} className="flex flex-col gap-4">
                {errorMsg && (
                  <Alert variant="destructive">
                    <AlertDescription>{errorMsg}</AlertDescription>
                  </Alert>
                )}
                <FieldGroup>
                  <Field>
                    <FieldLabel htmlFor="pr-le">Legal Entity</FieldLabel>
                    <Select
                      value={runForm.legalEntityId}
                      onValueChange={(v) =>
                        setRunForm((f) => ({ ...f, legalEntityId: v ?? "" }))
                      }
                    >
                      <SelectTrigger id="pr-le">
                        <SelectValue placeholder="Legal Entity" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {legalEntities.map((le) => (
                            <SelectItem key={le.id} value={le.id}>
                              {le.name} ({le.ptState})
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="pr-period">Payroll Period</FieldLabel>
                    <Select
                      value={runForm.periodId}
                      onValueChange={(v) =>
                        setRunForm((f) => ({ ...f, periodId: v ?? "" }))
                      }
                    >
                      <SelectTrigger id="pr-period">
                        <SelectValue placeholder="Period" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {periods.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.label} ({p.status})
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="pr-struct">Salary Structure</FieldLabel>
                    <Select
                      value={runForm.structureId}
                      onValueChange={(v) =>
                        setRunForm((f) => ({ ...f, structureId: v ?? "" }))
                      }
                    >
                      <SelectTrigger id="pr-struct">
                        <SelectValue placeholder="Structure" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {structures.map((s) => (
                            <SelectItem key={s.id} value={s.id}>
                              {s.name} (v{s.version})
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                </FieldGroup>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setRunOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting && <Spinner data-icon="inline-start" />}
                    Calculate & Submit
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Alert>
        <AlertTriangle className="size-4" />
        <AlertTitle>Demo Statutory Rules Notice</AlertTitle>
        <AlertDescription>
          Salary structures and statutory deductions (PF, ESI, PT, TDS) use
          configurable effective-dated demo defaults. Validate all statutory
          thresholds with a qualified India payroll/compliance specialist before
          production disbursement.
        </AlertDescription>
      </Alert>

      <Tabs
        defaultValue={isPayrollStaff ? "runs" : "payslips"}
        className="flex flex-col gap-4"
      >
        <TabsList>
          {isPayrollStaff && (
            <TabsTrigger value="runs">Payroll Runs ({runs.length})</TabsTrigger>
          )}
          <TabsTrigger value="payslips">
            My Payslips ({myPayslips.length})
          </TabsTrigger>
          {isPayrollStaff && (
            <TabsTrigger value="structures">
              Salary Structures ({structures.length})
            </TabsTrigger>
          )}
        </TabsList>

        {isPayrollStaff && (
          <TabsContent value="runs" className="flex flex-col gap-4">
            <div className="grid gap-2 sm:grid-cols-4">
              {[
                { step: "1", title: "Calculate", desc: "Generate payslips from structure" },
                { step: "2", title: "Checker Review", desc: "Independent approver sign-off" },
                { step: "3", title: "Lock Cycle", desc: "Freeze figures before payout" },
                { step: "4", title: "Bank Export", desc: "Download CSV & mark paid" },
              ].map((s) => (
                <div
                  key={s.step}
                  className="flex items-start gap-2.5 rounded-xl border bg-card px-3.5 py-2.5"
                >
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                    {s.step}
                  </span>
                  <div className="flex flex-col">
                    <span className="text-xs font-medium">{s.title}</span>
                    <span className="text-[11px] text-muted-foreground">{s.desc}</span>
                  </div>
                </div>
              ))}
            </div>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Payroll Cycles & Maker-Checker Workflow
                </CardTitle>
                <CardDescription>
                  Calculate → Checker Approval → Lock → Bank Disbursement Export
                </CardDescription>
              </CardHeader>
              <CardContent>
                {runs.length === 0 ? (
                  <Empty>
                    <EmptyHeader>
                      <IndianRupee className="size-6 text-muted-foreground" />
                      <EmptyTitle>No payroll runs yet</EmptyTitle>
                      <EmptyDescription>
                        Click Run Payroll to calculate a new cycle.
                      </EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                ) : (
                  <>
                  <div className="grid gap-2.5 md:hidden">
{runs.map((run) => { const isCreator = run.createdById === currentUserId; return (
<div key={run.id} className="rounded-xl border border-border/80 bg-background p-3.5">
<div className="flex items-start justify-between gap-2"><div><p className="text-sm font-semibold">{run.period.label}</p><p className="mt-0.5 text-xs text-muted-foreground">{run.legalEntity.name} · {run.legalEntity.code}</p></div><StatusBadge status={run.status} /></div>
<div className="mt-3 grid grid-cols-3 gap-2 border-y border-border/70 py-3">
<div><p className="text-[10px] text-muted-foreground">Employees</p><p className="mt-0.5 text-sm font-semibold tabular-nums">{run.employeeCount}</p></div>
<div><p className="text-[10px] text-muted-foreground">Gross</p><p className="mt-0.5 text-xs font-medium tabular-nums">{formatInr(run.totalGrossInr)}</p></div>
<div><p className="text-[10px] text-muted-foreground">Net pay</p><p className="mt-0.5 text-xs font-semibold tabular-nums">{formatInr(run.totalNetInr)}</p></div>
</div>
<div className="mt-3 flex flex-wrap items-center gap-2">
<Button size="sm" variant="outline" onClick={() => openRunDetail(run.id, `${run.period.label} · ${run.legalEntity.code}`)}><Eye data-icon="inline-start" /> Payslips</Button>
{canApprove && run.status === "PENDING_APPROVAL" && !isCreator && <><Button size="sm" variant="outline" onClick={() => handleApprove(run.id, "APPROVED")}><Check data-icon="inline-start" /> Approve</Button><Button size="sm" variant="ghost" onClick={() => handleApprove(run.id, "REJECTED")}><X data-icon="inline-start" /> Reject</Button></>}
{canApprove && run.status === "APPROVED" && <Button size="sm" variant="outline" onClick={() => handleTransition(run.id, "LOCK")}><Lock data-icon="inline-start" /> Lock</Button>}
{canDisburse && run.status === "LOCKED" && <Button size="sm" onClick={() => handleTransition(run.id, "DISBURSE")}><Send data-icon="inline-start" /> Disburse</Button>}
{canDisburse && (run.status === "LOCKED" || run.status === "PAID") && <Button size="sm" variant="outline" render={<a href={`/api/v1/payroll/runs/${run.id}/export`} />}><Download data-icon="inline-start" /> Bank export</Button>}
</div></div>); })}
</div>
<div className="hidden md:block">
<Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Period</TableHead>
                        <TableHead>Legal Entity</TableHead>
                        <TableHead className="text-right">Headcount</TableHead>
                        <TableHead className="text-right">Gross (INR)</TableHead>
                        <TableHead className="text-right">Net Pay (INR)</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {runs.map((run) => {
                        const isCreator = run.createdById === currentUserId;
                        return (
                          <TableRow key={run.id}>
                            <TableCell className="font-medium">
                              {run.period.label}
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col">
                                <span className="text-sm">{run.legalEntity.name}</span>
                                <span className="text-xs text-muted-foreground">
                                  {run.legalEntity.code} · PT: {run.legalEntity.ptState}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {run.employeeCount}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {formatInr(run.totalGrossInr)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums font-medium">
                              {formatInr(run.totalNetInr)}
                            </TableCell>
                            <TableCell>
                              <StatusBadge status={run.status} />
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  aria-label="Inspect payslips"
                                  onClick={() =>
                                    openRunDetail(
                                      run.id,
                                      `${run.period.label} · ${run.legalEntity.code}`
                                    )
                                  }
                                >
                                  <Eye />
                                </Button>

                                {canApprove &&
                                  run.status === "PENDING_APPROVAL" &&
                                  !isCreator && (
                                    <>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        aria-label="Approve payroll run"
                                        onClick={() =>
                                          handleApprove(run.id, "APPROVED")
                                        }
                                      >
                                        <Check />
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        aria-label="Reject payroll run"
                                        onClick={() =>
                                          handleApprove(run.id, "REJECTED")
                                        }
                                      >
                                        <X />
                                      </Button>
                                    </>
                                  )}

                                {canApprove && run.status === "APPROVED" && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleTransition(run.id, "LOCK")}
                                  >
                                    <Lock data-icon="inline-start" />
                                    Lock
                                  </Button>
                                )}

                                {canDisburse && run.status === "LOCKED" && (
                                  <Button
                                    size="sm"
                                    onClick={() =>
                                      handleTransition(run.id, "DISBURSE")
                                    }
                                  >
                                    <Send data-icon="inline-start" />
                                    Disburse
                                  </Button>
                                )}

                                {canDisburse &&
                                  (run.status === "LOCKED" ||
                                    run.status === "PAID") && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      aria-label="Download bank export CSV"
                                      render={
                                        <a
                                          href={`/api/v1/payroll/runs/${run.id}/export`}
                                        />
                                      }
                                    >
                                      <Download />
                                    </Button>
                                  )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                  </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        <TabsContent value="payslips">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">My Payslips</CardTitle>
              <CardDescription>
                Itemized monthly earnings and statutory deductions
              </CardDescription>
            </CardHeader>
            <CardContent>
              {myPayslips.length === 0 ? (
                <Empty>
                  <EmptyHeader>
                    <IndianRupee className="size-6 text-muted-foreground" />
                    <EmptyTitle>No payslips generated yet</EmptyTitle>
                    <EmptyDescription>
                      Once a payroll run is processed for your legal entity, your
                      payslips will appear here.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <>
                <div className="grid gap-2.5 md:hidden">
{myPayslips.map((p) => (<div key={p.id} className="rounded-xl border border-border/80 bg-background p-3.5">
<div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold">{p.periodLabel}</p><Badge variant="outline">{p.isDemoCalc ? "Demo Calc" : "Verified"}</Badge></div>
<div className="mt-3 grid grid-cols-2 gap-3">
<div><p className="text-[11px] text-muted-foreground">Gross earnings</p><p className="mt-0.5 text-sm font-medium tabular-nums">{formatInr(p.grossInr)}</p></div>
<div><p className="text-[11px] text-muted-foreground">Net pay</p><p className="mt-0.5 text-sm font-semibold tabular-nums">{formatInr(p.netPayInr)}</p></div>
<div><p className="text-[11px] text-muted-foreground">Basic + HRA</p><p className="mt-0.5 text-xs tabular-nums">{formatInr(p.basicInr + p.hraInr)}</p></div>
<div><p className="text-[11px] text-muted-foreground">PF / PT / TDS</p><p className="mt-0.5 text-xs tabular-nums">{formatInr(p.pfEmployee + p.ptInr + p.tdsInr)}</p></div>
</div></div>))}
</div>
<div className="hidden md:block">
<Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Period</TableHead>
                      <TableHead className="text-right">Basic</TableHead>
                      <TableHead className="text-right">HRA</TableHead>
                      <TableHead className="text-right">Special</TableHead>
                      <TableHead className="text-right">PF / PT / TDS</TableHead>
                      <TableHead className="text-right">Net Pay</TableHead>
                      <TableHead>Mode</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {myPayslips.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-medium">
                          {p.periodLabel}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatInr(p.basicInr)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatInr(p.hraInr)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatInr(p.specialInr)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums text-xs text-muted-foreground">
                          {formatInr(p.pfEmployee + p.ptInr + p.tdsInr)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums font-semibold">
                          {formatInr(p.netPayInr)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {p.isDemoCalc ? "Demo Calc" : "Verified"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                  </Table>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {isPayrollStaff && (
          <TabsContent value="structures">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">
                      Versioned Salary Structures
                    </CardTitle>
                    <CardDescription>
                      Effective-dated earnings split and statutory applicability
                    </CardDescription>
                  </div>
                  {canRun && (
                    <Dialog open={structOpen} onOpenChange={setStructOpen}>
                      <DialogTrigger render={<Button size="sm" variant="outline" />}>
                        <Plus data-icon="inline-start" />
                        New Structure Version
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                          <DialogTitle>Create Salary Structure</DialogTitle>
                          <DialogDescription>
                            Creates a new effective-dated version for payroll runs.
                          </DialogDescription>
                        </DialogHeader>
                        <form
                          onSubmit={handleCreateStructure}
                          className="flex flex-col gap-4"
                        >
                          <FieldGroup className="grid gap-3 sm:grid-cols-2">
                            <Field className="sm:col-span-2">
                              <FieldLabel htmlFor="st-name">Structure Name</FieldLabel>
                              <Input
                                id="st-name"
                                required
                                placeholder="India IT Standard FY26-27"
                                value={structForm.name}
                                onChange={(e) =>
                                  setStructForm((f) => ({
                                    ...f,
                                    name: e.target.value,
                                  }))
                                }
                              />
                            </Field>
                            <Field>
                              <FieldLabel htmlFor="st-code">Code</FieldLabel>
                              <Input
                                id="st-code"
                                required
                                value={structForm.code}
                                onChange={(e) =>
                                  setStructForm((f) => ({
                                    ...f,
                                    code: e.target.value,
                                  }))
                                }
                              />
                            </Field>
                            <Field>
                              <FieldLabel htmlFor="st-eff">Effective From</FieldLabel>
                              <Input
                                id="st-eff"
                                type="date"
                                required
                                value={structForm.effectiveFrom}
                                onChange={(e) =>
                                  setStructForm((f) => ({
                                    ...f,
                                    effectiveFrom: e.target.value,
                                  }))
                                }
                              />
                            </Field>
                            <Field>
                              <FieldLabel htmlFor="st-basic">Basic % of CTC</FieldLabel>
                              <Input
                                id="st-basic"
                                type="number"
                                min={10}
                                max={90}
                                value={structForm.basicPct}
                                onChange={(e) =>
                                  setStructForm((f) => ({
                                    ...f,
                                    basicPct: e.target.value,
                                  }))
                                }
                              />
                            </Field>
                            <Field>
                              <FieldLabel htmlFor="st-hra">HRA % of Basic</FieldLabel>
                              <Input
                                id="st-hra"
                                type="number"
                                min={0}
                                max={100}
                                value={structForm.hraPct}
                                onChange={(e) =>
                                  setStructForm((f) => ({
                                    ...f,
                                    hraPct: e.target.value,
                                  }))
                                }
                              />
                            </Field>
                            <div className="sm:col-span-2 flex flex-wrap gap-4 pt-1">
                              <label className="flex items-center gap-2 text-sm">
                                <Switch
                                  checked={structForm.pfApplicable}
                                  onCheckedChange={(v) =>
                                    setStructForm((f) => ({
                                      ...f,
                                      pfApplicable: v,
                                    }))
                                  }
                                />
                                PF Applicable
                              </label>
                              <label className="flex items-center gap-2 text-sm">
                                <Switch
                                  checked={structForm.ptApplicable}
                                  onCheckedChange={(v) =>
                                    setStructForm((f) => ({
                                      ...f,
                                      ptApplicable: v,
                                    }))
                                  }
                                />
                                PT Applicable
                              </label>
                            </div>
                          </FieldGroup>
                          <DialogFooter>
                            <Button type="submit" disabled={submitting}>
                              {submitting && <Spinner data-icon="inline-start" />}
                              Save Version
                            </Button>
                          </DialogFooter>
                        </form>
                      </DialogContent>
                    </Dialog>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Structure</TableHead>
                      <TableHead>Code / Ver</TableHead>
                      <TableHead className="text-right">Basic %</TableHead>
                      <TableHead className="text-right">HRA %</TableHead>
                      <TableHead>Statutory</TableHead>
                      <TableHead>Effective From</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {structures.map((s) => (
                      <TableRow key={s.id}>
                        <TableCell className="font-medium">{s.name}</TableCell>
                        <TableCell className="font-mono text-xs">
                          {s.code} · v{s.version}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {s.basicPct}%
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {s.hraPct}%
                        </TableCell>
                        <TableCell className="text-xs">
                          {[
                            s.pfApplicable ? "PF" : null,
                            s.esiApplicable ? "ESI" : null,
                            s.ptApplicable ? "PT" : null,
                          ]
                            .filter(Boolean)
                            .join(", ") || "None"}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {formatIndianDate(s.effectiveFrom)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      <Dialog open={Boolean(detailRun)} onOpenChange={() => setDetailRun(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Payroll Run Payslips — {detailRun?.label}</DialogTitle>
            <DialogDescription>
              Employee-level gross, deductions, and net disbursement preview
            </DialogDescription>
          </DialogHeader>
          {detailRun && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead className="text-right">Gross</TableHead>
                  <TableHead className="text-right">PF</TableHead>
                  <TableHead className="text-right">PT + TDS</TableHead>
                  <TableHead className="text-right">Net Pay</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {detailRun.payslips.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {p.employee.firstName} {p.employee.lastName}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {p.employee.employeeCode} · {p.employee.designation}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatInr(p.grossInr)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatInr(p.pfEmployee)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatInr(p.ptInr + p.tdsInr)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums font-semibold">
                      {formatInr(p.netPayInr)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
