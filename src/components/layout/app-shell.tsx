"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Award,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Command as CommandIcon,
  FileText,
  FolderKanban,
  HelpCircle,
  IndianRupee,
  Laptop,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Moon,
  PieChart,
  Plug,
  Receipt,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  UserCheck,
  Users,
  Workflow,
} from "lucide-react";
import type { AuthenticatedSession } from "@/modules/auth/session";
import { filterNavItems, type NavItem } from "@/config/navigation";
import { getInitials } from "@/lib/format";
import { useTheme } from "@/components/providers/theme-provider";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";

const NAV_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  overview: LayoutDashboard,
  workspace: UserCheck,
  people: Users,
  attendance: CalendarClock,
  leave: CalendarDays,
  payroll: IndianRupee,
  recruitment: Briefcase,
  onboarding: CheckCircle2,
  performance: Award,
  learning: BookOpen,
  expenses: Receipt,
  assets: Laptop,
  documents: FileText,
  engagement: Activity,
  helpdesk: LifeBuoy,
  workflows: Workflow,
  reports: PieChart,
  integrations: Plug,
  admin: Settings,
  "platform-console": ShieldCheck,
};

export interface LegalEntityOption {
  id: string;
  name: string;
  code: string;
  ptState: string;
}

interface AppShellProps {
  session: AuthenticatedSession;
  legalEntities: LegalEntityOption[];
  unreadCount?: number;
  children: React.ReactNode;
}

export function AppShell({
  session,
  legalEntities,
  unreadCount = 0,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [commandOpen, setCommandOpen] = React.useState(false);
  const [activeEntityId, setActiveEntityId] = React.useState<string | null>(
    session.activeLegalEntityId ?? legalEntities[0]?.id ?? null
  );

  const navItems = React.useMemo(
    () => filterNavItems(session.permissions, session.roles),
    [session.permissions, session.roles]
  );

  const groupedNav = React.useMemo(() => {
    const groups: Record<NavItem["group"], NavItem[]> = {
      Core: [],
      Workforce: [],
      Talent: [],
      Operations: [],
      Platform: [],
    };
    for (const item of navItems) {
      groups[item.group].push(item);
    }
    return groups;
  }, [navItems]);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const currentNav = navItems.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );
  const activeEntity = legalEntities.find((e) => e.id === activeEntityId);

  async function handleEntitySwitch(entityId: string) {
    setActiveEntityId(entityId);
    await fetch("/api/v1/auth/session", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ legalEntityId: entityId }),
    });
    router.refresh();
  }

  async function handleSignOut() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader className="border-b border-sidebar-border px-3 py-3">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 text-sidebar-foreground"
          >
            <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground text-xs font-semibold tracking-tight">
              VO
            </div>
            <div className="flex flex-col overflow-hidden group-data-[collapsible=icon]:hidden">
              <span className="truncate text-sm font-semibold leading-none">
                VetanOS
              </span>
              <span className="truncate text-xs text-muted-foreground mt-1">
                {session.tenantName}
              </span>
            </div>
          </Link>
        </SidebarHeader>

        <SidebarContent>
          {(Object.keys(groupedNav) as Array<NavItem["group"]>).map(
            (groupName) => {
              const items = groupedNav[groupName];
              if (items.length === 0) return null;
              return (
                <SidebarGroup key={groupName}>
                  <SidebarGroupLabel>{groupName}</SidebarGroupLabel>
                  <SidebarGroupContent>
                    <SidebarMenu>
                      {items.map((item) => {
                        const Icon = NAV_ICONS[item.id] ?? FolderKanban;
                        const isActive =
                          pathname === item.href ||
                          pathname.startsWith(`${item.href}/`);
                        return (
                          <SidebarMenuItem key={item.id}>
                            <SidebarMenuButton
                              isActive={isActive}
                              tooltip={item.label}
                              render={<Link href={item.href} />}
                            >
                              <Icon />
                              <span>{item.label}</span>
                            </SidebarMenuButton>
                          </SidebarMenuItem>
                        );
                      })}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </SidebarGroup>
              );
            }
          )}
        </SidebarContent>

        <SidebarFooter className="border-t border-sidebar-border p-2">
          <div className="flex items-center gap-2 px-1 py-1 group-data-[collapsible=icon]:justify-center">
            <Avatar className="size-7">
              <AvatarFallback className="text-xs">
                {getInitials(session.name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col overflow-hidden group-data-[collapsible=icon]:hidden">
              <span className="truncate text-xs font-medium">{session.name}</span>
              <span className="truncate text-[11px] text-muted-foreground">
                {session.roles[0]?.replaceAll("_", " ") ?? "Employee"}
              </span>
            </div>
          </div>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <SidebarInset>
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80">
          <div className="flex items-center gap-2 min-w-0">
            <SidebarTrigger aria-label="Toggle navigation sidebar" />
            <Separator orientation="vertical" className="h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden sm:inline-flex">
                  <BreadcrumbLink render={<Link href="/dashboard" />}>
                    {session.tenantName}
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden sm:inline-flex" />
                <BreadcrumbItem>
                  <BreadcrumbPage>{currentNav?.label ?? "Overview"}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="hidden md:inline-flex gap-2 text-muted-foreground"
              onClick={() => setCommandOpen(true)}
            >
              <Search data-icon="inline-start" />
              <span>Search or jump...</span>
              <kbd className="pointer-events-none inline-flex h-5 items-center gap-0.5 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                <CommandIcon className="size-2.5" />K
              </kbd>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label="Open command search"
              onClick={() => setCommandOpen(true)}
            >
              <Search />
            </Button>

            {legalEntities.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button variant="outline" size="sm" className="hidden lg:inline-flex" />
                  }
                >
                  <Building2 data-icon="inline-start" />
                  <span className="max-w-36 truncate">
                    {activeEntity?.code ?? "All Entities"}
                  </span>
                  <ChevronDown data-icon="inline-end" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>Legal Entity Context</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {legalEntities.map((entity) => (
                      <DropdownMenuItem
                        key={entity.id}
                        onClick={() => handleEntitySwitch(entity.id)}
                      >
                        <div className="flex flex-col">
                          <span className="text-xs font-medium">{entity.name}</span>
                          <span className="text-[11px] text-muted-foreground">
                            {entity.code} · PT State: {entity.ptState}
                          </span>
                        </div>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            <Button
              variant="ghost"
              size="icon"
              aria-label="Notifications"
              render={<Link href="/dashboard#notifications" />}
            >
              <div className="relative">
                <Bell className="size-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex size-2 rounded-full bg-primary" />
                )}
              </div>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              aria-label="HR Help & Documentation"
              render={<Link href="/helpdesk" />}
            >
              <HelpCircle />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              aria-label={
                theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
              }
              onClick={toggleTheme}
            >
              {theme === "dark" ? <Sun /> : <Moon />}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-2 pl-1.5 pr-2"
                    aria-label="User profile menu"
                  />
                }
              >
                <Avatar className="size-6">
                  <AvatarFallback className="text-[11px]">
                    {getInitials(session.name)}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden sm:inline max-w-28 truncate text-xs font-medium">
                  {session.name}
                </span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-semibold">{session.name}</span>
                      <span className="text-[11px] font-normal text-muted-foreground">
                        {session.email}
                      </span>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {session.roles.map((r) => (
                          <Badge key={r} variant="secondary" className="text-[10px]">
                            {r.replaceAll("_", " ")}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem render={<Link href="/workspace" />}>
                    My Workspace
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleSignOut}>
                    <LogOut className="size-3.5 mr-2" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6">{children}</main>
      </SidebarInset>

      <CommandDialog open={commandOpen} onOpenChange={setCommandOpen}>
        <CommandInput placeholder="Search modules, employees, or actions..." />
        <CommandList>
          <CommandEmpty>No matching module found.</CommandEmpty>
          <CommandGroup heading="Navigation">
            {navItems.map((item) => {
              const Icon = NAV_ICONS[item.id] ?? FolderKanban;
              return (
                <CommandItem
                  key={item.id}
                  onSelect={() => {
                    setCommandOpen(false);
                    router.push(item.href);
                  }}
                >
                  <Icon className="mr-2 size-4" />
                  <span>{item.label}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </SidebarProvider>
  );
}
