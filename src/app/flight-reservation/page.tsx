import { listPartyMasters } from "@/app/actions/partyMaster";
import { FlightOrderForm } from "@/components/flight/FlightOrderForm";
import { FlightPage, requireStaff } from "@/components/flight/FlightPage";
import { getCountryNames, getFlightLookups, getKnownAirlines, getNextOrderIdPreview } from "@/lib/flight/queries";

export const dynamic = "force-dynamic";

export default async function FlightOrderPage() {
  await requireStaff("/flight-reservation");
  const [lookups, airlines, parties, nextId] = await Promise.all([
    getFlightLookups(),
    getKnownAirlines(),
    listPartyMasters(),
    getNextOrderIdPreview(),
  ]);

  return (
    <FlightPage active="Flight Order Form" title="Flight Reservation Order Form" subtitle="Manage flight bookings, passengers and payments in one place.">
      <FlightOrderForm
        lookups={lookups}
        airlines={airlines}
        countries={getCountryNames()}
        parties={parties.map((p) => p.partyName)}
        nextId={nextId}
      />
    </FlightPage>
  );
}
