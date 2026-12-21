"use client";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BottomNav } from "@/components/BottomNav";
import { Logo } from "@/components/Logo";
import { HubFirms } from "@/components/hub/HubFirms";
import { HubIntakeSheet } from "@/components/hub/HubIntake";
import { HubMatches } from "@/components/hub/HubMatches";
import { HubNeedsInput } from "@/components/hub/HubNeedsInput";
import { HubProfileForm } from "@/components/hub/HubProfileForm";
import { HubSchedule } from "@/components/hub/HubSchedule";
import { HubProvider, useHub } from "@/hooks/useHub";
import { useFeedStudies } from "@/hooks/useFeedStudies";
import { useProfile } from "@/hooks/useProfile";
import { prequalifyStudy } from "@/lib/hubPrequal";
import { snapshotStudy, type HubApplication } from "@/lib/hubTypes";
import type { Study } from "@/lib/types";

type HubTab = "needs" | "matches" | "schedule" | "profile" | "firms";

const TABS: { id: HubTab; label: string }[] = [
  { id: "needs", label: "Needs Input" },
  { id: "matches", label: "Matches" },
  { id: "schedule", label: "My Schedule" },
  { id: "profile", label: "My Profile" },
  { id: "firms", label: "My Firms" },
];

export default function HubPage() {
  return (
    <HubProvider>
      <Suspense
        fallback={
          <main className="flex min-h-dvh items-center justify-center bg-fog">
            <div className="h-8 w-8 animate-pulse rounded-full bg-line" />
          </main>
        }
      >
        <HubInner />
      </Suspense>
    </HubProvider>
  );
}

function HubInner() {
  const router = useRouter();
  const params = useSearchParams();
  const tab = (params.get("tab") as HubTab) || "matches";
  const { ready, profile, firms, queue, updateProfile, setTag, setFirm, skip, unskip, saveApplication } =
    useHub();
  const { profile: publicProfile, ready: profileReady } = useProfile();
  const { studies, ready: studiesReady } = useFeedStudies();
  const [intake, setIntake] = useState<Study | null>(null);
  const [onboard, setOnboard] = useState<"profile" | "firms" | null>(null);

  const showOnboard = ready && !profile.setupComplete && onboard !== null ? onboard : null;
  const firstRun = ready && !profile.setupComplete && onboard === null;

  const intakeApp = useMemo(
    () => queue.applications.find((a) => a.studyId === intake?.id),
    [queue.applications, intake]
  );

  const setTab = (next: HubTab) => {
    router.replace(next === "matches" ? "/hub" : `/hub?tab=${next}`, { scroll: false });
  };

  if (!ready || !profileReady || !studiesReady) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-fog">
        <div className="h-8 w-8 animate-pulse rounded-full bg-line" />
      </main>
    );
  }

  const startStudy = (study: Study) => {
    const existing = queue.applications.find((a) => a.studyId === study.id);
    if (!existing) {
      const now = new Date().toISOString();
      saveApplication({
        studyId: study.id,
        state: "needs-input",
        snapshot: snapshotStudy(study),
        chosenSlots: [],
        studyAnswers: {},
        packet: null,
        booking: null,
        startedAt: now,
        updatedAt: now,
      });
    }
    setIntake(study);
  };

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-fog pb-28">
      <header className="sticky top-0 z-30 border-b border-line bg-fog/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <Logo size="sm" />
          <Link
            href="/"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-bridge-link"
          >
            Public feed
          </Link>
        </div>
        <p className="mt-2 text-[13px] font-semibold text-muted">Personal hub</p>
        <h1 className="font-display text-[28px] font-extrabold leading-tight tracking-tight text-ink">
          Studies that fit you
        </h1>
        <p className="mt-1 text-sm text-muted">
          Profile, firm signups, and bookings stay on this phone.
        </p>
      </header>

      {firstRun && (
        <section className="mx-4 mt-4 rounded-[20px] border border-line bg-white p-4 shadow-card">
          <h2 className="font-display text-xl font-bold text-ink">
            Set up once, then just pick a time
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Save your profile, join the Bay Area firms you want, and we’ll
            pre-qualify live studies against what you already told us.
          </p>
          <button
            type="button"
            onClick={() => setOnboard("profile")}
            className="mt-4 min-h-12 w-full rounded-[14px] bg-bridge text-sm font-bold text-white"
          >
            Start setup
          </button>
          <button
            type="button"
            onClick={() => updateProfile({ setupComplete: true })}
            className="mt-2 min-h-11 w-full text-sm font-semibold text-muted"
          >
            Skip for now
          </button>
        </section>
      )}

      {showOnboard === "profile" && (
        <section className="px-4 pt-4">
          <h2 className="font-display text-xl font-bold text-ink">My Profile</h2>
          <div className="mt-3">
            <HubProfileForm profile={profile} onChange={updateProfile} />
          </div>
          <button
            type="button"
            onClick={() => setOnboard("firms")}
            className="mt-4 min-h-12 w-full rounded-[14px] bg-bridge text-sm font-bold text-white"
          >
            Next: pick firms
          </button>
        </section>
      )}

      {showOnboard === "firms" && (
        <section className="px-4 pt-4">
          <HubFirms
            profile={profile}
            publicProfile={publicProfile}
            firms={firms}
            selectedFirmIds={profile.selectedFirmIds}
            onSelect={(ids) => updateProfile({ selectedFirmIds: ids })}
            onStatus={setFirm}
            onDone={() => {
              updateProfile({ setupComplete: true });
              setOnboard(null);
              setTab("matches");
            }}
          />
        </section>
      )}

      {!firstRun && !showOnboard && (
        <>
          <nav
            aria-label="Hub sections"
            className="flex gap-2 overflow-x-auto px-4 pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`min-h-11 shrink-0 rounded-full px-3.5 text-sm font-bold ${
                  tab === t.id ? "bg-bridge text-white" : "bg-white text-ink"
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <div className="px-4 pt-4">
            {tab === "matches" && (
              <HubMatches
                studies={studies}
                profile={profile}
                firms={firms}
                queue={queue}
                onStart={startStudy}
                onSkip={skip}
                onUnskip={unskip}
                onTag={setTag}
                onNeedAge={() => setTab("profile")}
                onNeedGender={() => setTab("profile")}
              />
            )}
            {tab === "needs" && (
              <HubNeedsInput
                applications={queue.applications}
                onOpen={(app: HubApplication) => {
                  const live = studies.find((s) => s.id === app.studyId);
                  setIntake(live ?? null);
                  if (!live) {
                    setIntake({
                      id: app.snapshot.id,
                      title: app.snapshot.title,
                      firm: app.snapshot.firm,
                      firmDomain: app.snapshot.firmDomain,
                      verified: true,
                      pay: app.snapshot.pay,
                      durationMinutes: app.snapshot.durationMinutes,
                      type: "focus-group",
                      modality: app.snapshot.modality,
                      location: app.snapshot.location,
                      metro: [],
                      when: app.snapshot.when,
                      address: app.snapshot.address,
                      eligibility: { notes: app.snapshot.eligibilityNotes },
                      description: app.snapshot.description,
                      applyUrl: app.snapshot.applyUrl,
                      portalNote: app.snapshot.portalNote,
                    });
                  }
                }}
                onSave={saveApplication}
              />
            )}
            {tab === "schedule" && <HubSchedule applications={queue.applications} />}
            {tab === "profile" && (
              <HubProfileForm profile={profile} onChange={updateProfile} />
            )}
            {tab === "firms" && (
              <HubFirms
                profile={profile}
                publicProfile={publicProfile}
                firms={firms}
                selectedFirmIds={
                  profile.selectedFirmIds.length
                    ? profile.selectedFirmIds
                    : []
                }
                onSelect={(ids) => updateProfile({ selectedFirmIds: ids })}
                onStatus={setFirm}
              />
            )}
          </div>
        </>
      )}

      {intake && (
        <HubIntakeSheet
          study={intake}
          profile={profile}
          existing={intakeApp}
          firmNotes={prequalifyStudy(intake, profile, firms).firmNotes}
          onClose={() => setIntake(null)}
          onSave={saveApplication}
        />
      )}
      <BottomNav />
    </main>
  );
}
