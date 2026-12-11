import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, CircleDashed, Layers3 } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ModulePlaceholderProps {
  title: string;
  description: string;
  phase: string;
  capabilities: string[];
}

export function ModulePlaceholder({
  title,
  description,
  phase,
  capabilities,
}: ModulePlaceholderProps) {
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <PageHeader
        eyebrow="VETANOS / MODULE"
        title={title}
        badge={phase}
        description={description}
        actions={
          <Button variant="outline" size="sm" render={<Link href="/dashboard" />}>
            Back to overview
          </Button>
        }
      />

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="rounded-xl border-border shadow-sm">
          <CardHeader className="gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="gap-1.5 font-medium">
                <CircleDashed className="size-3" />
                Not yet available
              </Badge>
              <span className="text-xs text-muted-foreground">{phase} roadmap</span>
            </div>
            <CardTitle className="text-lg tracking-tight">{title} workspace</CardTitle>
            <CardDescription className="max-w-2xl leading-6">
              This module is listed in the product navigation, but its operational workflows are not enabled in this release. No demo activity is shown as live business data.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              <Layers3 className="size-3.5" />
              PLANNED CAPABILITIES
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {capabilities.map((capability) => (
                <div key={capability} className="flex min-w-0 items-start gap-2.5 rounded-lg border border-border bg-muted/20 px-3 py-3">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <span className="text-sm leading-5">{capability}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="h-fit rounded-xl border-border shadow-sm">
          <CardHeader className="gap-2">
            <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
              <ArrowRight className="size-4" />
            </span>
            <CardTitle className="text-base">Continue with available workspaces</CardTitle>
            <CardDescription>
              Your access to active modules is based on your assigned role and permissions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full justify-between" variant="outline" render={<Link href="/dashboard" />}>
              Go to overview
              <ArrowUpRight className="size-4" />
            </Button>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
