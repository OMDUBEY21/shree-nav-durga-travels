import { prisma } from "@/lib/prisma";
import { logout } from "@/app/actions/auth";
import { BookingsTable, type BookingListItem } from "@/components/admin/BookingsTable";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const bookings = await prisma.booking.findMany({
    orderBy: { submittedAt: "desc" },
    include: { passengers: true },
  });

  const items: BookingListItem[] = bookings.map((b) => ({
    id: b.id,
    orderNo: b.orderNo,
    bookingDate: b.bookingDate.toISOString(),
    advance: b.advance ? b.advance.toString() : null,

    outTrainNoName: b.outTrainNoName,
    outDateOfJourney: b.outDateOfJourney.toISOString(),
    outClass: b.outClass,
    outBerths: b.outBerths,
    outStationFrom: b.outStationFrom,
    outStationTo: b.outStationTo,
    outBoardingAt: b.outBoardingAt,
    outReservationUpto: b.outReservationUpto,

    hasReturn: b.hasReturn,
    retTrainNoName: b.retTrainNoName,
    retDateOfJourney: b.retDateOfJourney ? b.retDateOfJourney.toISOString() : null,
    retClass: b.retClass,
    retStationFrom: b.retStationFrom,
    retStationTo: b.retStationTo,
    retBoardingAt: b.retBoardingAt,

    applicantName: b.applicantName,
    applicantAddress: b.applicantAddress,
    applicantMobile: b.applicantMobile,

    consentName: b.consentName,
    submittedAt: b.submittedAt.toISOString(),

    passengers: b.passengers.map((p) => ({
      id: p.id,
      name: p.name,
      age: p.age,
      gender: p.gender,
    })),
  }));

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="bg-orange-700 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-lg font-bold">Shree Nav Durga Travels — Admin</h1>
            <p className="text-sm text-orange-100">{items.length} total bookings</p>
          </div>
          <form action={logout}>
            <button
              type="submit"
              className="rounded-md border border-orange-300 px-3 py-1.5 text-sm font-medium text-white hover:bg-orange-800 focus:outline-none focus:ring-2 focus:ring-white"
            >
              Log out
            </button>
          </form>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <BookingsTable bookings={items} />
      </div>
    </main>
  );
}
