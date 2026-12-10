/**
 * Canonical India-first formatting utilities (INR, Indian numbering, IST dates).
 */

const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const IN_NUMBER_FORMATTER = new Intl.NumberFormat("en-IN");

const IN_DATE_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});

const IN_DATETIME_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

export function formatInr(amount: number): string {
  return INR_FORMATTER.format(amount);
}

export function formatIndianNumber(value: number): string {
  return IN_NUMBER_FORMATTER.format(value);
}

export function formatIndianDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return IN_DATE_FORMATTER.format(d);
}

export function formatIndianDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return IN_DATETIME_FORMATTER.format(d);
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
