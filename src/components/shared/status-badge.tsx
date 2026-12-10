import { Badge } from "@/components/ui/badge";

const POSITIVE_STATUSES = new Set([
  "ACTIVE",
  "PRESENT",
  "REGULARIZED",
  "APPROVED",
  "PAID",
  "LOCKED",
]);

const WARNING_STATUSES = new Set([
  "PROBATION",
  "PENDING",
  "PENDING_APPROVAL",
  "REGULARIZATION_PENDING",
  "ONBOARDING",
  "HALF_DAY",
  "NOTICE",
  "DRAFT",
]);

const DESTRUCTIVE_STATUSES = new Set([
  "REJECTED",
  "CANCELLED",
  "ABSENT",
  "EXITED",
  "SUSPENDED",
]);

export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toUpperCase();
  const label = normalized.replaceAll("_", " ");

  if (DESTRUCTIVE_STATUSES.has(normalized)) {
    return (
      <Badge
        variant="outline"
        className="border-destructive/30 bg-destructive/10 text-destructive font-medium text-[11px]"
      >
        {label}
      </Badge>
    );
  }

  if (POSITIVE_STATUSES.has(normalized)) {
    return (
      <Badge
        variant="outline"
        className="border-success/30 bg-success/10 text-success font-medium text-[11px]"
      >
        {label}
      </Badge>
    );
  }

  if (WARNING_STATUSES.has(normalized)) {
    return (
      <Badge
        variant="outline"
        className="border-warning/40 bg-warning/15 text-foreground font-medium text-[11px]"
      >
        {label}
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className="font-medium text-[11px]">
      {label}
    </Badge>
  );
}
