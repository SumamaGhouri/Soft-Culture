// Store hours: 8 AM to 1 PM, Asia/Karachi. Overridable later from dashboard settings.
export type Hours = { open: string; close: string; tz: string; onlineOrdersEnabled: boolean };

export const DEFAULT_HOURS: Hours = {
  open: "08:00",
  close: "13:00",
  tz: process.env.STORE_TIMEZONE ?? "Asia/Karachi",
  onlineOrdersEnabled: true,
};

function minutesNow(tz: string, now: Date): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(now);
  const h = Number(parts.find((p) => p.type === "hour")?.value);
  const m = Number(parts.find((p) => p.type === "minute")?.value);
  return (h % 24) * 60 + m;
}

const toMin = (s: string) => {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
};

export function isOpen(hours: Hours = DEFAULT_HOURS, now = new Date()): boolean {
  if (!hours.onlineOrdersEnabled) return false;
  const n = minutesNow(hours.tz, now);
  return n >= toMin(hours.open) && n < toMin(hours.close);
}
