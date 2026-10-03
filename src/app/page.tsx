import { listPartyMasters } from "@/app/actions/partyMaster";
import { BookingForm } from "@/components/BookingForm";
import { SiteHeader } from "@/components/SiteHeader";
import { OfficeFooter } from "@/components/OfficeFooter";
import { TrainScene } from "@/components/icons";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const parties = await listPartyMasters();

  return (
    <main className="flex-1 bg-page-bg">
      <SiteHeader />

      <div className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-r from-blue-50 via-sky-50 to-blue-100">
        <TrainScene className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-1/2 text-blue-800 sm:block" />
        <div className="relative mx-auto flex max-w-[1400px] flex-col gap-4 px-5 py-7 sm:px-6 lg:px-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-label-blue sm:text-3xl">
              Reservation Order Form
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Fill in the details below to book your train tickets.
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1400px] px-5 py-6 sm:px-6 lg:px-8">
        <BookingForm initialParties={parties} />
      </div>

      <OfficeFooter />
    </main>
  );
}
