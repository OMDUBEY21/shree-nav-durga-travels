import Link from "next/link";
import { TrainIcon, PhoneIcon, LogoutIcon } from "@/components/icons";
import { ThemeToggle } from "@/components/ThemeToggle";
import { NavMenu } from "@/components/nav/NavMenu";
import type { ReservationNavKey } from "@/components/nav/reservationNav";
import type { FlightNavKey } from "@/components/nav/flightNav";

type NavKey = ReservationNavKey | FlightNavKey | "Admin" | "Contact";

const navItems: { label: "Admin" | "Contact"; href: string | null }[] = [
  { label: "Admin", href: "/admin" },
  { label: "Contact", href: null },
];

function NavLink({
  label,
  href,
  isActive,
}: {
  label: string;
  href: string | null;
  isActive: boolean;
}) {
  if (isActive) {
    return (
      <span aria-current="page" className="border-b-2 border-white pb-1 font-medium text-white">
        {label}
      </span>
    );
  }
  if (href) {
    return (
      <Link href={href} className="pb-1 text-blue-100 hover:text-white">
        {label}
      </Link>
    );
  }
  return (
    <span title="Coming soon" className="pb-1 text-blue-200/70">
      {label}
    </span>
  );
}

export function SiteHeader({
  active = "Reservation Order Form",
  onLogout,
}: {
  active?: NavKey;
  onLogout?: () => Promise<void>;
}) {
  return (
    <header className="bg-gradient-to-r from-navy-deep to-navy text-white">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10">
            <TrainIcon className="h-5 w-5" />
          </span>
          <div>
            <p className="text-base font-bold leading-tight sm:text-lg">
              Shree Nav Durga Travels
            </p>
            <p className="text-xs text-blue-200">Your Journey, Our Commitment</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:gap-x-6">
          <nav aria-label="Primary" className="flex flex-wrap items-center gap-3 text-sm sm:gap-6">
            <NavMenu menu="train" active={active} />
            <NavMenu menu="flight" active={active} />
            {navItems.map((item) => (
              <NavLink key={item.label} {...item} isActive={item.label === active} />
            ))}
          </nav>

          <a
            href="tel:+919987565591"
            aria-label="Call +91 9987565591"
            className="flex h-9 items-center gap-2 rounded-md bg-white/10 px-3 text-sm font-medium hover:bg-white/20"
          >
            <PhoneIcon className="h-4 w-4" />
            <span className="hidden sm:inline">+91 9987565591</span>
          </a>

          {onLogout && (
            <form action={onLogout}>
              <button
                type="submit"
                className="flex items-center gap-2 rounded-md border border-blue-300/40 px-3 py-1.5 text-sm font-medium text-white hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white"
              >
                <LogoutIcon className="h-4 w-4" />
                Log out
              </button>
            </form>
          )}

          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
