import { TrainIcon } from "@/components/icons";
import { TrainIllustration } from "@/components/TrainIllustration";

export function ReservationHero() {
  return (
    <div className="relative overflow-hidden border-b border-border-blue/60 bg-gradient-to-r from-blue-50 via-sky-50 to-blue-100">
      <TrainIllustration className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[58%] [mask-image:linear-gradient(to_right,transparent,black_30%)] md:block xl:w-[50%]" />
      <div className="relative flex flex-col items-start justify-center px-4 py-6 sm:px-6 md:min-h-[200px] lg:px-10">
        <p className="mb-2 inline-flex items-center gap-2 rounded-lg border border-border-blue/60 bg-white px-3 py-1.5 text-sm font-semibold text-label-blue shadow-sm">
          <TrainIcon className="h-4 w-4 text-blue-700" />
          Train Reservation
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-label-blue sm:text-4xl">
          Reservation Order Form
        </h1>
        <p className="mt-1 text-sm text-slate-600 sm:text-base">
          Fill in the details below to book your train tickets.
        </p>
      </div>
    </div>
  );
}
