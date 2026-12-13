import { findPaxRecords } from "@/app/actions/flight";
import { FlightPage, requireStaff } from "@/components/flight/FlightPage";
import { PaxRegister } from "@/components/flight/PaxRegister";
import { FlightTabs } from "@/components/nav/ReservationTabs";

export const dynamic = "force-dynamic";

export default async function PaxDetailsPage() {
  await requireStaff("/flight-reservation/pax-details");
  const result = await findPaxRecords("");

  return (
    <FlightPage active="Flight Order Form" title="Pax Details" subtitle="Saved passengers you can reuse on flight orders.">
      <div className="mb-4 flex sm:justify-end">
        <FlightTabs />
      </div>
      <PaxRegister initialRecords={result.success ? result.records : []} />
    </FlightPage>
  );
}
