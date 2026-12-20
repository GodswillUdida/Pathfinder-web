export const LEVEL_OPTIONS = [
  { value: "BEGINNER", label: "Beginner" },
  { value: "INTERMEDIATE", label: "Intermediate" },
  { value: "ADVANCED", label: "Advanced" },
  { value: "PROFESSIONAL", label: "Professional" },
] as const;

export type LevelValue = (typeof LEVEL_OPTIONS)[number]["value"];

export function isLevelValue(value: string): value is LevelValue {
  return LEVEL_OPTIONS.some((option) => option.value === value);
}

export function levelLabel(level: string) {
  const known = LEVEL_OPTIONS.find((option) => option.value === level);
  if (known) return known.label;
  const lower = level.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

/** Display only. The backend-created order is always authoritative for totals. */
export function formatPrice(amount: string | number, currency: string) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return "—";
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
    }).format(value);
  } catch {
    // Unknown currency code from the API: degrade instead of crashing the page.
    return `${currency} ${value.toLocaleString("en-NG")}`;
  }
}

/** How long the course content takes to complete. Not the same as access duration. */
export function formatLearningDuration(seconds: number) {
  if (!seconds || seconds <= 0) return null;
  const totalMinutes = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} min of content`;
  if (minutes === 0) return `${hours} hr of content`;
  return `${hours} hr ${minutes} min of content`;
}

/** How long a purchased pricing option grants access. `null` means lifetime. */
export function formatAccessDuration(days: number | null) {
  if (days === null) return "Lifetime access";
  if (days === 1) return "1 day of access";
  if (days < 30) return `${days} days of access`;
  if (days % 365 === 0) {
    const years = days / 365;
    return `${years} year${years === 1 ? "" : "s"} of access`;
  }
  if (days % 30 === 0) {
    const months = days / 30;
    return `${months} month${months === 1 ? "" : "s"} of access`;
  }
  return `${days} days of access`;
}

type Priced = { price: string | number; isFree: boolean };

/** Cheapest first; free options lead. Returns a new array. */
export function sortPricings<T extends Priced>(pricings: readonly T[]): T[] {
  const cost = (item: T) => {
    if (item.isFree) return 0;
    const value = Number(item.price);
    return Number.isFinite(value) && value >= 0 ? value : Number.POSITIVE_INFINITY;
  };
  return [...pricings].sort((a, b) => cost(a) - cost(b));
}