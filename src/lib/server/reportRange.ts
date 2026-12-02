import "server-only";

/** Start of a day in India time (offset days back from today), as ISO. */
export function istDayStart(daysAgo = 0) {
  const now = new Date(Date.now() + 5.5 * 3600_000);
  now.setUTCHours(0, 0, 0, 0);
  return new Date(now.getTime() - daysAgo * 86400_000 - 5.5 * 3600_000).toISOString();
}

/** "2026-12-02" (India date) for an ISO time. */
export function istDate(iso: string) {
  return new Date(new Date(iso).getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
}

export const RANGES = { today: 0, "7d": 6, "30d": 29, "90d": 89 } as const;
export type RangeKey = keyof typeof RANGES;
export const RANGE_LABEL: Record<RangeKey, string> = { today: "Today", "7d": "Last 7 days", "30d": "Last 30 days", "90d": "Last 90 days" };
