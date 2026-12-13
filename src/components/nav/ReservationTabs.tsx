import Link from "next/link";
import { RESERVATION_NAV, type ReservationNavKey } from "@/components/nav/reservationNav";
import { FLIGHT_NAV, type FlightNavKey } from "@/components/nav/flightNav";

const tabClass =
  "flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2.5 text-sm font-semibold sm:flex-none sm:px-5";

type TabItem = (typeof RESERVATION_NAV | typeof FLIGHT_NAV)[number];

function Tabs({ label: ariaLabel, items, active }: { label: string; items: readonly TabItem[]; active?: string }) {
  return (
    <nav aria-label={ariaLabel} className="flex w-full flex-wrap gap-2 sm:w-auto sm:gap-4">
      {items.map(({ label, href, Icon }) => {
        const content = (
          <>
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </>
        );
        return label === active ? (
          <span key={href} aria-current="page" className={`${tabClass} border-blue-700 bg-blue-700 text-white shadow-sm`}>
            {content}
          </span>
        ) : (
          <Link
            key={href}
            href={href}
            className={`${tabClass} border-border-blue bg-white text-label-blue shadow-sm transition-colors hover:bg-blue-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400`}
          >
            {content}
          </Link>
        );
      })}
    </nav>
  );
}

export function ReservationTabs({ active }: { active: ReservationNavKey }) {
  return <Tabs label="Train reservation" items={RESERVATION_NAV} active={active} />;
}

export function FlightTabs({ active }: { active?: FlightNavKey }) {
  return <Tabs label="Flight reservation" items={FLIGHT_NAV} active={active} />;
}
