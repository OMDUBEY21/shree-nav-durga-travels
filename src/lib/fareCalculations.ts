export type FareCalculationInput = {
  passengers: { isChild?: boolean }[] | undefined;
  farePerAdultPax?: unknown;
  farePerChildPax?: unknown;
  serviceChargePerPax?: unknown;
};

export type FareTotals = {
  adultCount: number;
  childCount: number;
  fairsAdult: number;
  faresChild: number;
  calculativeAmt: number;
  totalTentativeAmt: number;
};

function toAmount(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

/** Single source of truth for Fare Details' derived values — used by both the
 * live form UI and the printed Order Form so they can never drift apart. */
export function computeFareTotals(data: FareCalculationInput): FareTotals {
  const passengers = data.passengers ?? [];
  const adultCount = passengers.filter((p) => !p?.isChild).length;
  const childCount = passengers.filter((p) => !!p?.isChild).length;
  const fairsAdult = toAmount(data.farePerAdultPax) * adultCount;
  const faresChild = toAmount(data.farePerChildPax) * childCount;
  const calculativeAmt = toAmount(data.serviceChargePerPax) * (adultCount + childCount);
  const totalTentativeAmt = fairsAdult + faresChild + calculativeAmt;
  return { adultCount, childCount, fairsAdult, faresChild, calculativeAmt, totalTentativeAmt };
}

export function formatAmt(n: number): string {
  return `₹${n.toFixed(2)}`;
}
