/** Money is handled in whole paise so that no floating-point error can creep in. */
export const MONEY_PATTERN = /^\d{1,10}(\.\d{1,2})?$/;

export function toPaise(value: string | null | undefined): number {
  const text = (value ?? "").trim();
  if (!MONEY_PATTERN.test(text)) return 0;
  const [rupees, paise = ""] = text.split(".");
  return Number(rupees) * 100 + Number(paise.padEnd(2, "0"));
}

export function fromPaise(paise: number): string {
  const sign = paise < 0 ? "-" : "";
  const abs = Math.abs(paise);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

/** The one calculation defined in Access: [Due Amt] = [Fare1] - [Advance]. */
export function computeDueAmount(fare1: string, advance: string): string {
  return fromPaise(toPaise(fare1) - toPaise(advance));
}

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

export function formatInr(value: string): string {
  return inr.format(Number(value || 0));
}
