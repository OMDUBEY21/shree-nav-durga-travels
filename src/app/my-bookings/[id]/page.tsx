import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { mapBookingToListItem } from "@/lib/bookingMapper";
import { listPartyMasters } from "@/app/actions/partyMaster";
import { SiteHeader } from "@/components/SiteHeader";
import { OfficeFooter } from "@/components/OfficeFooter";
import { BookingDetailView } from "@/components/mybookings/BookingDetailView";

export const dynamic = "force-dynamic";

export default async function MyBookingDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const { id } = await params;
  const { mode } = await searchParams;

  const [booking, parties] = await Promise.all([
    prisma.booking.findUnique({ where: { id }, include: { passengers: true } }),
    listPartyMasters(),
  ]);

  if (!booking) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-page-bg">
      <SiteHeader active="My Bookings" />

      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
        <BookingDetailView
          booking={mapBookingToListItem(booking)}
          parties={parties}
          forceReadOnly={mode === "view"}
        />
      </div>

      <OfficeFooter />
    </main>
  );
}
