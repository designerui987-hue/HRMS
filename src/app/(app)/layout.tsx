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

  const [legalEntities, unreadCount] = await Promise.all([
    db.legalEntity.findMany({
      where: { tenantId: session.tenantId },
      select: { id: true, name: true, code: true, ptState: true },
      orderBy: { name: "asc" },
    }),
    db.notification.count({
      where: {
        tenantId: session.tenantId,
        userId: session.userId,
        isRead: false,
      },
    }),
  ]);

  return (
    <AppShell
      session={session}
      legalEntities={legalEntities}
      unreadCount={unreadCount}
    >
      {children}
    </AppShell>
  );
}
