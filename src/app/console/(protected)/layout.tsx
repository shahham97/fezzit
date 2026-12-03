import { requireAdmin } from "@/lib/auth";
import { siteUrl } from "@/lib/hosts";
import AdminShell from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <AdminShell admin={admin} publicSiteUrl={siteUrl()}>
      {children}
    </AdminShell>
  );
}
