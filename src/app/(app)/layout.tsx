import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/modules/auth/session";
import { AppShell } from "@/components/layout/app-shell";

export default async function AuthenticatedAppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const [legalEntities, notifications] = await Promise.all([
    db.legalEntity.findMany({
      where: { tenantId: session.tenantId },
      select: { id: true, name: true, code: true, ptState: true },
      orderBy: { name: "asc" },
    }),
    db.notification.findMany({
      where: {
        tenantId: session.tenantId,
        userId: session.userId,
      },
      select: {
        id: true,
        title: true,
        body: true,
        category: true,
        actionUrl: true,
        isRead: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <AppShell
      session={session}
      legalEntities={legalEntities}
      unreadCount={unreadCount}
      notifications={notifications.map((n) => ({
        ...n,
        createdAt: n.createdAt.toISOString(),
      }))}
    >
      {children}
    </AppShell>
  );
}
