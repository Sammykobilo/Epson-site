import type { Metadata } from "next";
import { AdminDashboard } from "@/components/admin-dashboard";
import { AdminLogin } from "@/components/admin-login";
import { isAdmin } from "@/lib/admin-auth";

export const metadata: Metadata = { title: "Admin Dashboard", robots: { index: false, follow: false } };

export default async function AdminPage() {
  const authenticated = await isAdmin();
  return <div className="page-shell admin-shell"><section className="section"><div className="container">{authenticated ? <AdminDashboard /> : <AdminLogin />}</div></section></div>;
}
