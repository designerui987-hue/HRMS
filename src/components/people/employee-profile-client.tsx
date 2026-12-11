"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRightLeft,
  Building2,
  Calendar,
  FileText,
  GitBranch,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import { formatIndianDate, formatInr, getInitials } from "@/lib/format";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";

export interface EmployeeProfileData {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  workEmail: string;
  personalEmail: string | null;
  phone: string | null;
  designation: string;
  grade: string | null;
  employmentType: string;
  status: string;
  dateOfJoining: string;
  dateOfExit: string | null;
  panNumber: string | null;
  aadhaarLast4: string | null;
  uanNumber: string | null;
  bankName: string | null;
  bankAccountNo: string | null;
  ifscCode: string | null;
  annualCtcInr: number;
  isSensitiveMasked: boolean;
  department: { id: string; name: string; code: string } | null;
  businessUnit: { id: string; name: string; code: string } | null;
  location: { id: string; name: string; city: string; state: string } | null;
  legalEntity: { id: string; name: string; code: string; ptState: string };
  manager: {
    id: string;
    firstName: string;
    lastName: string;
    employeeCode: string;
    designation: string;
  } | null;
  directReports: Array<{
    id: string;
    firstName: string;
    lastName: string;
    employeeCode: string;
    designation: string;
    status: string;
  }>;
  records: Array<{
    id: string;
    eventType: string;
    effectiveDate: string;
    designation: string;
    department: string | null;
    annualCtcInr: number | null;
    notes: string | null;
  }>;
  documents: Array<{
    id: string;
    title: string;
    category: string;
    version: number;
    createdAt: string;
  }>;
}

interface OptionItem {
  id: string;
  name: string;
}

interface ManagerOption {
  id: string;
  name: string;
  employeeCode: string;
}

interface EmployeeProfileClientProps {
  employee: EmployeeProfileData;
  departments: OptionItem[];
  locations: OptionItem[];
  legalEntities: OptionItem[];
  managers: ManagerOption[];
  canEdit: boolean;
  canDeactivate: boolean;
  canReadSensitive: boolean;
}

export function EmployeeProfileClient({
  employee,
  departments,
  locations,
  legalEntities,
  managers,
  canEdit,
  canDeactivate,
  canReadSensitive,
}: EmployeeProfileClientProps) {
  const router = useRouter();
  const [editOpen, setEditOpen] = React.useState(false);
  const [lifecycleOpen, setLifecycleOpen] = React.useState(false);
  const [savingEdit, setSavingEdit] = React.useState(false);
  const [savingLifecycle, setSavingLifecycle] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const [editForm, setEditForm] = React.useState({
    firstName: employee.firstName,
    lastName: employee.lastName,
    phone: employee.phone ?? "",
    personalEmail: employee.personalEmail ?? "",
    designation: employee.designation,
    grade: employee.grade ?? "",
    employmentType: employee.employmentType,
    legalEntityId: employee.legalEntity.id,
    departmentId: employee.department?.id ?? "",
    locationId: employee.location?.id ?? "",
    managerId: employee.manager?.id ?? "",
    panNumber: employee.isSensitiveMasked ? "" : (employee.panNumber ?? ""),
    bankName: employee.bankName ?? "",
    bankAccountNo: employee.isSensitiveMasked ? "" : (employee.bankAccountNo ?? ""),
    ifscCode: employee.ifscCode ?? "",
  });

  const [lifecycleForm, setLifecycleForm] = React.useState({
    eventType: "PROMOTION",
    effectiveDate: "2026-12-10",
    designation: employee.designation,
    departmentId: employee.department?.id ?? "",
    locationId: employee.location?.id ?? "",
    annualCtcInr: String(employee.annualCtcInr),
    notes: "",
  });

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSavingEdit(true);
    try {
      const payload: Record<string, unknown> = {
        firstName: editForm.firstName,
        lastName: editForm.lastName,
        phone: editForm.phone || null,
        personalEmail: editForm.personalEmail || null,
        designation: editForm.designation,
        grade: editForm.grade || null,
        employmentType: editForm.employmentType,
        legalEntityId: editForm.legalEntityId,
        departmentId: editForm.departmentId || null,
        locationId: editForm.locationId || null,
        managerId: editForm.managerId || null,
      };
      if (canReadSensitive) {
        if (editForm.panNumber) payload.panNumber = editForm.panNumber;
        if (editForm.bankName) payload.bankName = editForm.bankName;
        if (editForm.bankAccountNo) payload.bankAccountNo = editForm.bankAccountNo;
        if (editForm.ifscCode) payload.ifscCode = editForm.ifscCode;
      }

      const res = await fetch(`/api/v1/employees/${employee.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to update profile");
        setSavingEdit(false);
        return;
      }

      toast.add({
        title: "Profile updated",
        description: `${editForm.firstName} ${editForm.lastName} has been updated.`,
      });
      setEditOpen(false);
      setSavingEdit(false);
      router.refresh();
    } catch {
      setErrorMsg("Network error while updating profile");
      setSavingEdit(false);
    }
  }

  async function handleLifecycleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSavingLifecycle(true);
    try {
      const res = await fetch(`/api/v1/employees/${employee.id}/lifecycle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType: lifecycleForm.eventType,
          effectiveDate: lifecycleForm.effectiveDate,
          designation: lifecycleForm.designation,
          departmentId: lifecycleForm.departmentId || null,
          locationId: lifecycleForm.locationId || null,
          annualCtcInr: canReadSensitive
            ? Number(lifecycleForm.annualCtcInr) || 0
            : undefined,
          notes: lifecycleForm.notes || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to record lifecycle transition");
        setSavingLifecycle(false);
        return;
      }

      toast.add({
        title: "Lifecycle event recorded",
        description: `${lifecycleForm.eventType.replaceAll("_", " ")} applied to ${employee.firstName}.`,
      });
      setLifecycleOpen(false);
      setSavingLifecycle(false);
      router.refresh();
    } catch {
      setErrorMsg("Network error while recording lifecycle event");
      setSavingLifecycle(false);
    }
  }

  const fullName = `${employee.firstName} ${employee.lastName}`;

  return (
    <div className="atlas-profile-page flex flex-col gap-6">
      <div className="atlas-profile-header flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            aria-label="Back to People Directory"
            render={<Link href="/people" />}
          >
            <ArrowLeft />
          </Button>
          <Avatar className="atlas-profile-avatar size-16 ring-4 ring-background/80 shadow-lg shadow-slate-900/10">
            <AvatarFallback className="text-sm font-semibold">
              {getInitials(fullName)}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h1 className="atlas-profile-name text-xl font-semibold tracking-tight sm:text-3xl">
                {fullName}
              </h1>
              <Badge className="atlas-profile-status" variant={employee.status === "ACTIVE" ? "secondary" : "outline"}>
                {employee.status}
              </Badge>
            </div>
            <p className="atlas-profile-subtitle text-sm text-muted-foreground">
              {employee.designation} · {employee.employeeCode}
              {employee.grade ? ` · Grade ${employee.grade}` : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" render={<Link href="/people/org-chart" />}>
            <GitBranch data-icon="inline-start" />
            Org Chart
          </Button>

          {canEdit && (
            <Dialog open={editOpen} onOpenChange={setEditOpen}>
              <DialogTrigger render={<Button variant="outline" size="sm" />}>
                <Pencil data-icon="inline-start" />
                Edit Profile
              </DialogTrigger>
              <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                  <DialogTitle>Edit Employee Profile</DialogTitle>
                  <DialogDescription>
                    Update personal, organizational, and reporting details.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSaveEdit} className="flex flex-col gap-4">
                  {errorMsg && (
                    <Alert variant="destructive">
                      <AlertDescription>{errorMsg}</AlertDescription>
                    </Alert>
                  )}
                  <FieldGroup className="grid gap-3 sm:grid-cols-2">
                    <Field>
                      <FieldLabel htmlFor="edit-first">First Name</FieldLabel>
                      <Input
                        id="edit-first"
                        required
                        value={editForm.firstName}
                        onChange={(e) =>
                          setEditForm((f) => ({ ...f, firstName: e.target.value }))
                        }
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="edit-last">Last Name</FieldLabel>
                      <Input
                        id="edit-last"
                        required
                        value={editForm.lastName}
                        onChange={(e) =>
                          setEditForm((f) => ({ ...f, lastName: e.target.value }))
                        }
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="edit-desig">Designation</FieldLabel>
                      <Input
                        id="edit-desig"
                        required
                        value={editForm.designation}
                        onChange={(e) =>
                          setEditForm((f) => ({ ...f, designation: e.target.value }))
                        }
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="edit-phone">Phone</FieldLabel>
                      <Input
                        id="edit-phone"
                        value={editForm.phone}
                        onChange={(e) =>
                          setEditForm((f) => ({ ...f, phone: e.target.value }))
                        }
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="edit-dept">Department</FieldLabel>
                      <Select
                        value={editForm.departmentId}
                        onValueChange={(v) =>
                          setEditForm((f) => ({ ...f, departmentId: v ?? "" }))
                        }
                      >
                        <SelectTrigger id="edit-dept">
                          <SelectValue placeholder="Department" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {departments.map((d) => (
                              <SelectItem key={d.id} value={d.id}>
                                {d.name}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="edit-loc">Location</FieldLabel>
                      <Select
                        value={editForm.locationId}
                        onValueChange={(v) =>
                          setEditForm((f) => ({ ...f, locationId: v ?? "" }))
                        }
                      >
                        <SelectTrigger id="edit-loc">
                          <SelectValue placeholder="Location" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {locations.map((l) => (
                              <SelectItem key={l.id} value={l.id}>
                                {l.name}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="edit-le">Legal Entity</FieldLabel>
                      <Select
                        value={editForm.legalEntityId}
                        onValueChange={(v) =>
                          setEditForm((f) => ({ ...f, legalEntityId: v ?? "" }))
                        }
                      >
                        <SelectTrigger id="edit-le">
                          <SelectValue placeholder="Legal Entity" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {legalEntities.map((le) => (
                              <SelectItem key={le.id} value={le.id}>
                                {le.name}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="edit-mgr">Reporting Manager</FieldLabel>
                      <Select
                        value={editForm.managerId || "NONE"}
                        onValueChange={(v) =>
                          setEditForm((f) => ({
                            ...f,
                            managerId: v === "NONE" ? "" : (v ?? ""),
                          }))
                        }
                      >
                        <SelectTrigger id="edit-mgr">
                          <SelectValue placeholder="Select manager" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectItem value="NONE">Top of hierarchy</SelectItem>
                            {managers
                              .filter((m) => m.id !== employee.id)
                              .map((m) => (
                                <SelectItem key={m.id} value={m.id}>
                                  {m.name} ({m.employeeCode})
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
                      onClick={() => setEditOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={savingEdit}>
                      {savingEdit && <Spinner data-icon="inline-start" />}
                      {savingEdit ? "Saving..." : "Save changes"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          )}

          {canEdit && (
            <Dialog open={lifecycleOpen} onOpenChange={setLifecycleOpen}>
              <DialogTrigger render={<Button size="sm" />}>
                <ArrowRightLeft data-icon="inline-start" />
                Lifecycle Action
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>Record Lifecycle Transition</DialogTitle>
                  <DialogDescription>
                    Updates employee status, job details, and appends an immutable
                    employment history record.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleLifecycleSubmit} className="flex flex-col gap-4">
                  {errorMsg && (
                    <Alert variant="destructive">
                      <AlertDescription>{errorMsg}</AlertDescription>
                    </Alert>
                  )}
                  <FieldGroup className="grid gap-3 sm:grid-cols-2">
                    <Field>
                      <FieldLabel htmlFor="lc-type">Event Type</FieldLabel>
                      <Select
                        value={lifecycleForm.eventType}
                        onValueChange={(v) =>
                          setLifecycleForm((f) => ({
                            ...f,
                            eventType: v ?? "PROMOTION",
                          }))
                        }
                      >
                        <SelectTrigger id="lc-type">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectItem value="CONFIRMATION">
                              Confirm Probation
                            </SelectItem>
                            <SelectItem value="PROMOTION">Promotion</SelectItem>
                            <SelectItem value="TRANSFER">
                              Department / Location Transfer
                            </SelectItem>
                            <SelectItem value="COMPENSATION_REVISION">
                              Compensation Revision
                            </SelectItem>
                            <SelectItem value="NOTICE">
                              Initiate Notice Period
                            </SelectItem>
                            {canDeactivate && (
                              <SelectItem value="EXIT">
                                Complete Exit / Separation
                              </SelectItem>
                            )}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="lc-date">Effective Date</FieldLabel>
                      <Input
                        id="lc-date"
                        type="date"
                        required
                        value={lifecycleForm.effectiveDate}
                        onChange={(e) =>
                          setLifecycleForm((f) => ({
                            ...f,
                            effectiveDate: e.target.value,
                          }))
                        }
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="lc-desig">Designation</FieldLabel>
                      <Input
                        id="lc-desig"
                        required
                        value={lifecycleForm.designation}
                        onChange={(e) =>
                          setLifecycleForm((f) => ({
                            ...f,
                            designation: e.target.value,
                          }))
                        }
                      />
                    </Field>
                    {canReadSensitive && (
                      <Field>
                        <FieldLabel htmlFor="lc-ctc">Annual CTC (INR)</FieldLabel>
                        <Input
                          id="lc-ctc"
                          type="number"
                          min={0}
                          value={lifecycleForm.annualCtcInr}
                          onChange={(e) =>
                            setLifecycleForm((f) => ({
                              ...f,
                              annualCtcInr: e.target.value,
                            }))
                          }
                        />
                      </Field>
                    )}
                    <Field className="sm:col-span-2">
                      <FieldLabel htmlFor="lc-notes">Notes / Justification</FieldLabel>
                      <Textarea
                        id="lc-notes"
                        rows={3}
                        placeholder="Approved in Q4 appraisal cycle..."
                        value={lifecycleForm.notes}
                        onChange={(e) =>
                          setLifecycleForm((f) => ({ ...f, notes: e.target.value }))
                        }
                      />
                    </Field>
                  </FieldGroup>
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setLifecycleOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={savingLifecycle}>
                      {savingLifecycle && <Spinner data-icon="inline-start" />}
                      {savingLifecycle ? "Applying..." : "Apply Transition"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

            <section className="atlas-profile-facts grid gap-3 sm:grid-cols-3" aria-label="Employment snapshot">
        <div className="atlas-profile-fact">
          <span>Employment type</span>
          <strong>{employee.employmentType.replaceAll("_", " ")}</strong>
        </div>
        <div className="atlas-profile-fact">
          <span>Business unit</span>
          <strong>{employee.businessUnit?.name ?? "Not assigned"}</strong>
        </div>
        <div className="atlas-profile-fact">
          <span>Grade / level</span>
          <strong>{employee.grade ? `Grade ${employee.grade}` : "Not assigned"}</strong>
        </div>
      </section>

      {employee.isSensitiveMasked && (
        <Alert>
          <ShieldAlert className="size-4" />
          <AlertDescription>
            PAN, Aadhaar, UAN, bank account details, and CTC are masked because
            your role lacks <code>employees:read_sensitive</code>.
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="overview" className="flex flex-col gap-4">
        <TabsList variant="line" className="atlas-profile-tabs w-full justify-start overflow-x-auto">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="statutory">Statutory & Banking</TabsTrigger>
          <TabsTrigger value="lifecycle">
            Lifecycle ({employee.records.length})
          </TabsTrigger>
          <TabsTrigger value="reporting">
            Reporting ({employee.directReports.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="atlas-profile-content grid gap-5 lg:grid-cols-2">
          <Card className="atlas-card-surface rounded-2xl">
            <CardHeader>
              <CardTitle className="text-base">Employment Information</CardTitle>
              <CardDescription>
                Legal entity, department, and tenure
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <Building2 className="mt-0.5 size-4 text-muted-foreground" />
                <div>
                  <span className="text-xs text-muted-foreground">Legal Entity</span>
                  <p className="font-medium">{employee.legalEntity.name}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <UserCheck className="mt-0.5 size-4 text-muted-foreground" />
                <div>
                  <span className="text-xs text-muted-foreground">Department</span>
                  <p className="font-medium">{employee.department?.name ?? "—"}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 text-muted-foreground" />
                <div>
                  <span className="text-xs text-muted-foreground">Location</span>
                  <p className="font-medium">
                    {employee.location
                      ? `${employee.location.name} (${employee.location.state})`
                      : "—"}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Calendar className="mt-0.5 size-4 text-muted-foreground" />
                <div>
                  <span className="text-xs text-muted-foreground">Date of Joining</span>
                  <p className="font-medium">
                    {formatIndianDate(employee.dateOfJoining)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="atlas-card-surface rounded-2xl">
            <CardHeader>
              <CardTitle className="text-base">Contact & Reporting</CardTitle>
              <CardDescription>Work and personal contact channels</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <Mail className="mt-0.5 size-4 text-muted-foreground" />
                <div>
                  <span className="text-xs text-muted-foreground">Work Email</span>
                  <p className="font-medium break-all">{employee.workEmail}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="mt-0.5 size-4 text-muted-foreground" />
                <div>
                  <span className="text-xs text-muted-foreground">Phone</span>
                  <p className="font-medium">{employee.phone ?? "—"}</p>
                </div>
              </div>
              <div className="sm:col-span-2">
                <span className="text-xs text-muted-foreground">
                  Reporting Manager
                </span>
                {employee.manager ? (
                  <Link
                    href={`/people/${employee.manager.id}`}
                    className="mt-1 flex items-center justify-between rounded-lg border p-3 hover:bg-muted/50 transition-colors"
                  >
                    <div>
                      <p className="font-medium">
                        {employee.manager.firstName} {employee.manager.lastName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {employee.manager.designation} · {employee.manager.employeeCode}
                      </p>
                    </div>
                    <Badge variant="outline">View Profile</Badge>
                  </Link>
                ) : (
                  <p className="mt-1 font-medium">Top of hierarchy</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="statutory">
          <Card className="atlas-card-surface rounded-2xl">
            <CardHeader>
              <CardTitle className="text-base">
                India-First Statutory & Compensation
              </CardTitle>
              <CardDescription>
                PT State: {employee.legalEntity.ptState}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm sm:grid-cols-3">
              <div>
                <span className="text-xs text-muted-foreground">Annual CTC</span>
                <p className="font-semibold tabular-nums">
                  {employee.isSensitiveMasked
                    ? "Masked"
                    : formatInr(employee.annualCtcInr)}
                </p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">PAN</span>
                <p className="font-mono text-xs">{employee.panNumber ?? "—"}</p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Aadhaar</span>
                <p className="font-mono text-xs">{employee.aadhaarLast4 ?? "—"}</p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">UAN (EPFO)</span>
                <p className="font-mono text-xs">{employee.uanNumber ?? "—"}</p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Bank Account</span>
                <p className="font-mono text-xs">
                  {employee.bankName ?? "—"} · {employee.bankAccountNo ?? "—"}
                </p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">IFSC Code</span>
                <p className="font-mono text-xs">{employee.ifscCode ?? "—"}</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="lifecycle">
          <Card className="atlas-card-surface rounded-2xl">
            <CardHeader>
              <CardTitle className="text-base">Employment Lifecycle Timeline</CardTitle>
              <CardDescription>
                Chronological history of hire, confirmation, promotions, and transfers
              </CardDescription>
            </CardHeader>
            <CardContent>
              {employee.records.length === 0 ? (
                <Empty>
                  <EmptyHeader>
                    <FileText className="size-6 text-muted-foreground" />
                    <EmptyTitle>No lifecycle records yet</EmptyTitle>
                    <EmptyDescription>
                      Use Lifecycle Action to record confirmations, promotions, or
                      transfers.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <div className="flex flex-col gap-3">
                  {employee.records.map((rec) => (
                    <div
                      key={rec.id}
                      className="atlas-timeline-item flex flex-col gap-2 rounded-2xl border border-border/80 bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary">
                            {rec.eventType.replaceAll("_", " ")}
                          </Badge>
                          <span className="text-sm font-medium">
                            {rec.designation}
                          </span>
                          {rec.department && (
                            <span className="text-xs text-muted-foreground">
                              · {rec.department}
                            </span>
                          )}
                        </div>
                        {rec.notes && (
                          <p className="text-xs text-muted-foreground">{rec.notes}</p>
                        )}
                      </div>
                      <div className="flex flex-col items-start sm:items-end text-xs text-muted-foreground">
                        <span>Effective {formatIndianDate(rec.effectiveDate)}</span>
                        {!employee.isSensitiveMasked && rec.annualCtcInr !== null && (
                          <span className="font-medium text-foreground tabular-nums">
                            {formatInr(rec.annualCtcInr)}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reporting">
          <Card className="atlas-card-surface rounded-2xl">
            <CardHeader>
              <CardTitle className="text-base">Direct Reports</CardTitle>
              <CardDescription>
                Employees reporting directly to {fullName}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {employee.directReports.length === 0 ? (
                <Empty>
                  <EmptyHeader>
                    <EmptyTitle>No direct reports</EmptyTitle>
                    <EmptyDescription>
                      This employee is an individual contributor.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {employee.directReports.map((rep) => (
                    <Link
                      key={rep.id}
                      href={`/people/${rep.id}`}
                      className="atlas-reporting-link flex items-center justify-between rounded-2xl border border-border/80 bg-background p-3.5 hover:bg-muted/50"
                    >
                      <div className="flex items-center gap-2.5">
                        <Avatar className="size-8">
                          <AvatarFallback className="text-xs">
                            {getInitials(`${rep.firstName} ${rep.lastName}`)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">
                            {rep.firstName} {rep.lastName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {rep.designation} · {rep.employeeCode}
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline">{rep.status}</Badge>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
