import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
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
      <PageHeader
        title={title}
        badge={phase}
        description={description}
        actions={
          <Button variant="outline" size="sm" render={<Link href="/dashboard" />}>
            <ArrowLeft data-icon="inline-start" />
            Back to Overview
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Planned Module Scope ({phase})
          </CardTitle>
          <CardDescription>
            Registered in permission-aware navigation. Core capabilities are
            scheduled for {phase} rollout.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Empty>
            <EmptyHeader>
              <EmptyTitle>{title} is scheduled for {phase}</EmptyTitle>
              <EmptyDescription>
                Planned capabilities: {capabilities.join(" · ")}.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button size="sm" variant="outline" render={<Link href="/dashboard" />}>
                Return to Overview
              </Button>
            </EmptyContent>
          </Empty>
        </CardContent>
      </Card>
    </div>
  );
}
