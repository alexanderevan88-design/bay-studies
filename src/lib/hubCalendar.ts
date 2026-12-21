import type { BookingDetails, StudySnapshot } from "./hubTypes";

export function mapsUrl(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

function icsEscape(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

function stampUtc(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}T${p(
    d.getUTCHours()
  )}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}Z`;
}

/** Floating local stamp (no Z) so calendar apps keep the booked clock time. */
function stampLocal(date: string, time: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const t = /^\d{2}:\d{2}$/.test(time) ? time : "09:00";
  return `${date.replace(/-/g, "")}T${t.replace(":", "")}00`;
}

function addMinutesLocal(date: string, time: string, minutes: number): string | null {
  const start = stampLocal(date, time);
  if (!start) return null;
  const t = /^\d{2}:\d{2}$/.test(time) ? time : "09:00";
  const d = new Date(`${date}T${t}:00`);
  if (Number.isNaN(d.getTime())) return null;
  d.setMinutes(d.getMinutes() + minutes);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(
    d.getMinutes()
  )}00`;
}

export function bookingIcs(
  snapshot: StudySnapshot,
  booking: BookingDetails,
  durationMinutes = 60
): string {
  const mins = durationMinutes > 0 ? durationMinutes : 60;
  const start = stampLocal(booking.date, booking.time);
  const end = addMinutesLocal(booking.date, booking.time, mins);
  const location = booking.location || snapshot.address || snapshot.location;
  const desc = [
    snapshot.firm,
    booking.studyCode ? `Study code: ${booking.studyCode}` : "",
    booking.link ? `Link: ${booking.link}` : "",
    booking.notes,
    "Bring a photo ID. Arrive about 10 minutes early.",
  ]
    .filter(Boolean)
    .join("\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Bay Studies//Hub//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${snapshot.id}@bay-studies.local`,
    `DTSTAMP:${stampUtc(new Date())}`,
    start ? `DTSTART:${start}` : `DTSTART:${stampUtc(new Date())}`,
    end ? `DTEND:${end}` : `DTEND:${stampUtc(new Date(Date.now() + mins * 60000))}`,
    `SUMMARY:${icsEscape(snapshot.title)}`,
    `LOCATION:${icsEscape(location)}`,
    `DESCRIPTION:${icsEscape(desc)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

export function downloadIcs(filename: string, body: string): void {
  const blob = new Blob([body], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
