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
    <Card className="group atlas-kpi relative overflow-hidden border-border/80 bg-card">
      <CardHeader className="gap-2 pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardDescription className="text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground">
            {label}
          </CardDescription>
          {href && (
            <Link
              href={href}
              aria-label={`Open ${label}`}
              className="rounded-full text-muted-foreground transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
            >
              <ArrowUpRight className="size-3.5" />
            </Link>
          )}
        </div>
        <CardTitle className="text-[1.9rem] font-semibold leading-none tracking-[-0.055em] tabular-nums sm:text-[2.15rem]">
          {value}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-[11px] leading-4 text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}
