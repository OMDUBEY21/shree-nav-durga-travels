/** A passenger counts as a child when their age falls in 5–11 inclusive. */
export function isAgeInChildRange(rawAge: string): boolean {
  if (rawAge === "") return false;
  const age = Number(rawAge);
  return !Number.isNaN(age) && age >= 5 && age <= 11;
}

/**
 * Shared column proportions for the Passenger Details table, applied
 * identically to the header row and each passenger row so they stay aligned.
 * Sr.No 5% / Name 18% / Gender 13% / Age 9% / Child 8% / Birth Opt 11% /
 * Choice 14% / Other Details 16% / Action 6%, each with a usability min-width.
 */
export const passengerTableGridCols =
  "md:grid-cols-[minmax(40px,5%)_minmax(180px,18%)_minmax(130px,13%)_minmax(80px,9%)_minmax(60px,8%)_minmax(110px,11%)_minmax(140px,14%)_minmax(150px,16%)_minmax(56px,6%)]";
