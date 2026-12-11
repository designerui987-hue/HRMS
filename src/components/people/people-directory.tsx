"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GitBranch, Plus, Search, ShieldAlert, UserPlus } from "lucide-react";
import { formatIndianDate, formatInr } from "@/lib/format";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/components/ui/toast";

export interface DirectoryEmployee {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  workEmail: string;
  designation: string;
  status: string;
  dateOfJoining: string;
  annualCtcInr: number;
  panNumber: string | null;
  isSensitiveMasked: boolean;
  department: { id: string; name: string } | null;
  location: { id: string; city: string; state: string } | null;
  legalEntity: { id: string; name: string; code: string };
}

interface OptionItem {
  id: string;
  name: string;
}

interface PeopleDirectoryProps {
  initialEmployees: DirectoryEmployee[];
  departments: OptionItem[];
  locations: OptionItem[];
  legalEntities: OptionItem[];
  canCreate: boolean;
  canReadSensitive: boolean;
}

export function PeopleDirectory({
  initialEmployees,
  departments,
  locations,
  legalEntities,
  canCreate,
  canReadSensitive,
}: PeopleDirectoryProps) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [deptFilter, setDeptFilter] = React.useState("ALL");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const [form, setForm] = React.useState({
    employeeCode: "",
    firstName: "",
    lastName: "",
    workEmail: "",
    designation: "",
    legalEntityId: legalEntities[0]?.id ?? "",
    departmentId: departments[0]?.id ?? "",
    locationId: locations[0]?.id ?? "",
    dateOfJoining: "2026-12-10",
    annualCtcInr: "1800000",
  });

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialEmployees.filter((emp) => {
      if (statusFilter !== "ALL" && emp.status !== statusFilter) return false;
      if (deptFilter !== "ALL" && emp.department?.id !== deptFilter) return false;
      if (!q) return true;
      return (
        emp.firstName.toLowerCase().includes(q) ||
        emp.lastName.toLowerCase().includes(q) ||
        emp.workEmail.toLowerCase().includes(q) ||
        emp.employeeCode.toLowerCase().includes(q) ||
        emp.designation.toLowerCase().includes(q)
      );
    });
  }, [initialEmployees, search, statusFilter, deptFilter]);

  async function handleCreateEmployee(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          annualCtcInr: Number(form.annualCtcInr) || 0,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(data.error ?? "Failed to create employee");
        setSubmitting(false);
        return;
      }

      toast.add({
        title: "Employee added",
        description: `${form.firstName} ${form.lastName} (${form.employeeCode}) has been added.`,
      });
      setDialogOpen(false);
      setSubmitting(false);
      router.refresh();
    } catch {
      setFormError("Network error while creating employee");
      setSubmitting(false);
    }
  }

  return (
    <div className="atlas-module-page flex flex-col gap-5">
      <div className="atlas-module-header flex flex-col gap-4 border-b border-border/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="atlas-eyebrow">PEOPLE / 01</p>
          <h1 className="atlas-module-title text-[1.65rem] font-semibold leading-tight tracking-[-0.055em] sm:text-[2.1rem]">
            People Directory
          </h1>
          <p className="mt-1 max-w-2xl text-[13px] leading-5 text-muted-foreground sm:text-sm">
            {initialEmployees.length} active records · Tenant-isolated core HR
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" render={<Link href="/people/org-chart" />}>
            <GitBranch data-icon="inline-start" />
            Org Chart
          </Button>
          {canCreate && (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger render={<Button size="sm" />}>
              <UserPlus data-icon="inline-start" />
              Add Employee
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Add Employee</DialogTitle>
                <DialogDescription>
                  Create a new employee record with an initial hire event.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateEmployee} className="flex flex-col gap-4">
                {formError && (
                  <Alert variant="destructive">
                    <AlertDescription>{formError}</AlertDescription>
                  </Alert>
                )}
                <FieldGroup className="grid gap-3 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="emp-code">Employee Code</FieldLabel>
                    <Input
                      id="emp-code"
                      required
                      placeholder="MCS-0099"
                      value={form.employeeCode}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, employeeCode: e.target.value }))
                      }
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="emp-email">Work Email</FieldLabel>
                    <Input
                      id="emp-email"
                      type="email"
                      required
                      placeholder="name@meridiancloud.in"
                      value={form.workEmail}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, workEmail: e.target.value }))
                      }
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="emp-first">First Name</FieldLabel>
                    <Input
                      id="emp-first"
                      required
                      value={form.firstName}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, firstName: e.target.value }))
                      }
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="emp-last">Last Name</FieldLabel>
                    <Input
                      id="emp-last"
                      required
                      value={form.lastName}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, lastName: e.target.value }))
                      }
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="emp-desig">Designation</FieldLabel>
                    <Input
                      id="emp-desig"
                      required
                      placeholder="Software Engineer"
                      value={form.designation}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, designation: e.target.value }))
                      }
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="emp-ctc">Annual CTC (INR)</FieldLabel>
                    <Input
                      id="emp-ctc"
                      type="number"
                      min={0}
                      required
                      value={form.annualCtcInr}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, annualCtcInr: e.target.value }))
                      }
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="emp-doj">Date of Joining</FieldLabel>
                    <Input
                      id="emp-doj"
                      type="date"
                      required
                      value={form.dateOfJoining}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, dateOfJoining: e.target.value }))
                      }
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="emp-dept">Department</FieldLabel>
                    <Select
                      value={form.departmentId}
                      onValueChange={(val) =>
                        setForm((f) => ({ ...f, departmentId: val ?? "" }))
                      }
                    >
                      <SelectTrigger id="emp-dept">
                        <SelectValue placeholder="Select department" />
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
                </FieldGroup>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? (
                      <Spinner data-icon="inline-start" />
                    ) : (
                      <Plus data-icon="inline-start" />
                    )}
                    {submitting ? "Saving..." : "Create Employee"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
        </div>
      </div>

      {!canReadSensitive && (
        <Alert>
          <ShieldAlert className="size-4" />
          <AlertDescription>
            Sensitive fields (PAN, Aadhaar, bank details, and CTC) are masked
            for your current role.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="text-base">Workforce Roster</CardTitle>
              <CardDescription>
                Showing {filtered.length} of {initialEmployees.length} employees
              </CardDescription>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                <Input
                  placeholder="Search name, code, email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-8 sm:w-64"
                />
              </div>
              <Select
                value={deptFilter}
                onValueChange={(val) => setDeptFilter(val ?? "ALL")}
              >
                <SelectTrigger className="sm:w-44">
                  <SelectValue placeholder="Department" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="ALL">All Departments</SelectItem>
                    {departments.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <Select
                value={statusFilter}
                onValueChange={(val) => setStatusFilter(val ?? "ALL")}
              >
                <SelectTrigger className="sm:w-36">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="ALL">All Statuses</SelectItem>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="PROBATION">Probation</SelectItem>
                    <SelectItem value="ONBOARDING">Onboarding</SelectItem>
                    <SelectItem value="EXITED">Exited</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {filtered.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>No employees match your filters</EmptyTitle>
                <EmptyDescription>
                  Try clearing the search query or selecting all departments.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <>
              <div className="flex flex-col gap-2.5 md:hidden">
                {filtered.map((emp) => (
                  <Link
                    key={emp.id}
                    href={`/people/${emp.id}`}
                    className="flex flex-col gap-2 rounded-xl border bg-card p-3.5 transition-colors hover:bg-muted/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-col min-w-0">
                        <span className="font-medium truncate">
                          {emp.firstName} {emp.lastName}
                        </span>
                        <span className="text-xs text-muted-foreground truncate">
                          {emp.designation}
                        </span>
                      </div>
                      <StatusBadge status={emp.status} />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="font-mono">{emp.employeeCode}</span>
                      <span>{emp.department?.name ?? "—"}</span>
                      <span>
                        {emp.location
                          ? `${emp.location.city}, ${emp.location.state}`
                          : "—"}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead>Code</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Joined</TableHead>
                      {canReadSensitive && (
                        <TableHead className="text-right">Annual CTC</TableHead>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((emp) => (
                      <TableRow key={emp.id}>
                        <TableCell>
                          <div className="flex flex-col">
                            <Link
                              href={`/people/${emp.id}`}
                              className="font-medium hover:underline"
                            >
                              {emp.firstName} {emp.lastName}
                            </Link>
                            <span className="text-xs text-muted-foreground">
                              {emp.designation}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {emp.employeeCode}
                        </TableCell>
                        <TableCell>{emp.department?.name ?? "—"}</TableCell>
                        <TableCell>
                          {emp.location
                            ? `${emp.location.city}, ${emp.location.state}`
                            : "—"}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={emp.status} />
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {formatIndianDate(emp.dateOfJoining)}
                        </TableCell>
                        {canReadSensitive && (
                          <TableCell className="text-right tabular-nums font-medium">
                            {formatInr(emp.annualCtcInr)}
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
