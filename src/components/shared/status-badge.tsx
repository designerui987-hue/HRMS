import { Badge } from "@/components/ui/badge";

const POSITIVE_STATUSES = new Set([
  "ACTIVE",
  "PRESENT",
  "REGULARIZED",
  "APPROVED",
  "PAID",
  "LOCKED",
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
      <Badge variant="destructive" className="font-medium text-[11px]">
        {label}
      </Badge>
    );
  }

  if (POSITIVE_STATUSES.has(normalized)) {
    return (
      <Badge variant="secondary" className="font-medium text-[11px]">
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
