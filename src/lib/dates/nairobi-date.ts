
const TIME_ZONE = "Africa/Nairobi";

/**
 * Returns a date's calendar day in the Nairobi timezone.
 */
export function getNairobiDateParts(date: Date) {
  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid date.");
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
  };
}

/**
 * Converts a Nairobi calendar date to its UTC instant.
 * Nairobi currently observes UTC+03:00.
 */
export function nairobiDateAt(
  year: number,
  month: number,
  day: number,
  endOfDay = false
): Date {
  const date = [
    String(year).padStart(4, "0"),
    String(month).padStart(2, "0"),
    String(day).padStart(2, "0"),
  ].join("-");

  const time = endOfDay
    ? "23:59:59.999"
    : "00:00:00.000";

  return new Date(`${date}T${time}+03:00`);
}

/**
 * Calculates the final instant of the seventh calendar day
 * following an official end date in Africa/Nairobi.
 */
export function getNairobiGracePeriodEnd(
  officialEndDate: Date
): Date {
  const { year, month, day } =
    getNairobiDateParts(officialEndDate);

  const nextDate = new Date(
    Date.UTC(year, month - 1, day + 7)
  );

  return nairobiDateAt(
    nextDate.getUTCFullYear(),
    nextDate.getUTCMonth() + 1,
    nextDate.getUTCDate(),
    true
  );
}

/**
 * Returns true only after the final grace-period instant.
 */
export function isNairobiTransitionEligible(
  gracePeriodEndsAt: Date,
  now = new Date()
): boolean {
  return now.getTime() > gracePeriodEndsAt.getTime();
}
