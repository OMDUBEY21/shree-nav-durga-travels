import { listPartyMasters } from "@/app/actions/partyMaster";
import { BookingForm } from "@/components/BookingForm";
import { SiteHeader } from "@/components/SiteHeader";
import { OfficeFooter } from "@/components/OfficeFooter";
import { ReservationHero } from "@/components/ReservationHero";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const parties = await listPartyMasters();

  return (
    <main className="flex-1 bg-page-bg">
      <SiteHeader />

      <ReservationHero />

      <div className="px-3 py-5 sm:px-6">
        <BookingForm initialParties={parties} />
      </div>

      <OfficeFooter />
    </main>
  );
}
