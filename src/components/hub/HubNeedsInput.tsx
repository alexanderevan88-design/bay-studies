"use client";

import { useState } from "react";
import { PacketView, applicationStudy } from "./HubIntake";
import { hubInputClass } from "./HubCopy";
import { cleanTitle } from "@/lib/display";
import type { BookingDetails, HubApplication } from "@/lib/hubTypes";

export function HubNeedsInput({
  applications,
  onOpen,
  onSave,
}: {
  applications: HubApplication[];
  onOpen: (app: HubApplication) => void;
  onSave: (app: HubApplication) => void;
}) {
  const needs = applications.filter((a) => a.state === "needs-input");
  const waiting = applications.filter((a) => a.state === "waiting");

  return (
    <div className="space-y-5">
      <Group
        title="Pick a time / Answer needed"
        empty="Start a match and it will land here."
        apps={needs}
        onOpen={onOpen}
        onSave={onSave}
      />
      <Group
        title="Submitted / Waiting on firm"
        empty="Nothing waiting on a firm yet."
        apps={waiting}
        onOpen={onOpen}
        onSave={onSave}
      />
    </div>
  );
}

function Group({
  title,
  empty,
  apps,
  onOpen,
  onSave,
}: {
  title: string;
  empty: string;
  apps: HubApplication[];
  onOpen: (app: HubApplication) => void;
  onSave: (app: HubApplication) => void;
}) {
  return (
    <section>
      <h2 className="font-display text-lg font-bold text-ink">
        {title} · {apps.length}
      </h2>
      {apps.length === 0 ? (
        <p className="mt-2 text-sm text-muted">{empty}</p>
      ) : (
        <div className="mt-2 space-y-3">
          {apps.map((app) => (
            <NeedCard key={app.studyId} app={app} onOpen={onOpen} onSave={onSave} />
          ))}
        </div>
      )}
    </section>
  );
}

function NeedCard({
  app,
  onOpen,
  onSave,
}: {
  app: HubApplication;
  onOpen: (app: HubApplication) => void;
  onSave: (app: HubApplication) => void;
}) {
  const study = applicationStudy(app);
  const [booking, setBooking] = useState<BookingDetails>(
    app.booking ?? {
      date: "",
      time: "",
      location: app.snapshot.address || app.snapshot.location,
      link: app.snapshot.modality === "remote" ? app.snapshot.applyUrl : "",
      studyCode: app.packet?.studyCode ?? "",
      notes: "",
    }
  );

  const [error, setError] = useState<string | null>(null);
  const mark = (state: HubApplication["state"]) => {
    if (state === "booked" && (!booking.date || !booking.time)) {
      setError("Add the confirmed date and time before marking booked.");
      return;
    }
    setError(null);
    onSave({
      ...app,
      state,
      booking: state === "booked" ? booking : app.booking,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <article className="rounded-[20px] border border-line bg-white p-4 shadow-card">
      <p className="text-xs font-semibold text-muted">{app.snapshot.firm}</p>
      <h3 className="font-display text-[17px] font-bold text-ink">
        {cleanTitle(study)}
      </h3>
      {app.chosenSlots.length > 0 && (
        <p className="mt-1 text-sm text-muted">{app.chosenSlots.join(" · ")}</p>
      )}
      <button
        type="button"
        onClick={() => onOpen(app)}
        className="mt-2 min-h-11 text-sm font-bold text-bridge-link"
      >
        Update times / packet
      </button>
      {app.packet && (
        <PacketView
          app={app}
          onSubmitted={() => mark("waiting")}
          onBooked={() => mark("booked")}
        />
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <input
          className={hubInputClass}
          type="date"
          value={booking.date}
          onChange={(e) => setBooking({ ...booking, date: e.target.value })}
        />
        <input
          className={hubInputClass}
          type="time"
          value={booking.time}
          onChange={(e) => setBooking({ ...booking, time: e.target.value })}
        />
      </div>
      <input
        className={`${hubInputClass} mt-2`}
        value={booking.location}
        onChange={(e) => setBooking({ ...booking, location: e.target.value })}
        placeholder="Address or online"
      />
      <input
        className={`${hubInputClass} mt-2`}
        value={booking.link}
        onChange={(e) => setBooking({ ...booking, link: e.target.value })}
        placeholder="Meeting link, if online"
      />
      <input
        className={`${hubInputClass} mt-2`}
        value={booking.studyCode}
        onChange={(e) => setBooking({ ...booking, studyCode: e.target.value })}
        placeholder="Study code"
      />
      <textarea
        className={`${hubInputClass} mt-2 min-h-16`}
        value={booking.notes}
        onChange={(e) => setBooking({ ...booking, notes: e.target.value })}
        placeholder="Confirmation notes"
      />
      {error && <p className="mt-2 text-sm font-semibold text-bridge-link">{error}</p>}
      <button
        type="button"
        onClick={() => mark("booked")}
        className="mt-3 min-h-12 w-full rounded-[14px] bg-cash text-sm font-bold text-white"
      >
        Mark booked
      </button>
    </article>
  );
}
