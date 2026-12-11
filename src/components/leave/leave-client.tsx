"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, CalendarPlus, Check, Plus, X } from "lucide-react";
import { formatIndianDate } from "@/lib/format";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";

export interface SerializedLeaveType {
  id: string;
  code: string;
  name: string;
  annualQuota: number;
  carryForwardMax: number;
  encashable: boolean;
}

export interface SerializedLeaveBalance {
  id: string;
  allocated: number;
  used: number;
  pending: number;
  leaveType: SerializedLeaveType;
}

export interface SerializedLeaveRequest {
  id: string;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: string;
  leaveType: { code: string; name: string };
  employee?: {
    id: string;
    firstName: string;
    lastName: string;
    employeeCode: string;
    department: { name: string } | null;
  };
}

export interface SerializedHoliday {
  id: string;
  name: string;
  date: string;
  isOptional: boolean;
}

interface LeaveClientProps {
  leaveTypes: SerializedLeaveType[];
  myBalances: SerializedLeaveBalance[];
  myRequests: SerializedLeaveRequest[];
  teamRequests: SerializedLeaveRequest[];
  holidays: SerializedHoliday[];
  hasEmployeeProfile: boolean;
  canApply: boolean;
  canApprove: boolean;
  canManagePolicy: boolean;
}

export function LeaveClient({
  leaveTypes,
  myBalances,
  myRequests,
  teamRequests,
  holidays,
  hasEmployeeProfile,
  canApply,
  canApprove,
  canManagePolicy,
}: LeaveClientProps) {
  const router = useRouter();
  const [applyOpen, setApplyOpen] = React.useState(false);
  const [holidayOpen, setHolidayOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const [applyForm, setApplyForm] = React.useState({
    leaveTypeId: leaveTypes[0]?.id ?? "",
    startDate: "2026-12-28",
    endDate: "2026-12-29",
    days: "2",
    reason: "",
  });

  const [holidayForm, setHolidayForm] = React.useState({
    name: "",
    date: "2027-01-26",
    isOptional: false,
  });

  const pendingTeamCount = teamRequests.filter(
    (r) => r.status === "PENDING"
  ).length;

  async function handleApplySubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/leave/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...applyForm,
          days: Number(applyForm.days) || 1,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to submit leave request");
        setSubmitting(false);
        return;
      }
      toast.add({
        title: "Leave request submitted",
        description: `Requested ${applyForm.days} day(s) starting ${applyForm.startDate}.`,
      });
      setApplyOpen(false);
      setSubmitting(false);
      router.refresh();
    } catch {
      setErrorMsg("Network error while submitting leave request");
      setSubmitting(false);
    }
  }

  async function handleDecide(
    requestId: string,
    decision: "APPROVED" | "REJECTED"
  ) {
    const res = await fetch(`/api/v1/leave/requests/${requestId}/decide`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      toast.add({
        title: "Action failed",
        description: data.error ?? "Unable to update leave request",
      });
      return;
    }
    toast.add({
      title: decision === "APPROVED" ? "Leave approved" : "Leave rejected",
    });
    router.refresh();
  }

  async function handleCancel(requestId: string) {
    const res = await fetch(`/api/v1/leave/requests/${requestId}/cancel`, {
      method: "POST",
    });
    if (res.ok) {
      toast.add({ title: "Leave request cancelled" });
      router.refresh();
    }
  }

  async function handleCreateHoliday(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/leave/holidays", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(holidayForm),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to create holiday");
        setSubmitting(false);
        return;
      }
      toast.add({
        title: "Holiday added",
        description: `${holidayForm.name} added to calendar.`,
      });
      setHolidayOpen(false);
      setSubmitting(false);
      router.refresh();
    } catch {
      setErrorMsg("Network error while creating holiday");
      setSubmitting(false);
    }
  }

  return (
    <div className="atlas-module-page flex flex-col gap-5">
      <div className="atlas-module-header flex flex-col gap-4 border-b border-border/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="atlas-eyebrow">PEOPLE OPERATIONS / 03</p>
          <h1 className="atlas-module-title text-[1.65rem] font-semibold leading-tight tracking-[-0.055em] sm:text-[2.1rem]">
            Leave Management
          </h1>
          <p className="mt-1 max-w-2xl text-[13px] leading-5 text-muted-foreground sm:text-sm">
            Balances, leave applications, manager approvals, and holiday calendars
          </p>
        </div>

        {canApply && hasEmployeeProfile && (
          <Dialog open={applyOpen} onOpenChange={setApplyOpen}>
            <DialogTrigger render={<Button size="sm" />}>
              <CalendarPlus data-icon="inline-start" />
              Apply Leave
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Apply for Leave</DialogTitle>
                <DialogDescription>
                  Balance is reserved immediately upon submission.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleApplySubmit} className="flex flex-col gap-4">
                {errorMsg && (
                  <Alert variant="destructive">
                    <AlertDescription>{errorMsg}</AlertDescription>
                  </Alert>
                )}
                <FieldGroup className="grid gap-3 sm:grid-cols-2">
                  <Field className="sm:col-span-2">
                    <FieldLabel htmlFor="lv-type">Leave Type</FieldLabel>
                    <Select
                      value={applyForm.leaveTypeId}
                      onValueChange={(v) =>
                        setApplyForm((f) => ({ ...f, leaveTypeId: v ?? "" }))
                      }
                    >
                      <SelectTrigger id="lv-type">
                        <SelectValue placeholder="Select leave type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {leaveTypes.map((lt) => (
                            <SelectItem key={lt.id} value={lt.id}>
                              {lt.name} ({lt.code})
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="lv-start">Start Date</FieldLabel>
                    <Input
                      id="lv-start"
                      type="date"
                      required
                      value={applyForm.startDate}
                      onChange={(e) =>
                        setApplyForm((f) => ({ ...f, startDate: e.target.value }))
                      }
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="lv-end">End Date</FieldLabel>
                    <Input
                      id="lv-end"
                      type="date"
                      required
                      value={applyForm.endDate}
                      onChange={(e) =>
                        setApplyForm((f) => ({ ...f, endDate: e.target.value }))
                      }
                    />
                  </Field>
                  <Field className="sm:col-span-2">
                    <FieldLabel htmlFor="lv-days">Total Days</FieldLabel>
                    <Input
                      id="lv-days"
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="60"
                      required
                      value={applyForm.days}
                      onChange={(e) =>
                        setApplyForm((f) => ({ ...f, days: e.target.value }))
                      }
                    />
                  </Field>
                  <Field className="sm:col-span-2">
                    <FieldLabel htmlFor="lv-reason">Reason</FieldLabel>
                    <Textarea
                      id="lv-reason"
                      rows={3}
                      required
                      placeholder="Personal / family travel..."
                      value={applyForm.reason}
                      onChange={(e) =>
                        setApplyForm((f) => ({ ...f, reason: e.target.value }))
                      }
                    />
                  </Field>
                </FieldGroup>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setApplyOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting && <Spinner data-icon="inline-start" />}
                    Submit Request
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {myBalances.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          {myBalances.map((b) => {
            const available = Math.max(0, b.allocated - b.used - b.pending);
            const pct = b.allocated > 0 ? Math.round((available / b.allocated) * 100) : 0;
            return (
              <Card key={b.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardDescription>{b.leaveType.name}</CardDescription>
                    <Badge variant="outline">{b.leaveType.code}</Badge>
                  </div>
                  <CardTitle className="text-2xl font-semibold tabular-nums">
                    {available} days
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                  <Progress value={pct} />
                  <p className="text-xs text-muted-foreground">
                    Allocated {b.allocated} · Used {b.used} · Pending {b.pending}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Tabs
        defaultValue={canApprove && pendingTeamCount > 0 ? "approvals" : "my-requests"}
        className="flex flex-col gap-4"
      >
        <TabsList>
          <TabsTrigger value="my-requests">
            My Requests ({myRequests.length})
          </TabsTrigger>
          {canApprove && (
            <TabsTrigger value="approvals">
              Team Approvals ({pendingTeamCount} pending)
            </TabsTrigger>
          )}
          <TabsTrigger value="holidays">
            Policies & Holidays ({holidays.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="my-requests">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">My Leave History</CardTitle>
              <CardDescription>
                Submitted leave requests and current approval status
              </CardDescription>
            </CardHeader>
            <CardContent>
              {myRequests.length === 0 ? (
                <Empty>
                  <EmptyHeader>
                    <CalendarDays className="size-6 text-muted-foreground" />
                    <EmptyTitle>No leave requests yet</EmptyTitle>
                    <EmptyDescription>
                      Click Apply Leave to submit a new leave request.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <>
                  <div className="grid gap-2.5 md:hidden">
                    {myRequests.map((req) => (
                      <div key={req.id} className="rounded-xl border border-border/80 bg-background p-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <div><p className="text-sm font-semibold">{req.leaveType.name}</p><p className="mt-0.5 text-xs text-muted-foreground">{formatIndianDate(req.startDate)} – {formatIndianDate(req.endDate)}</p></div>
                          <StatusBadge status={req.status} />
                        </div>
                        <div className="mt-3 flex items-end justify-between gap-3">
                          <div><p className="text-xs text-muted-foreground">{req.days} day(s)</p><p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{req.reason}</p></div>
                          {req.status === "PENDING" && <Button size="sm" variant="outline" onClick={() => handleCancel(req.id)}>Cancel</Button>}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="hidden md:block">
                    <Table>
                      <TableHeader>
                        <TableRow><TableHead>Type</TableHead><TableHead>Dates</TableHead><TableHead>Days</TableHead><TableHead>Reason</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Action</TableHead></TableRow>
                      </TableHeader>
                      <TableBody>
                        {myRequests.map((req) => (
                          <TableRow key={req.id}>
                            <TableCell className="font-medium">{req.leaveType.name}</TableCell>
                            <TableCell className="text-xs">{formatIndianDate(req.startDate)} – {formatIndianDate(req.endDate)}</TableCell>
                            <TableCell className="tabular-nums">{req.days}</TableCell>
                            <TableCell className="max-w-52 truncate text-xs text-muted-foreground">{req.reason}</TableCell>
                            <TableCell><StatusBadge status={req.status} /></TableCell>
                            <TableCell className="text-right">{req.status === "PENDING" ? <Button size="sm" variant="ghost" onClick={() => handleCancel(req.id)}>Cancel</Button> : <span className="text-xs text-muted-foreground">—</span>}</TableCell>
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

        {canApprove && (
          <TabsContent value="approvals">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Team & Organization Leave Queue
                </CardTitle>
                <CardDescription>
                  Approve or reject pending leave requests
                </CardDescription>
              </CardHeader>
              <CardContent>
                {teamRequests.length === 0 ? (
                  <Empty>
                    <EmptyHeader>
                      <EmptyTitle>No team leave requests</EmptyTitle>
                      <EmptyDescription>
                        Pending requests from employees will appear here.
                      </EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                ) : (
                  <>
                    <div className="flex flex-col gap-2.5 md:hidden">
                      {teamRequests.map((req) => (
                        <div
                          key={req.id}
                          className="flex flex-col gap-2 rounded-xl border bg-card p-3.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-col">
                              <span className="font-medium text-sm">
                                {req.employee
                                  ? `${req.employee.firstName} ${req.employee.lastName}`
                                  : "Employee"}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {req.leaveType.name} · {req.days} day(s)
                              </span>
                            </div>
                            <StatusBadge status={req.status} />
                          </div>
                          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                            <span>
                              {formatIndianDate(req.startDate)} –{" "}
                              {formatIndianDate(req.endDate)}
                            </span>
                            {req.status === "PENDING" && (
                              <div className="flex gap-1">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  aria-label="Approve leave"
                                  onClick={() => handleDecide(req.id, "APPROVED")}
                                >
                                  <Check />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  aria-label="Reject leave"
                                  onClick={() => handleDecide(req.id, "REJECTED")}
                                >
                                  <X />
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="hidden md:block">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Employee</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Dates</TableHead>
                            <TableHead>Days</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Decision</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {teamRequests.map((req) => (
                            <TableRow key={req.id}>
                              <TableCell>
                                <div className="flex flex-col">
                                  <span className="font-medium">
                                    {req.employee
                                      ? `${req.employee.firstName} ${req.employee.lastName}`
                                      : "Employee"}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    {req.employee?.employeeCode} ·{" "}
                                    {req.employee?.department?.name ?? "—"}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell>{req.leaveType.name}</TableCell>
                              <TableCell className="text-xs">
                                {formatIndianDate(req.startDate)} –{" "}
                                {formatIndianDate(req.endDate)}
                              </TableCell>
                              <TableCell className="tabular-nums">{req.days}</TableCell>
                              <TableCell>
                                <StatusBadge status={req.status} />
                              </TableCell>
                              <TableCell className="text-right">
                                {req.status === "PENDING" ? (
                                  <div className="flex justify-end gap-1">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      aria-label="Approve leave"
                                      onClick={() => handleDecide(req.id, "APPROVED")}
                                    >
                                      <Check />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      aria-label="Reject leave"
                                      onClick={() => handleDecide(req.id, "REJECTED")}
                                    >
                                      <X />
                                    </Button>
                                  </div>
                                ) : (
                                  <span className="text-xs text-muted-foreground">—</span>
                                )}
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
        )}

        <TabsContent value="holidays" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Configured Leave Types</CardTitle>
              <CardDescription>
                Annual quotas, carry-forward caps, and encashment rules
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Leave Type</TableHead>
                    <TableHead className="text-right">Annual Quota</TableHead>
                    <TableHead className="text-right">Carry Forward</TableHead>
                    <TableHead>Encashable</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leaveTypes.map((lt) => (
                    <TableRow key={lt.id}>
                      <TableCell className="font-medium">
                        {lt.name} ({lt.code})
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {lt.annualQuota}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {lt.carryForwardMax}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {lt.encashable ? "Yes" : "No"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Holiday Calendar</CardTitle>
                  <CardDescription>
                    Regional and organization-wide holidays
                  </CardDescription>
                </div>
                {canManagePolicy && (
                  <Dialog open={holidayOpen} onOpenChange={setHolidayOpen}>
                    <DialogTrigger render={<Button size="sm" variant="outline" />}>
                      <Plus data-icon="inline-start" />
                      Add Holiday
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-sm">
                      <DialogHeader>
                        <DialogTitle>Add Public Holiday</DialogTitle>
                        <DialogDescription>
                          Add a regional or national holiday to the calendar.
                        </DialogDescription>
                      </DialogHeader>
                      <form
                        onSubmit={handleCreateHoliday}
                        className="flex flex-col gap-4"
                      >
                        <FieldGroup>
                          <Field>
                            <FieldLabel htmlFor="hol-name">Holiday Name</FieldLabel>
                            <Input
                              id="hol-name"
                              required
                              placeholder="Republic Day"
                              value={holidayForm.name}
                              onChange={(e) =>
                                setHolidayForm((f) => ({
                                  ...f,
                                  name: e.target.value,
                                }))
                              }
                            />
                          </Field>
                          <Field>
                            <FieldLabel htmlFor="hol-date">Date</FieldLabel>
                            <Input
                              id="hol-date"
                              type="date"
                              required
                              value={holidayForm.date}
                              onChange={(e) =>
                                setHolidayForm((f) => ({
                                  ...f,
                                  date: e.target.value,
                                }))
                              }
                            />
                          </Field>
                        </FieldGroup>
                        <DialogFooter>
                          <Button type="submit" disabled={submitting}>
                            {submitting && <Spinner data-icon="inline-start" />}
                            Save Holiday
                          </Button>
                        </DialogFooter>
                      </form>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {holidays.length === 0 ? (
                <Empty>
                  <EmptyHeader>
                    <EmptyTitle>No holidays configured</EmptyTitle>
                    <EmptyDescription>
                      HR Admins can add regional public holidays here.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Holiday</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Type</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {holidays.map((h) => (
                      <TableRow key={h.id}>
                        <TableCell className="font-medium">{h.name}</TableCell>
                        <TableCell>{formatIndianDate(h.date)}</TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {h.isOptional ? "Optional" : "Mandatory"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
