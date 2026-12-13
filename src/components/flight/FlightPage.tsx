import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { FlightHero } from "@/components/flight/FlightHero";
import { OfficeFooter } from "@/components/OfficeFooter";
import { SiteHeader } from "@/components/SiteHeader";
import type { FlightNavKey } from "@/components/nav/flightNav";
import { canUseFlight } from "@/lib/flight/access";

/** Redirects to the login page if the flight section requires it. The proxy checks too. */
export async function requireStaff(returnTo: string) {
  if (!(await canUseFlight())) redirect(`/admin/login?next=${encodeURIComponent(returnTo)}`);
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
        <SiteHeader active={active} />
      </div>
      <FlightHero title={title} subtitle={subtitle} />
      <div className="px-3 py-5 sm:px-6 print:p-0">{children}</div>
      <div className="print:hidden">
        <OfficeFooter />
      </div>
    </main>
  );
}
