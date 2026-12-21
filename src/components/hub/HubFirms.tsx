"use client";

import { useMemo, useState } from "react";
import {
  HUB_FIRMS,
  HUB_FIRM_TIER_LABELS,
  hubFirmById,
  hubFirmsInTier,
  type HubFirmTier,
} from "@/data/hubFirms";
import { CopyNextHelper } from "@/components/CopyNextHelper";
import { signupFirm } from "@/lib/copyNext";
import { firmStatus } from "@/lib/hubStore";
import type { FirmJoinStatus, HubFirmMap, HubProfile } from "@/lib/hubTypes";
import type { Profile } from "@/lib/types";
import { markJoinPending } from "@/lib/joinedFirms";

const TIERS: HubFirmTier[] = ["high-volume", "online-national", "specialty"];

const STATUS_LABEL: Record<FirmJoinStatus, string> = {
  "not-started": "Not started",
  joined: "Joined",
  "needs-verification": "Needs verification / ID",
  skipped: "Skipped",
};

export function HubFirms({
  profile,
  publicProfile,
  firms,
  selectedFirmIds,
  onSelect,
  onStatus,
  onDone,
}: {
  profile: HubProfile;
  publicProfile: Profile;
  firms: HubFirmMap;
  selectedFirmIds: string[];
  onSelect: (ids: string[]) => void;
  onStatus: (id: string, status: FirmJoinStatus) => void;
  onDone?: () => void;
}) {
  const selected = selectedFirmIds.length ? selectedFirmIds : [];
  const [stepId, setStepId] = useState<string | null>(null);
  const queue = selected
    .map((id) => hubFirmById(id))
    .filter((f): f is NonNullable<typeof f> => Boolean(f));
  const joinedCount = queue.filter((f) => firmStatus(firms, f.id) === "joined").length;
  const current =
    (stepId && queue.find((f) => f.id === stepId)) ||
    queue.find((f) => {
      const s = firmStatus(firms, f.id);
      return s === "not-started" || s === "needs-verification";
    }) ||
    queue[0] ||
    null;

  const toggleTier = (tier: HubFirmTier) => {
    const ids = hubFirmsInTier(tier).map((f) => f.id);
    const allOn = ids.every((id) => selected.includes(id));
    onSelect(
      allOn
        ? selected.filter((id) => !ids.includes(id))
        : Array.from(new Set([...selected, ...ids]))
    );
  };

  const toggleFirm = (id: string) => {
    onSelect(
      selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]
    );
  };

  return (
    <div className="space-y-4">
      <div className="rounded-[20px] border border-line bg-white p-4 shadow-card">
        <p className="font-display text-lg font-bold text-ink">
          {joinedCount} of {queue.length || HUB_FIRMS.length} firms joined
        </p>
        <p className="mt-1 text-xs text-muted">
          Pause anytime. Progress stays on this phone.
        </p>
        <div
          className="mt-2 h-2 overflow-hidden rounded-full bg-fog"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={queue.length || HUB_FIRMS.length}
          aria-valuenow={joinedCount}
        >
          <div
            className="h-full rounded-full bg-bridge"
            style={{
              width: `${
                ((joinedCount / (queue.length || HUB_FIRMS.length)) * 100) || 0
              }%`,
            }}
          />
        </div>
      </div>

      <section>
        <h2 className="text-sm font-semibold text-ink">Pick firms to join</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Same public signup pages used when Bay Studies first joined these
          panels. Choose a tier, or tap firms one by one.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {TIERS.map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => toggleTier(tier)}
              className="min-h-11 rounded-full border border-line bg-white px-3 text-sm font-semibold text-ink"
            >
              {HUB_FIRM_TIER_LABELS[tier]}
            </button>
          ))}
        </div>
        {current && selected.length > 0 && (
          <div className="mt-3">
            <FirmStepper
              firmId={current.id}
              profile={profile}
              publicProfile={publicProfile}
              status={firmStatus(firms, current.id)}
              onStatus={onStatus}
              onNext={() => {
                const idx = queue.findIndex((f) => f.id === current.id);
                const next = queue[idx + 1] ?? queue.find((f) => f.id !== current.id);
                setStepId(next?.id ?? current.id);
              }}
            />
          </div>
        )}
        <div className="mt-3 space-y-2">
          {(selected.length ? HUB_FIRMS.filter((f) => selected.includes(f.id)) : HUB_FIRMS).map((firm) => {
            const on = selected.includes(firm.id);
            const status = firmStatus(firms, firm.id);
            return (
              <button
                key={firm.id}
                type="button"
                onClick={() => toggleFirm(firm.id)}
                className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-[14px] border px-3 py-2 text-left ${
                  on ? "border-bridge bg-bridge-tint" : "border-line bg-white"
                }`}
              >
                <span>
                  <span className="block text-sm font-bold text-ink">{firm.name}</span>
                  <span className="block text-xs text-muted">{firm.blurb}</span>
                </span>
                <span className="shrink-0 text-[11px] font-semibold text-muted">
                  {STATUS_LABEL[status]}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {onDone && (
        <button
          type="button"
          onClick={onDone}
          className="min-h-12 w-full rounded-[14px] bg-bridge px-4 text-base font-bold text-white"
        >
          Continue to matches
        </button>
      )}
    </div>
  );
}

function FirmStepper({
  firmId,
  profile,
  publicProfile,
  status,
  onStatus,
  onNext,
}: {
  firmId: string;
  profile: HubProfile;
  publicProfile: Profile;
  status: FirmJoinStatus;
  onStatus: (id: string, status: FirmJoinStatus) => void;
  onNext: () => void;
}) {
  const firm = hubFirmById(firmId);
  const helperProfile = useMemo(
    () => ({
      ...publicProfile,
      email: profile.email || publicProfile.email,
      phone: profile.phone || publicProfile.phone,
      zip: profile.zip || publicProfile.zip,
      age: profile.age === "" ? publicProfile.age : profile.age,
      gender: profile.gender || publicProfile.gender,
    }),
    [publicProfile, profile]
  );
  if (!firm) return null;

  return (
    <section className="rounded-[20px] border border-line bg-white p-4 shadow-card">
      <p className="text-[13px] font-semibold text-muted">Now signing up</p>
      <h2 className="mt-0.5 font-display text-[22px] font-extrabold text-ink">
        {firm.name}
      </h2>
      <p className="mt-1 text-sm text-muted">{firm.blurb}</p>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink">
        {firm.tips.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ul>
      <a
        href={firm.joinUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => markJoinPending(firm.id === "sago" ? "sago" : firm.id)}
        className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-[14px] bg-bridge px-4 text-sm font-bold text-white"
      >
        Open signup page ↗
      </a>
      {firm.loginUrl && (
        <a
          href={firm.loginUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex min-h-11 w-full items-center justify-center text-sm font-semibold text-bridge-link underline"
        >
          Already a member? Log in
        </a>
      )}
      <CopyNextHelper
        profile={helperProfile}
        firm={signupFirm(firm.id === "sago" ? "sago" : firm.id, firm.shortName)}
        studyId={`hub-signup:${firm.id}`}
        mode="signup"
      />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <StatusBtn
          label="Joined"
          active={status === "joined"}
          onClick={() => {
            onStatus(firm.id, "joined");
            onNext();
          }}
        />
        <StatusBtn
          label="Needs ID / verify"
          active={status === "needs-verification"}
          onClick={() => onStatus(firm.id, "needs-verification")}
        />
        <StatusBtn
          label="Skip for now"
          active={status === "skipped"}
          onClick={() => {
            onStatus(firm.id, "skipped");
            onNext();
          }}
        />
        <StatusBtn label="Next firm" active={false} onClick={onNext} />
      </div>
    </section>
  );
}

function StatusBtn({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-11 rounded-[14px] border px-3 text-sm font-bold ${
        active ? "border-cash bg-cash-tint text-cash" : "border-line bg-fog text-ink"
      }`}
    >
      {label}
    </button>
  );
}
