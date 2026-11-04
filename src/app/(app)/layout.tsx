import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const headersList = await headers();
  const userId = headersList.get("x-user-id");

  if (!userId) {
    redirect("/login");
  }

  const userLabel =
    headersList.get("x-user-name") || headersList.get("x-user-email") || "Usuario";

  return <AppShell userLabel={userLabel}>{children}</AppShell>;
}
