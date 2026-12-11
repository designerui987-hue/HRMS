"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Clock,
  LogIn,
  LogOut,
  Plus,
  Search,
  TimerReset,
  X,
} from "lucide-react";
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

export interface SerializedShift {
  id: string;
  name: string;
  code: string;
  startTime: string;
  endTime: string;
  graceMinutes: number;
  weeklyOffDays: string;
}

export interface SerializedAttendanceRow {
  id: string;
  date: string;
  checkInAt: string | null;
  checkOutAt: string | null;
  workMinutes: number;
  overtimeMins: number;
  status: string;
  source: string;
  notes: string | null;
  shift: { name: string; code: string } | null;
  employee?: {
    id: string;
    firstName: string;
    lastName: string;
    employeeCode: string;
    designation: string;
    department: { name: string } | null;
  };
}

interface AttendanceClientProps {
  targetDate: string;
  shifts: SerializedShift[];
  myTodayRecord: SerializedAttendanceRow | null;
  myHistory: SerializedAttendanceRow[];
  registerRows: SerializedAttendanceRow[];
  hasEmployeeProfile: boolean;
  canWrite: boolean;
  canViewRegister: boolean;
  canApprove: boolean;
}

function formatTimeIst(iso: string | null): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

function formatDuration(mins: number): string {
  if (!mins) return "—";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m}m`;
}

export function AttendanceClient({
  targetDate,
  shifts,
  myTodayRecord,
  myHistory,
  registerRows,
  hasEmployeeProfile,
  canWrite,
  canViewRegister,
  canApprove,
}: AttendanceClientProps) {
  const router = useRouter();
  const [punchLoading, setPunchLoading] = React.useState(false);
  const [regOpen, setRegOpen] = React.useState(false);
  const [shiftOpen, setShiftOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [registerSearch, setRegisterSearch] = React.useState("");

  const [regForm, setRegForm] = React.useState({
    date: targetDate,
    checkInTime: "09:30",
    checkOutTime: "18:30",
    notes: "",
  });

  const [shiftForm, setShiftForm] = React.useState({
    name: "",
    code: "",
    startTime: "10:00",
    endTime: "19:00",
    graceMinutes: "15",
    weeklyOffDays: "SAT,SUN",
  });

  const filteredRegister = React.useMemo(() => {
    const q = registerSearch.trim().toLowerCase();
    if (!q) return registerRows;
    return registerRows.filter((row) => {
      const emp = row.employee;
      if (!emp) return false;
      return (
        emp.firstName.toLowerCase().includes(q) ||
        emp.lastName.toLowerCase().includes(q) ||
        emp.employeeCode.toLowerCase().includes(q) ||
        row.status.toLowerCase().includes(q)
      );
    });
  }, [registerRows, registerSearch]);

  const pendingRegCount = registerRows.filter(
    (r) => r.status === "REGULARIZATION_PENDING"
  ).length;

  async function handlePunch(action: "check-in" | "check-out") {
    setPunchLoading(true);
    try {
      const res = await fetch(`/api/v1/attendance/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source: "WEB" }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.add({
          title: "Attendance action failed",
          description: data.error ?? "Unable to record punch",
        });
        setPunchLoading(false);
        return;
      }
      toast.add({
        title: action === "check-in" ? "Checked in" : "Checked out",
        description: `Recorded at ${formatTimeIst(new Date().toISOString())} IST.`,
      });
      setPunchLoading(false);
      router.refresh();
    } catch {
      setPunchLoading(false);
    }
  }

  async function handleRegularizeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/attendance/regularize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(regForm),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to submit regularization");
        setSubmitting(false);
        return;
      }
      toast.add({
        title: "Regularization submitted",
        description: `Submitted for ${regForm.date} for manager approval.`,
      });
      setRegOpen(false);
      setSubmitting(false);
      router.refresh();
    } catch {
      setErrorMsg("Network error while submitting regularization");
      setSubmitting(false);
    }
  }

  async function handleApproveReg(recordId: string, decision: "APPROVE" | "REJECT") {
    const res = await fetch(`/api/v1/attendance/${recordId}/approve`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision }),
    });
    if (res.ok) {
      toast.add({
        title: decision === "APPROVE" ? "Regularization approved" : "Regularization rejected",
      });
      router.refresh();
    }
  }

  async function handleCreateShift(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/attendance/shifts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...shiftForm,
          graceMinutes: Number(shiftForm.graceMinutes) || 15,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to create shift");
        setSubmitting(false);
        return;
      }
      toast.add({
        title: "Shift created",
        description: `${shiftForm.name} (${shiftForm.code.toUpperCase()}) added.`,
      });
      setShiftOpen(false);
      setSubmitting(false);
      router.refresh();
    } catch {
      setErrorMsg("Network error while creating shift");
      setSubmitting(false);
    }
  }

  return (
    <div className="atlas-module-page flex flex-col gap-5">
      <div className="atlas-module-header flex flex-col gap-4 border-b border-border/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="atlas-eyebrow">WORKFORCE / 02</p>
          <h1 className="atlas-module-title text-[1.65rem] font-semibold leading-tight tracking-[-0.055em] sm:text-[2.1rem]">
            Time & Attendance
          </h1>
          <p className="mt-1 max-w-2xl text-[13px] leading-5 text-muted-foreground sm:text-sm">
            IST attendance register, web check-in/out, regularization, and shifts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canWrite && hasEmployeeProfile && (
            <Dialog open={regOpen} onOpenChange={setRegOpen}>
              <DialogTrigger render={<Button variant="outline" size="sm" />}>
                <TimerReset data-icon="inline-start" />
                Request Regularization
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Attendance Regularization</DialogTitle>
                  <DialogDescription>
                    Submit a missing punch or timing correction for manager approval.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleRegularizeSubmit} className="flex flex-col gap-4">
                  {errorMsg && (
                    <Alert variant="destructive">
                      <AlertDescription>{errorMsg}</AlertDescription>
                    </Alert>
                  )}
                  <FieldGroup className="grid gap-3 sm:grid-cols-2">
                    <Field className="sm:col-span-2">
                      <FieldLabel htmlFor="reg-date">Date</FieldLabel>
                      <Input
                        id="reg-date"
                        type="date"
                        required
                        value={regForm.date}
                        onChange={(e) =>
                          setRegForm((f) => ({ ...f, date: e.target.value }))
                        }
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="reg-in">Check-in (IST)</FieldLabel>
                      <Input
                        id="reg-in"
                        type="time"
                        required
                        value={regForm.checkInTime}
                        onChange={(e) =>
                          setRegForm((f) => ({ ...f, checkInTime: e.target.value }))
                        }
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="reg-out">Check-out (IST)</FieldLabel>
                      <Input
                        id="reg-out"
                        type="time"
                        required
                        value={regForm.checkOutTime}
                        onChange={(e) =>
                          setRegForm((f) => ({ ...f, checkOutTime: e.target.value }))
                        }
                      />
                    </Field>
                    <Field className="sm:col-span-2">
                      <FieldLabel htmlFor="reg-notes">Reason</FieldLabel>
                      <Textarea
                        id="reg-notes"
                        required
                        rows={3}
                        placeholder="Client visit / missed biometric punch..."
                        value={regForm.notes}
                        onChange={(e) =>
                          setRegForm((f) => ({ ...f, notes: e.target.value }))
                        }
                      />
                    </Field>
                  </FieldGroup>
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setRegOpen(false)}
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
      </div>

      {hasEmployeeProfile && (
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">
                  Today&apos;s Attendance ({formatIndianDate(targetDate)})
                </CardTitle>
                <CardDescription>
                  Shift: {shifts[0]?.name ?? "General Day Shift (IST)"} (
                  {shifts[0]?.startTime ?? "09:30"} – {shifts[0]?.endTime ?? "18:30"} IST)
                </CardDescription>
              </div>
              {canWrite && (
                <div className="flex gap-2">
                  {!myTodayRecord?.checkInAt && (
                    <Button
                      size="sm"
                      disabled={punchLoading}
                      onClick={() => handlePunch("check-in")}
                    >
                      {punchLoading ? (
                        <Spinner data-icon="inline-start" />
                      ) : (
                        <LogIn data-icon="inline-start" />
                      )}
                      Check In
                    </Button>
                  )}
                  {myTodayRecord?.checkInAt && !myTodayRecord?.checkOutAt && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={punchLoading}
                      onClick={() => handlePunch("check-out")}
                    >
                      {punchLoading ? (
                        <Spinner data-icon="inline-start" />
                      ) : (
                        <LogOut data-icon="inline-start" />
                      )}
                      Check Out
                    </Button>
                  )}
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-4">
            <div>
              <span className="text-xs text-muted-foreground">Status</span>
              <div className="mt-1">
                <Badge variant="secondary">
                  {myTodayRecord?.status?.replaceAll("_", " ") ?? "NOT CHECKED IN"}
                </Badge>
              </div>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Check-In (IST)</span>
              <p className="mt-1 font-medium tabular-nums">
                {formatTimeIst(myTodayRecord?.checkInAt ?? null)}
              </p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Check-Out (IST)</span>
              <p className="mt-1 font-medium tabular-nums">
                {formatTimeIst(myTodayRecord?.checkOutAt ?? null)}
              </p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Worked / OT</span>
              <p className="mt-1 font-medium tabular-nums">
                {formatDuration(myTodayRecord?.workMinutes ?? 0)}
                {myTodayRecord && myTodayRecord.overtimeMins > 0
                  ? ` (+${formatDuration(myTodayRecord.overtimeMins)} OT)`
                  : ""}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs
        defaultValue={canViewRegister ? "register" : "history"}
        className="flex flex-col gap-4"
      >
        <TabsList>
          <TabsTrigger value="history">My History ({myHistory.length})</TabsTrigger>
          {canViewRegister && (
            <TabsTrigger value="register">
              Daily Register & Approvals ({pendingRegCount} pending)
            </TabsTrigger>
          )}
          <TabsTrigger value="shifts">Shifts ({shifts.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent Attendance Log</CardTitle>
              <CardDescription>Last 14 recorded attendance days</CardDescription>
            </CardHeader>
            <CardContent>
              {myHistory.length === 0 ? (
                <Empty>
                  <EmptyHeader>
                    <Clock className="size-6 text-muted-foreground" />
                    <EmptyTitle>No attendance logs yet</EmptyTitle>
                    <EmptyDescription>
                      Use Check In above to record today&apos;s attendance.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <>
                  <div className="grid gap-2.5 md:hidden">
                    {myHistory.map((row) => (
                      <div key={row.id} className="rounded-xl border border-border/80 bg-background p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold">{formatIndianDate(row.date)}</span>
                          <StatusBadge status={row.status} />
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-3">
                          <div><p className="text-[11px] text-muted-foreground">Check in</p><p className="mt-0.5 text-sm font-medium tabular-nums">{formatTimeIst(row.checkInAt)}</p></div>
                          <div><p className="text-[11px] text-muted-foreground">Check out</p><p className="mt-0.5 text-sm font-medium tabular-nums">{formatTimeIst(row.checkOutAt)}</p></div>
                          <div><p className="text-[11px] text-muted-foreground">Duration</p><p className="mt-0.5 text-sm font-medium tabular-nums">{formatDuration(row.workMinutes)}</p></div>
                          <div><p className="text-[11px] text-muted-foreground">Source</p><p className="mt-0.5 text-sm font-medium">{row.source}</p></div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="hidden md:block">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead><TableHead>Check-In</TableHead><TableHead>Check-Out</TableHead><TableHead>Duration</TableHead><TableHead>Source</TableHead><TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {myHistory.map((row) => (
                          <TableRow key={row.id}>
                            <TableCell className="font-medium">{formatIndianDate(row.date)}</TableCell>
                            <TableCell className="tabular-nums">{formatTimeIst(row.checkInAt)}</TableCell>
                            <TableCell className="tabular-nums">{formatTimeIst(row.checkOutAt)}</TableCell>
                            <TableCell className="tabular-nums">{formatDuration(row.workMinutes)}</TableCell>
                            <TableCell><Badge variant="outline">{row.source}</Badge></TableCell>
                            <TableCell><StatusBadge status={row.status} /></TableCell>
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

        {canViewRegister && (
          <TabsContent value="register">
            <Card>
              <CardHeader>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base">
                      Organization Attendance Register
                    </CardTitle>
                    <CardDescription>
                      Today&apos;s punches and pending regularization requests
                    </CardDescription>
                  </div>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                    <Input
                      placeholder="Filter employee or status..."
                      value={registerSearch}
                      onChange={(e) => setRegisterSearch(e.target.value)}
                      className="pl-8 sm:w-64"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {filteredRegister.length === 0 ? (
                  <Empty>
                    <EmptyHeader>
                      <EmptyTitle>No attendance records for this view</EmptyTitle>
                      <EmptyDescription>
                        Check-ins and regularization requests will appear here.
                      </EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Employee</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>In / Out (IST)</TableHead>
                        <TableHead>Duration</TableHead>
                        <TableHead>Status</TableHead>
                        {canApprove && <TableHead className="text-right">Action</TableHead>}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredRegister.map((row) => (
                        <TableRow key={row.id}>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-medium">
                                {row.employee
                                  ? `${row.employee.firstName} ${row.employee.lastName}`
                                  : "Employee"}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {row.employee?.employeeCode} ·{" "}
                                {row.employee?.department?.name ?? "—"}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>{formatIndianDate(row.date)}</TableCell>
                          <TableCell className="tabular-nums text-xs">
                            {formatTimeIst(row.checkInAt)} –{" "}
                            {formatTimeIst(row.checkOutAt)}
                          </TableCell>
                          <TableCell className="tabular-nums">
                            {formatDuration(row.workMinutes)}
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">
                              {row.status.replaceAll("_", " ")}
                            </Badge>
                          </TableCell>
                          {canApprove && (
                            <TableCell className="text-right">
                              {row.status === "REGULARIZATION_PENDING" ? (
                                <div className="flex justify-end gap-1">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    aria-label="Approve regularization"
                                    onClick={() =>
                                      handleApproveReg(row.id, "APPROVE")
                                    }
                                  >
                                    <Check />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    aria-label="Reject regularization"
                                    onClick={() =>
                                      handleApproveReg(row.id, "REJECT")
                                    }
                                  >
                                    <X />
                                  </Button>
                                </div>
                              ) : (
                                <span className="text-xs text-muted-foreground">—</span>
                              )}
                            </TableCell>
                          )}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        <TabsContent value="shifts">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Configured Shifts</CardTitle>
                  <CardDescription>
                    Standard shift timings, grace periods, and weekly offs
                  </CardDescription>
                </div>
                {canApprove && (
                  <Dialog open={shiftOpen} onOpenChange={setShiftOpen}>
                    <DialogTrigger render={<Button size="sm" />}>
                      <Plus data-icon="inline-start" />
                      Add Shift
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md">
                      <DialogHeader>
                        <DialogTitle>Create Shift Schedule</DialogTitle>
                        <DialogDescription>
                          Define shift start/end timings in IST.
                        </DialogDescription>
                      </DialogHeader>
                      <form onSubmit={handleCreateShift} className="flex flex-col gap-4">
                        {errorMsg && (
                          <Alert variant="destructive">
                            <AlertDescription>{errorMsg}</AlertDescription>
                          </Alert>
                        )}
                        <FieldGroup className="grid gap-3 sm:grid-cols-2">
                          <Field>
                            <FieldLabel htmlFor="sh-name">Shift Name</FieldLabel>
                            <Input
                              id="sh-name"
                              required
                              placeholder="APAC Support Shift"
                              value={shiftForm.name}
                              onChange={(e) =>
                                setShiftForm((f) => ({ ...f, name: e.target.value }))
                              }
                            />
                          </Field>
                          <Field>
                            <FieldLabel htmlFor="sh-code">Code</FieldLabel>
                            <Input
                              id="sh-code"
                              required
                              placeholder="APAC-IST"
                              value={shiftForm.code}
                              onChange={(e) =>
                                setShiftForm((f) => ({ ...f, code: e.target.value }))
                              }
                            />
                          </Field>
                          <Field>
                            <FieldLabel htmlFor="sh-start">Start Time</FieldLabel>
                            <Input
                              id="sh-start"
                              type="time"
                              required
                              value={shiftForm.startTime}
                              onChange={(e) =>
                                setShiftForm((f) => ({
                                  ...f,
                                  startTime: e.target.value,
                                }))
                              }
                            />
                          </Field>
                          <Field>
                            <FieldLabel htmlFor="sh-end">End Time</FieldLabel>
                            <Input
                              id="sh-end"
                              type="time"
                              required
                              value={shiftForm.endTime}
                              onChange={(e) =>
                                setShiftForm((f) => ({
                                  ...f,
                                  endTime: e.target.value,
                                }))
                              }
                            />
                          </Field>
                          <Field>
                            <FieldLabel htmlFor="sh-grace">Grace (mins)</FieldLabel>
                            <Input
                              id="sh-grace"
                              type="number"
                              min={0}
                              max={120}
                              value={shiftForm.graceMinutes}
                              onChange={(e) =>
                                setShiftForm((f) => ({
                                  ...f,
                                  graceMinutes: e.target.value,
                                }))
                              }
                            />
                          </Field>
                          <Field>
                            <FieldLabel htmlFor="sh-off">Weekly Offs</FieldLabel>
                            <Input
                              id="sh-off"
                              required
                              value={shiftForm.weeklyOffDays}
                              onChange={(e) =>
                                setShiftForm((f) => ({
                                  ...f,
                                  weeklyOffDays: e.target.value,
                                }))
                              }
                            />
                          </Field>
                        </FieldGroup>
                        <DialogFooter>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setShiftOpen(false)}
                          >
                            Cancel
                          </Button>
                          <Button type="submit" disabled={submitting}>
                            {submitting && <Spinner data-icon="inline-start" />}
                            Save Shift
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
                    <TableHead>Shift</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Timings (IST)</TableHead>
                    <TableHead>Grace</TableHead>
                    <TableHead>Weekly Off</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shifts.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell className="font-mono text-xs">{s.code}</TableCell>
                      <TableCell className="tabular-nums">
                        {s.startTime} – {s.endTime}
                      </TableCell>
                      <TableCell>{s.graceMinutes} mins</TableCell>
                      <TableCell>{s.weeklyOffDays}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
