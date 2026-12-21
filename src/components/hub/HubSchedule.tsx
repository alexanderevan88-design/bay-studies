"use client";

import { bookingIcs, downloadIcs, mapsUrl } from "@/lib/hubCalendar";
import { cleanTitle, lengthLabel, payBadge } from "@/lib/display";
import { snapshotToStudy, type HubApplication } from "@/lib/hubTypes";

function formatBookingWhen(date?: string, time?: string): string {
  if (!date) return "Date from confirmation";
  const d = new Date(`${date}T${time || "09:00"}:00`);
  if (Number.isNaN(d.getTime())) return `${date}${time ? ` · ${time}` : ""}`;
  const day = d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  if (!time) return day;
  return `${day} · ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
}

export function HubSchedule({ applications }: { applications: HubApplication[] }) {
  const booked = applications
    .filter((a) => a.state === "booked")
    .sort((a, b) => {
      const da = `${a.booking?.date ?? ""}T${a.booking?.time ?? ""}`;
      const db = `${b.booking?.date ?? ""}T${b.booking?.time ?? ""}`;
      return da.localeCompare(db);
    });

  if (booked.length === 0) {
    return (
      <p className="text-sm leading-relaxed text-muted">
        Booked studies show up here as a when-to-be-there brief: time, place,
        pay, and a calendar file.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {booked.map((app) => {
        const study = snapshotToStudy(app.snapshot);
        const booking = app.booking;
        const pay = payBadge(study);
        const length = lengthLabel(study);
        const address = booking?.location || app.snapshot.address || "";
        const online = app.snapshot.modality === "remote";
        return (
          <article
            key={app.studyId}
            className="rounded-[20px] border border-line bg-white p-4 shadow-card"
          >
            <p className="text-xs font-semibold text-muted">{app.snapshot.firm}</p>
            <h2 className="mt-0.5 font-display text-[20px] font-extrabold leading-tight text-ink">
              {cleanTitle(study)}
            </h2>
            <p className="mt-2 text-sm text-ink">
              <span className="font-display text-lg font-extrabold text-cash">
                {pay.text}
              </span>
              {length ? ` · ${length}` : ""}
            </p>
            {(booking?.studyCode || app.packet?.studyCode) && (
              <p className="mt-1 text-sm font-semibold text-ink">
                Study code {booking?.studyCode || app.packet?.studyCode}
              </p>
            )}
            <p className="mt-2 text-base font-semibold text-ink">
              {formatBookingWhen(booking?.date, booking?.time)}
            </p>
            {online ? (
              booking?.link ? (
                <a
                  href={booking.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex min-h-11 items-center text-sm font-bold text-bridge-link underline"
                >
                  Open meeting link
                </a>
              ) : (
                <p className="mt-2 text-sm text-muted">Online — link on confirmation</p>
              )
            ) : address ? (
              <a
                href={mapsUrl(address)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex min-h-11 items-center text-sm font-bold text-bridge-link underline"
              >
                {address} · Maps
              </a>
            ) : null}
            {booking?.notes && (
              <p className="mt-2 text-sm text-muted">{booking.notes}</p>
            )}
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink">
              <li>Bring a photo ID</li>
              <li>Arrive about 10 minutes early</li>
              {app.snapshot.portalNote && <li>{app.snapshot.portalNote}</li>}
            </ul>
            {booking && (
              <button
                type="button"
                onClick={() =>
                  downloadIcs(
                    `${app.studyId}.ics`,
                    bookingIcs(app.snapshot, booking, app.snapshot.durationMinutes)
                  )
                }
                className="mt-3 min-h-12 w-full rounded-[14px] bg-bridge text-sm font-bold text-white"
              >
                Add to Calendar
              </button>
            )}
          </article>
        );
      })}
    </div>
  );
}
