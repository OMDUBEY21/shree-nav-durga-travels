import { LogoutButton } from "@/components/LogoutButton";
import { FLIGHT_LOGIN_REQUIRED } from "@/lib/flight/access";

export function FlightHero({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="relative overflow-hidden border-b border-border-blue/60 bg-gradient-to-r from-blue-50 via-sky-50 to-blue-100 print:hidden">
      <FlightIllustration className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[55%] [mask-image:linear-gradient(to_right,transparent,black_30%)] md:block xl:w-[46%]" />
      <div className="relative flex flex-col items-start justify-center px-4 py-6 sm:px-6 md:min-h-[170px] lg:px-10">
        <h1 className="text-2xl font-bold tracking-tight text-label-blue sm:text-4xl">{title}</h1>
        <p className="mt-1 text-sm text-slate-600 sm:text-base">{subtitle}</p>
        {FLIGHT_LOGIN_REQUIRED && <LogoutButton />}
      </div>
    </div>
  );
}

/** Decorative clouds, hills and airliner. */
function FlightIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 700 200" preserveAspectRatio="xMaxYMax meet" aria-hidden="true" className={className}>
      <path d="M0 200 130 138l70 26 95-58 100 66 75-36 95 40 90-54 45 30v48H0z" fill="#3b82f6" opacity="0.14" />
      <path d="M0 200c80-42 170-30 240-8 70-34 160-28 220-4 70-40 160-34 240-6v18H0z" fill="#3b82f6" opacity="0.18" />
      <g fill="#ffffff" opacity="0.75">
        <path d="M60 88h92c0-13-13-18-24-14-4-20-37-22-43-3-13-7-27 3-25 17z" />
        <path d="M250 48h70c0-10-10-14-18-11-3-15-28-16-33-2-10-5-21 2-19 13z" />
        <path d="M590 196h100c0-14-14-20-26-15-4-22-40-24-47-3-14-8-29 3-27 18z" />
      </g>
      {/* Far wing and tail fin */}
      <path d="M430 92 505 48h22l-42 52z" fill="#1e40af" />
      <path d="M575 84 628 22h30l-22 68z" fill="#1d4ed8" />
      {/* Fuselage */}
      <path
        d="M255 108c6-20 30-31 62-33l260 3 82-12c10-1 15 5 8 11l-60 34c-20 11-52 16-92 17l-200 1c-38 0-64-8-60-21z"
        fill="#f8fafc"
        stroke="#93b4dd"
        strokeWidth="1.5"
      />
      <path d="M262 117c34 9 90 9 190 8 72-1 122-6 150-20l5 6c-28 17-66 23-118 25l-175 2c-30 0-52-8-52-21z" fill="#1d4ed8" />
      {/* Cockpit and windows */}
      <path d="M270 92c8-8 18-11 31-11l-4 13z" fill="#1e3a8a" />
      <g fill="#1e40af">
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
          <rect key={i} x={330 + i * 19} y={90} width="8" height="10" rx="3" />
        ))}
      </g>
      {/* Near wing and engine */}
      <path d="M400 112 505 182h30l-52-72z" fill="#2563eb" />
      <rect x="398" y="128" width="46" height="24" rx="12" fill="#1e3a8a" />
      <ellipse cx="401" cy="140" rx="6" ry="11" fill="#bfdbfe" />
    </svg>
  );
}
