"use client";

import { useMemo, useState } from "react";
import { cleanTitle, payBadge, placeLabel, shortWhen } from "@/lib/display";
import { prequalifyStudy, rankPrequal } from "@/lib/hubPrequal";
import { studyHasSessionToday } from "@/lib/hubSlots";
import type { HubFirmMap, HubProfile, HubQueue, HubTagKey } from "@/lib/hubTypes";
import type { Study } from "@/lib/types";
import { useNow } from "@/hooks/useNow";

export function HubMatches({
  studies,
  profile,
  firms,
  queue,
  onStart,
  onSkip,
  onUnskip,
  onTag,
  onNeedAge,
  onNeedGender,
}: {
  studies: Study[];
  profile: HubProfile;
  firms: HubFirmMap;
  queue: HubQueue;
  onStart: (study: Study) => void;
  onSkip: (id: string) => void;
  onUnskip: (id: string) => void;
  onTag: (tag: HubTagKey, value: boolean) => void;
  onNeedAge: () => void;
  onNeedGender: () => void;
}) {
  const [showNoFit, setShowNoFit] = useState(false);
  const [showSkipped, setShowSkipped] = useState(false);
  const now = useNow();
  const rows = useMemo(() => {
    const activeIds = new Set(queue.applications.map((a) => a.studyId));
    return rankPrequal(
      studies
        .filter((s) => !queue.skippedIds.includes(s.id) && !activeIds.has(s.id))
        .map((study) => ({ study, result: prequalifyStudy(study, profile, firms) }))
    );
  }, [studies, profile, firms, queue.skippedIds, queue.applications]);

  const ready = rows.filter((r) => r.result.bucket === "ready");
  const joinFirm = rows.filter((r) => r.result.bucket === "join-firm");
  const quick = rows.filter((r) => r.result.bucket === "quick-check");
  const noFit = rows.filter((r) => r.result.bucket === "no-fit");
  const skipped = studies.filter((s) => queue.skippedIds.includes(s.id));

  return (
    <div className="space-y-5">
      <Bucket
        title="Ready to apply"
        empty="No ready studies yet. Join a firm or answer a quick check."
        rows={ready}
        now={now}
        onStart={onStart}
        onSkip={onSkip}
        onTag={onTag}
        onNeedAge={onNeedAge}
        onNeedGender={onNeedGender}
      />
      <Bucket
        title="Quick check needed"
        empty="Nothing waiting on a yes/no from you."
        rows={quick}
        now={now}
        onStart={onStart}
        onSkip={onSkip}
        onTag={onTag}
        onNeedAge={onNeedAge}
        onNeedGender={onNeedGender}
      />
      <Bucket
        title="Join firm first"
        empty="You’re set for the firms behind today’s studies."
        rows={joinFirm}
        now={now}
        onStart={onStart}
        onSkip={onSkip}
        onTag={onTag}
        onNeedAge={onNeedAge}
        onNeedGender={onNeedGender}
      />

      <section>
        <button
          type="button"
          onClick={() => setShowNoFit((v) => !v)}
          className="flex min-h-11 w-full items-center justify-between text-sm font-semibold text-muted"
        >
          Doesn’t fit · {noFit.length}
          <span>{showNoFit ? "Hide" : "Peek"}</span>
        </button>
        {showNoFit && (
          <div className="mt-2 space-y-3">
            {noFit.map(({ study, result }) => (
              <article
                key={study.id}
                className="rounded-[20px] border border-line bg-white p-4 opacity-90"
              >
                <p className="text-sm font-bold text-ink">{cleanTitle(study)}</p>
                <p className="mt-1 text-sm text-muted">
                  {result.failReasons[0] ?? "Doesn’t match your saved profile"}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section>
        <button
          type="button"
          onClick={() => setShowSkipped((v) => !v)}
          className="flex min-h-11 w-full items-center justify-between text-sm font-semibold text-muted"
        >
          Skipped · {skipped.length}
          <span>{showSkipped ? "Hide" : "View"}</span>
        </button>
        {showSkipped && (
          <div className="mt-2 space-y-2">
            {skipped.map((study) => (
              <div
                key={study.id}
                className="flex items-center justify-between gap-3 rounded-[14px] border border-line bg-white px-3 py-2"
              >
                <span className="text-sm font-semibold text-ink">
                  {cleanTitle(study)}
                </span>
                <button
                  type="button"
                  onClick={() => onUnskip(study.id)}
                  className="min-h-11 text-sm font-bold text-bridge-link"
                >
                  Undo
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Bucket({
  title,
  empty,
  rows,
  now,
  onStart,
  onSkip,
  onTag,
  onNeedAge,
  onNeedGender,
}: {
  title: string;
  empty: string;
  rows: { study: Study; result: ReturnType<typeof prequalifyStudy> }[];
  now: number | null;
  onStart: (study: Study) => void;
  onSkip: (id: string) => void;
  onTag: (tag: HubTagKey, value: boolean) => void;
  onNeedAge: () => void;
  onNeedGender: () => void;
}) {
  return (
    <section>
      <h2 className="font-display text-lg font-bold text-ink">
        {title} · {rows.length}
      </h2>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-muted">{empty}</p>
      ) : (
        <div className="mt-2 space-y-3">
          {rows.map(({ study, result }) => (
            <MatchCard
              key={study.id}
              study={study}
              result={result}
              now={now}
              onStart={() => onStart(study)}
              onSkip={() => onSkip(study.id)}
              onTag={onTag}
              onNeedAge={onNeedAge}
              onNeedGender={onNeedGender}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function MatchCard({
  study,
  result,
  now,
  onStart,
  onSkip,
  onTag,
  onNeedAge,
  onNeedGender,
}: {
  study: Study;
  result: ReturnType<typeof prequalifyStudy>;
  now: number | null;
  onStart: () => void;
  onSkip: () => void;
  onTag: (tag: HubTagKey, value: boolean) => void;
  onNeedAge: () => void;
  onNeedGender: () => void;
}) {
  const pay = payBadge(study);
  const today = now != null && studyHasSessionToday(study, new Date(now));
  return (
    <article className="rounded-[20px] border border-line bg-white p-4 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-muted">{study.firm}</p>
          <h3 className="mt-0.5 font-display text-[17px] font-bold leading-tight text-ink">
            {cleanTitle(study)}
          </h3>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {today && (
              <span className="rounded-full bg-bridge px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
                Today
              </span>
            )}
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                result.portalLogin
                  ? "bg-bay-tint text-bay"
                  : "bg-cash-tint text-cash"
              }`}
            >
              {result.portalLogin ? "Portal sign-in" : "Direct screener"}
            </span>
          </div>
        </div>
        <span className="rounded-[10px] bg-cash-tint px-2 py-0.5 font-display text-lg font-extrabold text-cash">
          {pay.text}
        </span>
      </div>
      <p className="mt-2 text-sm text-muted">
        {placeLabel(study)} · {shortWhen(study) ?? study.when}
      </p>
      <ul className="mt-2 space-y-1">
        {result.reasons.slice(0, 4).map((r) => (
          <li
            key={r.label}
            className={`text-[13px] ${r.ok ? "text-cash" : "text-muted"}`}
          >
            {r.label}
          </li>
        ))}
      </ul>
      {result.firmNotes[0] && (
        <p className="mt-2 rounded-xl bg-poppy-tint px-3 py-2 text-[13px] leading-snug text-poppy-ink">
          {result.firmNotes[0]}
        </p>
      )}
      {result.quickChecks.map((q) => (
        <div key={q.tag} className="mt-3 rounded-xl bg-bay-tint px-3 py-3">
          <p className="text-sm font-semibold text-ink">{q.prompt}</p>
          <p className="mt-0.5 text-xs text-muted">{q.detail}</p>
          {q.tag === "age" ? (
            <button
              type="button"
              onClick={onNeedAge}
              className="mt-2 min-h-11 text-sm font-bold text-bridge-link"
            >
              Add age in My Profile
            </button>
          ) : q.tag === "gender" ? (
            <button
              type="button"
              onClick={onNeedGender}
              className="mt-2 min-h-11 text-sm font-bold text-bridge-link"
            >
              Add gender in My Profile
            </button>
          ) : (
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => onTag(q.tag as HubTagKey, true)}
                className="min-h-11 flex-1 rounded-[12px] bg-bridge text-sm font-bold text-white"
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => onTag(q.tag as HubTagKey, false)}
                className="min-h-11 flex-1 rounded-[12px] border border-line bg-white text-sm font-bold text-ink"
              >
                No
              </button>
            </div>
          )}
        </div>
      ))}
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={onStart}
          className="min-h-11 flex-1 rounded-[14px] bg-bridge px-3 text-sm font-bold text-white"
        >
          Pick a time / Start
        </button>
        <button
          type="button"
          onClick={onSkip}
          className="min-h-11 rounded-[14px] border border-line bg-white px-4 text-sm font-bold text-ink"
        >
          Skip
        </button>
      </div>
    </article>
  );
}
