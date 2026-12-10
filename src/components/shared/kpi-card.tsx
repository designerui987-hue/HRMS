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
    <Card className="transition-colors hover:border-foreground/20">
      <CardHeader className="pb-1.5">
        <div className="flex items-center justify-between gap-2">
          <CardDescription className="text-xs font-medium">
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
        <CardTitle className="text-2xl font-semibold tracking-tight tabular-nums">
          {value}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}
