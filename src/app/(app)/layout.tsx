import { AppShell } from "@/components/layout/AppShell";
import { requireUser } from "@/server/auth/dal";

/**
 * Layout semua halaman setelah login. Sesi diperiksa di server (database),
 * bukan hanya di proxy.
 */
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return <AppShell user={{ name: user.name, email: user.email, role: user.role }}>{children}</AppShell>;
}
