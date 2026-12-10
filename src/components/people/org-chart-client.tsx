"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Search,
  Users,
} from "lucide-react";
import type { OrgChartNode } from "@/modules/employees/service";
import { getInitials } from "@/lib/format";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface OrgNodeCardProps {
  node: OrgChartNode;
  depth: number;
  searchQuery: string;
  expandedIds: Set<string>;
  onToggle: (id: string) => void;
}

function nodeMatches(node: OrgChartNode, q: string): boolean {
  if (!q) return false;
  return (
    node.name.toLowerCase().includes(q) ||
    node.designation.toLowerCase().includes(q) ||
    node.employeeCode.toLowerCase().includes(q) ||
    (node.departmentName?.toLowerCase().includes(q) ?? false)
  );
}

function OrgNodeCard({
  node,
  depth,
  searchQuery,
  expandedIds,
  onToggle,
}: OrgNodeCardProps) {
  const hasChildren = node.children.length > 0;
  const isExpanded = expandedIds.has(node.id);
  const isMatch = nodeMatches(node, searchQuery);

  return (
    <div className="flex flex-col gap-2">
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3 transition-colors ${
          isMatch ? "border-primary ring-1 ring-primary/40" : ""
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {hasChildren ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7 shrink-0"
              aria-label={isExpanded ? `Collapse ${node.name}` : `Expand ${node.name}`}
              onClick={() => onToggle(node.id)}
            >
              {isExpanded ? <ChevronDown /> : <ChevronRight />}
            </Button>
          ) : (
            <span className="w-7 shrink-0" />
          )}

          <Avatar className="size-9 shrink-0">
            <AvatarFallback className="text-xs font-medium">
              {getInitials(node.name)}
            </AvatarFallback>
          </Avatar>

          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <Link
                href={`/people/${node.id}`}
                className="truncate text-sm font-semibold hover:underline"
              >
                {node.name}
              </Link>
              <span className="font-mono text-[11px] text-muted-foreground">
                {node.employeeCode}
              </span>
            </div>
            <span className="truncate text-xs text-muted-foreground">
              {node.designation}
              {node.departmentName ? ` · ${node.departmentName}` : ""}
              {node.locationCity ? ` · ${node.locationCity}` : ""}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {hasChildren && (
            <Badge variant="outline" className="tabular-nums">
              <Users className="mr-1 size-3" />
              {node.children.length}
            </Badge>
          )}
          <Badge variant={node.status === "ACTIVE" ? "secondary" : "outline"}>
            {node.status}
          </Badge>
          <Button variant="ghost" size="sm" render={<Link href={`/people/${node.id}`} />}>
            Profile
          </Button>
        </div>
      </div>

      {hasChildren && isExpanded && (
        <div
          className="ml-6 flex flex-col gap-2 border-l pl-4"
          style={{ marginLeft: `${Math.min(depth + 1, 4) * 16}px` }}
        >
          {node.children.map((child) => (
            <OrgNodeCard
              key={child.id}
              node={child}
              depth={depth + 1}
              searchQuery={searchQuery}
              expandedIds={expandedIds}
              onToggle={onToggle}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function collectAllIds(nodes: OrgChartNode[]): string[] {
  const ids: string[] = [];
  for (const n of nodes) {
    ids.push(n.id);
    if (n.children.length > 0) {
      ids.push(...collectAllIds(n.children));
    }
  }
  return ids;
}

export function OrgChartClient({ roots }: { roots: OrgChartNode[] }) {
  const [search, setSearch] = React.useState("");
  const allIds = React.useMemo(() => collectAllIds(roots), [roots]);
  const [expandedIds, setExpandedIds] = React.useState<Set<string>>(
    () => new Set(allIds)
  );

  function toggleNode(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            Organization Chart
          </h1>
          <p className="text-sm text-muted-foreground">
            Interactive reporting hierarchy across legal entities and departments
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" render={<Link href="/people" />}>
            <ArrowLeft data-icon="inline-start" />
            People Directory
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setExpandedIds(new Set(allIds))}
          >
            Expand All
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setExpandedIds(new Set())}
          >
            Collapse All
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">Reporting Tree</CardTitle>
              <CardDescription>
                Click any employee to open their full Core HR profile
              </CardDescription>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
              <Input
                placeholder="Highlight name, role, dept..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 sm:w-64"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {roots.map((root) => (
            <OrgNodeCard
              key={root.id}
              node={root}
              depth={0}
              searchQuery={search.trim().toLowerCase()}
              expandedIds={expandedIds}
              onToggle={toggleNode}
            />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
