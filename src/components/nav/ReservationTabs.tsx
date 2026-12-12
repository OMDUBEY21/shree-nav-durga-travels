import Link from "next/link";
import { RESERVATION_NAV, type ReservationNavKey } from "@/components/nav/reservationNav";

const tabClass =
  "flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2.5 text-sm font-semibold sm:flex-none sm:px-5";

export function ReservationTabs({ active }: { active: ReservationNavKey }) {
  return (
    <nav aria-label="Train reservation" className="flex w-full flex-wrap gap-2 sm:w-auto sm:gap-4">
      {RESERVATION_NAV.map(({ label, href, Icon }) => {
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
