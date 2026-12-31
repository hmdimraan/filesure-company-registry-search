const EXACT_INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const UTC_DATE_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const ONE_LAKH = 100_000;
const ONE_CRORE = 10_000_000;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function trimTrailingZeros(fixed: string): string {
  return fixed.replace(/\.00$/, "").replace(/(\.\d)0$/, "$1");
}

/**
 * Formats an integer INR amount using the Indian numbering system (e.g., ₹4,67,00,000).
 * Preserves full numeric precision.
 */
export function formatInrExact(amount: number): string {
  if (!Number.isFinite(amount)) {
    throw new RangeError(`Invalid INR amount: ${amount}`);
  }
  return EXACT_INR_FORMATTER.format(amount);
}

/**
 * Formats an INR amount into readable Lakh/Crore notation (e.g., ₹4.67 Cr, ₹40 L)
 * while falling back to exact Indian formatting below ₹1 Lakh.
 */
export function formatInrCompact(amount: number): string {
  if (!Number.isFinite(amount)) {
    throw new RangeError(`Invalid INR amount: ${amount}`);
  }
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";

  if (abs >= ONE_CRORE) {
    const crores = trimTrailingZeros((abs / ONE_CRORE).toFixed(2));
    return `${sign}₹${crores} Cr`;
  }

  if (abs >= ONE_LAKH) {
    const lakhs = trimTrailingZeros((abs / ONE_LAKH).toFixed(2));
    return `${sign}₹${lakhs} L`;
  }

  return formatInrExact(amount);
}

/**
 * Formats an ISO YYYY-MM-DD incorporation date in UTC (e.g., "1992-08-08" -> "08 Aug 1992").
 */
export function formatIncorporatedDate(isoDate: string): string {
  if (!ISO_DATE_PATTERN.test(isoDate)) {
    throw new RangeError(`Invalid ISO date string: "${isoDate}"`);
  }
  const [yearStr, monthStr, dayStr] = isoDate.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new RangeError(`Invalid calendar date: "${isoDate}"`);
  }

  return UTC_DATE_FORMATTER.format(date);
}
