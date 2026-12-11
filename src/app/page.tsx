import { redirect } from "next/navigation";
import { getSession } from "@/modules/auth/session";
import { VetanOSLanding } from "@/components/marketing/vetanos-landing";

export default async function HomePage() {
  const session = await getSession();
  if (session) redirect("/dashboard");
  return <VetanOSLanding />;
}
