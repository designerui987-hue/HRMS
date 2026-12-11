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
  Check,
  CheckCircle2,
  ChevronDown,
  Command as CommandIcon,
  FileText,
  FolderKanban,
  GitBranch,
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
import { formatIndianDateTime, getInitials } from "@/lib/format";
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
  CommandSeparator,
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

export interface ShellNotification {
  id: string;
  title: string;
  body: string;
  category: string;
  actionUrl: string | null;
  isRead: boolean;
  createdAt: string;
}

interface AppShellProps {
  session: AuthenticatedSession;
  legalEntities: LegalEntityOption[];
  unreadCount?: number;
  notifications?: ShellNotification[];
  children: React.ReactNode;
}

export function AppShell({
  session,
  legalEntities,
  unreadCount = 0,
  notifications = [],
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

  async function handleMarkNotificationsRead(notificationId?: string) {
    await fetch("/api/v1/notifications/read", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(notificationId ? { notificationId } : {}),
    });
    router.refresh();
  }

  async function handleSignOut() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <SidebarProvider className="atlas-app-shell">
      <Sidebar collapsible="icon" className="atlas-sidebar border-r border-sidebar-border/80">
        <SidebarHeader className="border-b border-sidebar-border/80 bg-sidebar px-3 py-4">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          >
            <div className="atlas-brand-mark flex size-8 shrink-0 items-center justify-center" aria-hidden="true">
              <svg viewBox="0 0 32 32" fill="none" className="size-6">
                <path d="M6 25.5V6.5h19" stroke="currentColor" strokeWidth="1.8" />
                <path d="M6 25.5A19 19 0 0 0 25 6.5" stroke="currentColor" strokeWidth="1.8" />
                <path d="M11 25.5A14 14 0 0 0 25 11.5" stroke="currentColor" strokeWidth="1.8" />
              </svg>
            </div>
            <div className="flex flex-col overflow-hidden group-data-[collapsible=icon]:hidden">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-semibold leading-none tracking-tight">
                  VetanOS
                </span>
                <span className="rounded bg-muted px-1 py-0.5 text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
                  HRMS
                </span>
              </div>
              <span className="truncate text-[11px] text-muted-foreground mt-1">
                {session.tenantName}
              </span>
            </div>
          </Link>
        </SidebarHeader>

        <SidebarContent className="gap-1 py-2">
          {(Object.keys(groupedNav) as Array<NavItem["group"]>).map(
            (groupName) => {
              const items = groupedNav[groupName];
              if (items.length === 0) return null;
              return (
                <SidebarGroup key={groupName} className="py-1">
                  <SidebarGroupLabel className="text-[11px] font-medium tracking-wider text-muted-foreground/80">
                    {groupName}
                  </SidebarGroupLabel>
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
                              className="atlas-nav-item h-9 rounded-md text-[13px] transition-colors data-[active=true]:font-semibold data-[active=true]:shadow-sm"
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

        <SidebarFooter className="border-t border-sidebar-border/80 bg-sidebar p-3">
          <div className="flex items-center gap-2.5 px-1.5 py-1 group-data-[collapsible=icon]:justify-center">
            <Avatar className="size-7">
              <AvatarFallback className="text-[11px] font-medium">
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
        <header className="atlas-topbar sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border/80 bg-background/90 px-3 backdrop-blur-xl supports-[backdrop-filter]:bg-background/80 sm:px-5">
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
                  <BreadcrumbPage className="font-medium">
                    {currentNav?.label ?? "Overview"}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              className="hidden md:inline-flex h-8 gap-2 text-xs text-muted-foreground font-normal"
              onClick={() => setCommandOpen(true)}
            >
              <Search data-icon="inline-start" />
              <span>Search or jump...</span>
              <kbd className="pointer-events-none inline-flex h-4 items-center gap-0.5 rounded border bg-muted px-1 font-mono text-[10px] font-medium text-muted-foreground">
                <CommandIcon className="size-2.5" />K
              </kbd>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="md:hidden size-8"
              aria-label="Open command search"
              onClick={() => setCommandOpen(true)}
            >
              <Search />
            </Button>

            {legalEntities.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant="outline"
                      size="sm"
                      className="hidden lg:inline-flex h-8 text-xs font-normal"
                    />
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
                        <div className="flex w-full items-center justify-between gap-2">
                          <div className="flex flex-col">
                            <span className="text-xs font-medium">{entity.name}</span>
                            <span className="text-[11px] text-muted-foreground">
                              {entity.code} · PT: {entity.ptState}
                            </span>
                          </div>
                          {entity.id === activeEntityId && (
                            <Check className="size-3.5 text-primary shrink-0" />
                          )}
                        </div>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label="Notifications"
                  />
                }
              >
                <div className="relative">
                  <Bell className="size-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex size-2 rounded-full bg-primary" />
                  )}
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="flex items-center justify-between gap-2">
                    <span>Notifications</span>
                    <div className="flex items-center gap-1.5">
                      {unreadCount > 0 && (
                        <>
                          <Badge variant="secondary" className="text-[10px]">
                            {unreadCount} unread
                          </Badge>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-5 px-1.5 text-[10px]"
                            onClick={() => handleMarkNotificationsRead()}
                          >
                            Mark all read
                          </Button>
                        </>
                      )}
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {notifications.length === 0 ? (
                    <div className="px-3 py-4 text-center text-xs text-muted-foreground">
                      No recent notifications
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <DropdownMenuItem
                        key={n.id}
                        onClick={() => {
                          if (!n.isRead) {
                            void handleMarkNotificationsRead(n.id);
                          }
                          router.push(n.actionUrl ?? "/dashboard#notifications");
                        }}
                      >
                        <div className="flex w-full flex-col gap-0.5 py-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 text-xs font-medium">
                              {!n.isRead && (
                                <span className="size-1.5 rounded-full bg-primary shrink-0" />
                              )}
                              {n.title}
                            </span>
                            <span className="text-[10px] text-muted-foreground">
                              {n.category}
                            </span>
                          </div>
                          <p className="line-clamp-2 text-[11px] text-muted-foreground">
                            {n.body}
                          </p>
                          <span className="text-[10px] text-muted-foreground/80">
                            {formatIndianDateTime(n.createdAt)}
                          </span>
                        </div>
                      </DropdownMenuItem>
                    ))
                  )}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label="HR Help Desk"
              render={<Link href="/helpdesk" />}
            >
              <HelpCircle />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="size-8"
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
                    className="h-8 gap-2 pl-1.5 pr-2"
                    aria-label="User profile menu"
                  />
                }
              >
                <Avatar className="size-6">
                  <AvatarFallback className="text-[10px] font-medium">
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
                      <div className="mt-1.5 flex flex-wrap gap-1">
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

        <main className="atlas-content mx-auto w-full max-w-[1440px] flex-1 px-4 md:px-7 xl:px-8">
          {children}
        </main>
      </SidebarInset>

      <CommandDialog open={commandOpen} onOpenChange={setCommandOpen}>
        <CommandInput placeholder="Search modules or jump to action..." />
        <CommandList>
          <CommandEmpty>No matching module or action found.</CommandEmpty>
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
          <CommandSeparator />
          <CommandGroup heading="Quick Actions">
            {session.permissions.includes("org:read") && (
              <CommandItem
                onSelect={() => {
                  setCommandOpen(false);
                  router.push("/people/org-chart");
                }}
              >
                <GitBranch className="mr-2 size-4" />
                <span>View Organization Chart</span>
              </CommandItem>
            )}
            <CommandItem
              onSelect={() => {
                setCommandOpen(false);
                toggleTheme();
              }}
            >
              {theme === "dark" ? (
                <Sun className="mr-2 size-4" />
              ) : (
                <Moon className="mr-2 size-4" />
              )}
              <span>Toggle {theme === "dark" ? "Light" : "Dark"} Theme</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </SidebarProvider>
  );
}
