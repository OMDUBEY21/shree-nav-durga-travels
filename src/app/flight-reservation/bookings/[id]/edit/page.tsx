import { notFound } from "next/navigation";
import { listPartyMasters } from "@/app/actions/partyMaster";
import { FlightOrderForm } from "@/components/flight/FlightOrderForm";
import { FlightPage, requireStaff } from "@/components/flight/FlightPage";
import { toFormValues } from "@/lib/flight/data";
import { getCountryNames, getFlightLookups, getKnownAirlines } from "@/lib/flight/queries";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function FlightOrderEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = await params;
  await requireStaff("/flight-reservation/bookings");
  const id = /^\d{1,9}$/.test(rawId) ? Number(rawId) : 0;
  const order = id ? await prisma.flightOrder.findUnique({ where: { id }, include: { passengers: true } }) : null;
  if (!order) notFound();

  const [lookups, airlines, parties] = await Promise.all([getFlightLookups(), getKnownAirlines(), listPartyMasters()]);

  return (
    <FlightPage active="Flight Bookings" title={`Edit Flight Order #${order.id}`} subtitle="Change the order and save.">
      <FlightOrderForm
        lookups={lookups}
        airlines={airlines}
        countries={getCountryNames()}
        parties={parties.map((p) => p.partyName)}
        orderId={order.id}
        initialValues={toFormValues(order)}
      />
    </FlightPage>
  );
}
