import { prisma } from "@/lib/prisma";
import { mapBookingToListItem } from "@/lib/bookingMapper";
import { LogoutButton } from "@/components/LogoutButton";
import { BookingsTable } from "@/components/admin/BookingsTable";
import { SiteHeader } from "@/components/SiteHeader";
import { OfficeFooter } from "@/components/OfficeFooter";
import { TrainIcon, TrainScene } from "@/components/icons";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const bookings = await prisma.booking.findMany({
    orderBy: { submittedAt: "desc" },
    include: { passengers: true },
  });

  const items = bookings.map(mapBookingToListItem);

  return (
    <main className="min-h-screen bg-slate-50">
      <SiteHeader active="Admin" />

      <div className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-r from-blue-50 via-sky-50 to-blue-100">
        <TrainScene className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-1/2 text-blue-800 sm:block" />
        <div className="relative mx-auto flex max-w-[1400px] flex-col gap-4 px-5 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <p className="mb-1 -rotate-1 text-sm font-medium italic text-blue-700">
              Travel Together
              <br />A Better Tomorrow
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Admin Panel
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              View and manage all train ticket bookings.
            </p>
            <LogoutButton />
          </div>
        </div>
      </div>

      <div className="px-4 py-6 sm:px-6 lg:px-8">
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-2 border-b border-blue-100 bg-blue-50 px-5 py-4 sm:px-8">
            <TrainIcon className="h-5 w-5 text-blue-700" />
            <h2 className="text-lg font-semibold text-slate-900">All Bookings</h2>
          </div>
          <div className="p-5 sm:p-8">
            <BookingsTable bookings={items} />
          </div>
        </section>
      </div>

      <OfficeFooter />
    </main>
  );
}
