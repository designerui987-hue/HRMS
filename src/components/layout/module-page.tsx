import Link from "next/link";
import { ArrowLeft } from "lucide-react";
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
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";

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
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <Badge variant="outline">{phase}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <Button variant="outline" size="sm" render={<Link href="/dashboard" />}>
          <ArrowLeft data-icon="inline-start" />
          Back to Overview
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Module Architecture & Planned Capabilities</CardTitle>
          <CardDescription>
            This module is registered in the permission-aware navigation and ready for
            incremental rollout.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Empty>
            <EmptyHeader>
              <EmptyTitle>{title} workspace</EmptyTitle>
              <EmptyDescription>
                Scheduled for {phase}. Core capabilities include:{" "}
                {capabilities.join(", ")}.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button size="sm" render={<Link href="/people" />}>
                Open People Directory
              </Button>
            </EmptyContent>
          </Empty>
        </CardContent>
      </Card>
    </div>
  );
}
