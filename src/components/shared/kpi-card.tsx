import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface KpiCardProps {
  label: string;
  value: string;
  hint: string;
  href?: string;
}

export function KpiCard({ label, value, hint, href }: KpiCardProps) {
  return (
    <Card className="group relative overflow-hidden border-border/80 bg-card shadow-[0_1px_2px_rgba(16,24,40,0.035)] transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-[0_8px_24px_rgba(16,24,40,0.07)]">
      <CardHeader className="gap-2 pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardDescription className="text-[11px] font-semibold uppercase tracking-[0.075em] text-muted-foreground">
            {label}
          </CardDescription>
          {href && (
            <Link
              href={href}
              aria-label={`Open ${label}`}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowUpRight className="size-3.5" />
            </Link>
          )}
        </div>
        <CardTitle className="text-[1.8rem] font-semibold leading-none tracking-[-0.04em] tabular-nums sm:text-[2rem]">
          {value}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-[11px] leading-4 text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}
