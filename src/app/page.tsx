import { getNewOrderNo } from "@/app/actions/booking";
import { BookingForm } from "@/components/BookingForm";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const orderNo = await getNewOrderNo();

  return (
    <main className="flex-1">
      <header className="bg-orange-700 text-white">
        <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
          <h1 className="text-2xl font-bold tracking-tight">श्री नव दुर्गा ट्रेवल्स</h1>
          <p className="text-orange-100">Shree Nav Durga Travels</p>
          <p className="text-sm text-orange-100 mt-1">
            Turbhe &amp; Kalamboli, Navi Mumbai — Reservation Order Form
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
        <BookingForm initialOrderNo={orderNo} />
      </div>

      <footer className="mx-auto max-w-3xl px-4 pb-8 text-center text-xs text-slate-400 sm:px-6">
        Tickets are booked subject to availability. Retain your order number for reference.
      </footer>
    </main>
  );
}
