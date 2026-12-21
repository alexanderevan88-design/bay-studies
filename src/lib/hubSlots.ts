import type { HubAvailability } from "./hubTypes";
import type { Study } from "./types";

const MONTHS: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

export interface StudySlot {
  id: string;
  label: string;
  dateLabel: string;
  timeLabel: string;
  weekday: number;
  hour: number;
  isoDate: string;
}

function parseClock(raw: string): number | null {
  const m = raw.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  const ap = m[3].toUpperCase();
  if (ap === "PM" && h < 12) h += 12;
  if (ap === "AM" && h === 12) h = 0;
  return h + min / 60;
}

function formatHour(h: number): string {
  const hour = Math.floor(h);
  const min = Math.round((h - hour) * 60);
  const ap = hour >= 12 ? "PM" : "AM";
  const hr = hour % 12 === 0 ? 12 : hour % 12;
  return min ? `${hr}:${String(min).padStart(2, "0")} ${ap}` : `${hr}:00 ${ap}`;
}

function windowHours(text: string): { start: number; end: number } | null {
  const m = text.match(
    /(\d{1,2}(?::\d{2})?\s*(?:AM|PM))\s*[-–to]+\s*(\d{1,2}(?::\d{2})?\s*(?:AM|PM))/i
  );
  if (!m) return null;
  const start = parseClock(m[1]);
  const end = parseClock(m[2]);
  if (start == null || end == null || end <= start) return null;
  return { start, end };
}

function datesFromWhen(when: string, now = new Date()): Date[] {
  const hits: Date[] = [];
  const re =
    /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b/gi;
  for (const m of Array.from(when.matchAll(re))) {
    const month = MONTHS[m[1].toLowerCase().slice(0, 3)];
    const day = Number(m[2]);
    let year = now.getFullYear();
    if (month < now.getMonth() - 6) year += 1;
    hits.push(new Date(year, month, day));
  }
  const dmy = when.matchAll(
    /\b(\d{1,2})-(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)-(20\d{2})\b/gi
  );
  for (const m of Array.from(dmy)) {
    hits.push(new Date(Number(m[3]), MONTHS[m[2].toLowerCase()], Number(m[1])));
  }
  return hits;
}

function iso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function dateLabel(d: Date): string {
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

/** Hourly (or window) slots the user can pick from the study's listed times. */
export function studySlots(study: Study, now = new Date()): StudySlot[] {
  const when = study.when || "";
  const dates = datesFromWhen(when, now);
  const win = windowHours(when) ?? windowHours(study.description || "");
  const slots: StudySlot[] = [];

  const push = (d: Date, hour: number, timeLabel: string) => {
    const date = dateLabel(d);
    slots.push({
      id: `${iso(d)}T${String(Math.floor(hour)).padStart(2, "0")}`,
      label: `${date} · ${timeLabel}`,
      dateLabel: date,
      timeLabel,
      weekday: d.getDay(),
      hour,
      isoDate: iso(d),
    });
  };

  if (dates.length === 0) {
    if (win) {
      slots.push({
        id: "window",
        label: `${formatHour(win.start)} – ${formatHour(win.end)} (date on screener)`,
        dateLabel: "Date on screener",
        timeLabel: `${formatHour(win.start)} – ${formatHour(win.end)}`,
        weekday: -1,
        hour: win.start,
        isoDate: "",
      });
    } else {
      slots.push({
        id: "screener",
        label: when.trim() || "Times listed on the screener",
        dateLabel: "On screener",
        timeLabel: when.trim() || "See screener",
        weekday: -1,
        hour: 12,
        isoDate: "",
      });
    }
    return slots;
  }

  for (const d of dates) {
    if (!win) {
      push(d, 12, "Time on screener");
      continue;
    }
    const span = win.end - win.start;
    if (span <= 2.5) {
      push(d, win.start, `${formatHour(win.start)} – ${formatHour(win.end)}`);
      continue;
    }
    for (let h = win.start; h < win.end; h += 1) {
      const end = Math.min(h + 1, win.end);
      push(d, h, `${formatHour(h)} – ${formatHour(end)}`);
    }
  }
  return slots;
}

export function slotFitsAvailability(
  slot: StudySlot,
  availability: HubAvailability[]
): boolean {
  if (!availability.length) return true;
  if (slot.weekday < 0) return true;
  const weekend = slot.weekday === 0 || slot.weekday === 6;
  if (weekend) return availability.includes("weekends");
  if (slot.hour < 12) return availability.includes("weekday-mornings");
  if (slot.hour < 17) return availability.includes("weekday-afternoons");
  return availability.includes("weekday-evenings");
}

export function studyFitsAvailability(
  study: Study,
  availability: HubAvailability[]
): boolean {
  const slots = studySlots(study);
  if (!slots.length) return true;
  return slots.some((s) => slotFitsAvailability(s, availability));
}

/** True when any parsed session date on the study is the local calendar day of `now`. */
export function studyHasSessionToday(study: Study, now = new Date()): boolean {
  const today = iso(now);
  return studySlots(study, now).some((s) => s.isoDate === today);
}
