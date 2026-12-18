export type WinterSchedule = {
  enabled: boolean;
  start: string;
  end: string;
};

export const defaultWinterSchedule: WinterSchedule = {
  enabled: true,
  start: "12-01",
  end: "02-29",
};

function validMonthDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`2024-${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(5, 10) === value;
}

export function validWinterSchedule(value: unknown): value is WinterSchedule {
  if (!value || typeof value !== "object") return false;
  const schedule = value as Partial<WinterSchedule>;
  return typeof schedule.enabled === "boolean" && validMonthDay(schedule.start) && validMonthDay(schedule.end);
}

export function winterScheduleActive(schedule: WinterSchedule, date = new Date()) {
  if (!schedule.enabled) return false;
  const today = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    month: "2-digit",
    day: "2-digit",
  }).format(date).replace("/", "-");
  return schedule.start <= schedule.end
    ? today >= schedule.start && today <= schedule.end
    : today >= schedule.start || today <= schedule.end;
}
