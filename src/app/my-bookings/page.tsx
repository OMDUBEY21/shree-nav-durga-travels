import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { mapBookingToListItem } from "@/lib/bookingMapper";
import { listPartyMasters } from "@/app/actions/partyMaster";
import { MyBookingsTable } from "@/components/mybookings/MyBookingsTable";
import { SiteHeader } from "@/components/SiteHeader";
import { OfficeFooter } from "@/components/OfficeFooter";
import { ReservationTabs } from "@/components/nav/ReservationTabs";
import { DocumentIcon, PlusIcon } from "@/components/icons";

export const dynamic = "force-dynamic";

export default async function MyBookingsPage() {
  const [bookings, parties] = await Promise.all([
    prisma.booking.findMany({
      orderBy: { submittedAt: "desc" },
      include: { passengers: true },
    }),
    listPartyMasters(),
  ]);

  const items = bookings.map(mapBookingToListItem);

  return (
    <main className="min-h-screen bg-page-bg">
      <SiteHeader active="My Bookings" />

      <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-4 flex flex-col gap-4 rounded-xl border border-border-blue/70 bg-white px-5 py-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-card-header text-blue-700">
              <DocumentIcon className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-label-blue sm:text-3xl">My Bookings</h1>
              <p className="mt-0.5 text-sm text-slate-600">
                View, edit and manage your train ticket bookings
              </p>
            </div>
          </div>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-800"
          >
            <PlusIcon className="h-4 w-4" />
            New Reservation / Cancellation
          </Link>
        </div>

        <div className="mb-4 flex sm:justify-end">
          <ReservationTabs active="My Bookings" />
        </div>

        <MyBookingsTable bookings={items} parties={parties} />
      </div>

      <OfficeFooter />
    </main>
  );
}
