import Link from "next/link";
import { FlightBookingsView } from "@/components/flight/FlightBookingsView";
import { FlightPage, requireStaff } from "@/components/flight/FlightPage";
import { Section } from "@/components/FormField";
import { DocumentIcon } from "@/components/icons";
import { FlightTabs } from "@/components/nav/ReservationTabs";
import { toListItem } from "@/lib/flight/data";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const VIEWS = [
  { view: "bookings", label: "Bookings", href: "/flight-reservation/bookings" },
  { view: "ledger", label: "Booking Ledger", href: "/flight-reservation/bookings?view=ledger" },
] as const;

export default async function FlightBookingsPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  await requireStaff("/flight-reservation/bookings");
  const view = (await searchParams).view === "ledger" ? "ledger" : "bookings";
  const orders = await prisma.flightOrder.findMany({ include: { passengers: true }, orderBy: { id: "desc" } });

  return (
    <FlightPage active="Flight Bookings" title="Flight Bookings" subtitle="Search, view and manage flight orders and the booking ledger.">
      <Section
        title={view === "ledger" ? "Flight Booking Ledger" : "Flight Orders"}
        icon={<DocumentIcon className="h-5 w-5" />}
        action={<FlightTabs active="Flight Bookings" />}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Booking views" className="inline-flex rounded-lg border border-border-blue p-1">
            {VIEWS.map((v) => (
              <Link
                key={v.view}
                href={v.href}
                aria-current={v.view === view ? "page" : undefined}
                className={`rounded-md px-4 py-1.5 text-sm font-semibold ${v.view === view ? "bg-blue-700 text-white" : "text-label-blue hover:bg-blue-50"}`}
              >
                {v.label}
              </Link>
            ))}
          </nav>
          <Link href="/flight-reservation/pax-details" className="text-sm font-semibold text-blue-700 hover:underline">
            Pax Details register
          </Link>
        </div>
        <FlightBookingsView key={view} view={view} orders={orders.map(toListItem)} />
      </Section>
    </FlightPage>
  );
}
