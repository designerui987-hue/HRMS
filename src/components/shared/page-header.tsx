import * as React from "react";
import { Badge } from "@/components/ui/badge";

interface PageHeaderProps {
  title: string;
  description?: string;
  badge?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
}

export function PageHeader({
  title,
  description,
  badge,
  eyebrow,
  actions,
}: PageHeaderProps) {
  return (
    <div className="atlas-page-header flex flex-col border-b border-border/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 flex-col gap-2">
        {eyebrow && <p className="atlas-eyebrow">{eyebrow}</p>}
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="atlas-page-title">{title}</h1>
          {badge && (
            <Badge variant="outline" className="font-medium text-[10px] uppercase tracking-[0.08em]">
              {badge}
            </Badge>
          )}
        </div>
        {description && <p className="atlas-page-description">{description}</p>}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 pt-1 sm:justify-end">
          {actions}
        </div>
      )}
    </div>
  );
}
