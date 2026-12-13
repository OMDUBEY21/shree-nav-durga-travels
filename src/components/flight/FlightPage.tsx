import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { logout } from "@/app/actions/auth";
import { FlightHero } from "@/components/flight/FlightHero";
import { OfficeFooter } from "@/components/OfficeFooter";
import { SiteHeader } from "@/components/SiteHeader";
import type { FlightNavKey } from "@/components/nav/flightNav";
import { isAuthenticated } from "@/lib/auth";

/** Flight records hold passport and ledger data: staff only. The proxy checks too. */
export async function requireStaff(returnTo: string) {
  if (!(await isAuthenticated())) redirect(`/admin/login?next=${encodeURIComponent(returnTo)}`);
}

/** Header, hero and footer shared by the flight pages. */
export function FlightPage({
  active,
  title,
  subtitle,
  children,
}: {
  active: FlightNavKey;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <main className="flex-1 bg-page-bg">
      <div className="print:hidden">
        <SiteHeader active={active} onLogout={logout} />
      </div>
      <FlightHero title={title} subtitle={subtitle} />
      <div className="px-3 py-5 sm:px-6 print:p-0">{children}</div>
      <div className="print:hidden">
        <OfficeFooter />
      </div>
    </main>
  );
}
