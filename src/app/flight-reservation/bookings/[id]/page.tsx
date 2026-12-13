import Link from "next/link";
import { notFound } from "next/navigation";
import { FlightOrderActions } from "@/components/flight/FlightOrderActions";
import { FlightOrderDetails } from "@/components/flight/FlightOrderDetails";
import { FlightPage, requireStaff } from "@/components/flight/FlightPage";
import { toFormValues } from "@/lib/flight/data";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function FlightOrderViewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ print?: string }>;
}) {
  const { id: rawId } = await params;
  await requireStaff("/flight-reservation/bookings");
  const id = /^\d{1,9}$/.test(rawId) ? Number(rawId) : 0;
  const order = id ? await prisma.flightOrder.findUnique({ where: { id }, include: { passengers: true } }) : null;
  if (!order) notFound();

  return (
    <FlightPage active="Flight Bookings" title={`Flight Order #${order.id}`} subtitle={`${order.airline} · ${order.sector}`}>
      <div className="print-area space-y-4 print:space-y-2">
        <div className="hidden print:block">
          <p className="text-lg font-bold">Shree Nav Durga Travels</p>
          <p className="text-sm">Flight Order #{order.id}</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link href="/flight-reservation/bookings" className="text-sm font-semibold text-blue-700 hover:underline">
            ← Back to Flight Bookings
          </Link>
          <FlightOrderActions id={order.id} autoPrint={(await searchParams).print === "1"} />
        </div>
        <FlightOrderDetails id={order.id} sector={order.sector} order={toFormValues(order)} />
      </div>
    </FlightPage>
  );
}
