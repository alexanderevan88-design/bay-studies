"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CopyChip } from "./HubCopy";
import { hubInputClass } from "./HubCopy";
import { studySlots } from "@/lib/hubSlots";
import { buildSignupPacket, copyPacketAll } from "@/lib/hubPacket";
import { snapshotStudy, snapshotToStudy, type HubApplication, type HubProfile } from "@/lib/hubTypes";
import type { Study } from "@/lib/types";
import { cleanTitle } from "@/lib/display";

export function HubIntakeSheet({
  study,
  profile,
  existing,
  firmNotes,
  onClose,
  onSave,
}: {
  study: Study;
  profile: HubProfile;
  existing?: HubApplication;
  firmNotes: string[];
  onClose: () => void;
  onSave: (app: HubApplication) => void;
}) {
  const slots = useMemo(() => studySlots(study), [study]);
  const [chosen, setChosen] = useState<string[]>(existing?.chosenSlots ?? []);
  const [note, setNote] = useState(existing?.studyAnswers.prep ?? "");
  const [localApp, setLocalApp] = useState<HubApplication | undefined>(existing);
  const [flash, setFlash] = useState<string | null>(null);
  const packetRef = useRef<HTMLDivElement | null>(null);
  const snapshot = existing?.snapshot ?? snapshotStudy(study);

  useEffect(() => {
    if (localApp?.packet) packetRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [localApp?.packet]);

  const toggle = (label: string) => {
    setChosen((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
    );
  };

  const persist = (state: HubApplication["state"], withPacket: boolean) => {
    const studyAnswers = { prep: note };
    const packet = withPacket
      ? buildSignupPacket({
          snapshot,
          profile,
          chosenSlots: chosen,
          studyAnswers: note ? { "Prep / eligibility notes": note } : {},
          firmNotes,
        })
      : existing?.packet ?? null;
    const now = new Date().toISOString();
    const next: HubApplication = {
      studyId: study.id,
      state,
      snapshot,
      chosenSlots: chosen,
      studyAnswers,
      packet,
      booking: existing?.booking ?? localApp?.booking ?? null,
      startedAt: existing?.startedAt ?? localApp?.startedAt ?? now,
      updatedAt: now,
    };
    setLocalApp(next);
    onSave(next);
    if (state === "waiting") setFlash("Marked submitted. It’s waiting on the firm.");
    else if (state === "booked") setFlash("Marked booked. Open My Schedule for the brief.");
    else if (withPacket) setFlash("Sign-up packet ready. Copy each line into the firm’s form.");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center">
      <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[22px] bg-fog px-4 pb-8 pt-4 sm:rounded-[22px]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-muted">{study.firm}</p>
            <h2 className="font-display text-[22px] font-extrabold leading-tight text-ink">
              {cleanTitle(study)}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 px-2 text-sm font-semibold text-muted"
          >
            Close
          </button>
        </div>

        {firmNotes.map((n) => (
          <p
            key={n}
            className="mt-3 rounded-xl bg-poppy-tint px-3 py-2 text-[13px] leading-snug text-poppy-ink"
          >
            {n}
          </p>
        ))}

        <h3 className="mt-4 text-sm font-bold text-ink">Which times work?</h3>
        <p className="mt-1 text-xs text-muted">
          Pick every window you can do. The firm still confirms the exact slot.
        </p>
        <div className="mt-2 grid gap-2">
          {slots.map((slot) => (
            <button
              key={slot.id}
              type="button"
              onClick={() => toggle(slot.label)}
              className={`min-h-12 rounded-[14px] border px-3 text-left text-sm font-semibold ${
                chosen.includes(slot.label)
                  ? "border-bridge bg-bridge-tint text-ink"
                  : "border-line bg-white text-ink"
              }`}
            >
              {slot.label}
            </button>
          ))}
        </div>

        <label className="mt-4 block">
          <span className="text-sm font-bold text-ink">Quick note for this study</span>
          <textarea
            className={`${hubInputClass} mt-1.5 min-h-20`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Anything the screener asked that isn’t already in your profile"
          />
        </label>

        <button
          type="button"
          onClick={() => persist("needs-input", true)}
          className="mt-4 min-h-12 w-full rounded-[14px] bg-bridge text-sm font-bold text-white"
        >
          Build sign-up packet
        </button>

        {flash && (
          <p className="mt-3 rounded-xl bg-cash-tint px-3 py-2 text-sm font-semibold text-cash">
            {flash}
          </p>
        )}
        {localApp?.packet && (
          <div ref={packetRef}>
            <PacketView
              app={localApp}
              onSubmitted={() => persist("waiting", true)}
              onBooked={() => persist("booked", true)}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export function PacketView({
  app,
  onSubmitted,
  onBooked,
}: {
  app: HubApplication;
  onSubmitted: () => void;
  onBooked: () => void;
}) {
  const packet = app.packet;
  if (!packet) return null;
  return (
    <section className="mt-4 rounded-[20px] border border-line bg-white p-4">
      <h3 className="font-display text-lg font-bold text-ink">Sign-up packet</h3>
      <p className="mt-1 text-xs text-muted">
        Copy each line into the firm’s form. A future autofill helper can read
        this same local packet.
      </p>
      <div className="mt-3 space-y-2">
        {packet.fields.map((f) => (
          <CopyChip key={f.key} label={f.label} value={f.value} />
        ))}
        {packet.studyAnswers.map((a) => (
          <CopyChip key={a.prompt} label={a.prompt} value={a.answer} />
        ))}
      </div>
      <button
        type="button"
        onClick={() => void copyPacketAll(packet)}
        className="mt-3 min-h-11 w-full rounded-[14px] border border-line bg-fog text-sm font-bold text-ink"
      >
        Copy whole packet
      </button>
      <a
        href={packet.applyUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 inline-flex min-h-12 w-full items-center justify-center rounded-[14px] bg-bridge text-sm font-bold text-white"
      >
        Open screener / portal ↗
      </a>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onSubmitted}
          className="min-h-11 rounded-[14px] border border-line bg-white text-sm font-bold text-ink"
        >
          Mark submitted
        </button>
        <button
          type="button"
          onClick={onBooked}
          className="min-h-11 rounded-[14px] bg-cash text-sm font-bold text-white"
        >
          Mark booked
        </button>
      </div>
    </section>
  );
}

export function applicationStudy(app: HubApplication): Study {
  return snapshotToStudy(app.snapshot);
}
