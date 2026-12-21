import { matchHubFirm, type HubFirm } from "@/data/hubFirms";
import { loginAccess } from "./firmAccess";
import { effectivePay } from "./display";
import { studyFitsAvailability } from "./hubSlots";
import type {
  HubArea,
  HubFirmMap,
  HubProfile,
  HubTagKey,
  PrequalReason,
  PrequalResult,
  QuickCheck,
} from "./hubTypes";
import { HUB_TAG_LABELS } from "./hubTypes";
import type { Metro, Study } from "./types";
import { firmStatus } from "./hubStore";

const AREA_METROS: Record<Exclude<HubArea, "online">, Metro[]> = {
  "east-bay": ["east-bay"],
  "oakland-sf": ["oakland", "sf"],
  peninsula: ["peninsula"],
  "south-bay": ["san-jose"],
};

interface DetectedNeed {
  tag: HubTagKey;
  required: boolean;
  prompt: string;
  detail: string;
}

function hayOf(study: Study): string {
  return `${study.title} ${study.description} ${study.eligibility?.notes ?? ""} ${
    study.location
  } ${study.portalNote ?? ""}`.toLowerCase();
}

function detectNeeds(study: Study): DetectedNeed[] {
  const hay = hayOf(study);
  const needs: DetectedNeed[] = [];
  const add = (need: DetectedNeed) => {
    if (!needs.some((n) => n.tag === need.tag)) needs.push(need);
  };

  if (/\bhomeowners?\b|\bown(?:s|ing)? (?:a |their )?home\b/.test(hay)) {
    add({
      tag: "homeowner",
      required: true,
      prompt: "Are you a homeowner?",
      detail: "This study asks for homeowners.",
    });
  }
  if (/\bpool\b/.test(hay)) {
    add({
      tag: "poolOwner",
      required: true,
      prompt: "Do you own a pool?",
      detail: "This study asks for people who own a pool.",
    });
  }
  if (
    /\bparents?\b|\bkids? (?:at home|in (?:the )?household)\b|\bchildren\b|\bchild study\b|\bparent\/child\b/.test(
      hay
    ) ||
    study.eligibility?.hasKids === true
  ) {
    add({
      tag: "parent",
      required: true,
      prompt: "Are you a parent, with kids at home?",
      detail: "This study asks for parents or kids in the household.",
    });
  }
  if (/\b\d+\s*[-–to]+\s*\d+\s*cats?\b|\bcat owners?\b|\bcats? in the household\b/.test(hay)) {
    add({
      tag: "catOwner",
      required: true,
      prompt: "Do you have a cat at home?",
      detail: "This study asks for cat owners.",
    });
  } else if (/\bdog owners?\b|\bdogs? in the household\b/.test(hay)) {
    add({
      tag: "dogOwner",
      required: true,
      prompt: "Do you have a dog at home?",
      detail: "This study asks for dog owners.",
    });
  } else if (/\bpets?\b|\bpet owners?\b/.test(hay)) {
    add({
      tag: "pets",
      required: true,
      prompt: "Do you have a pet at home?",
      detail: "This study asks about pets.",
    });
  }
  if (/sensitive skin/.test(hay)) {
    add({
      tag: "sensitiveSkin",
      required: false,
      prompt: "Do you have sensitive skin?",
      detail: "They are especially looking for people with sensitive skin.",
    });
  }
  if (/u\.?s\.? citizens?/.test(hay)) {
    add({
      tag: "usCitizen",
      required: true,
      prompt: "Are you a U.S. citizen?",
      detail: "This firm’s note says U.S. citizens only.",
    });
  }
  return needs;
}

function genderAgeRule(study: Study): {
  female?: { min: number; max: number };
  male?: { min: number; max: number };
} | null {
  const hay = hayOf(study);
  const f = hay.match(/females?\s+(\d+)\s*[-–]\s*(\d+)/i);
  const m = hay.match(/males?\s+(\d+)\s*[-–]\s*(\d+)/i);
  if (!f && !m) return null;
  return {
    female: f ? { min: Number(f[1]), max: Number(f[2]) } : undefined,
    male: m ? { min: Number(m[1]), max: Number(m[2]) } : undefined,
  };
}

function areaFits(study: Study, areas: HubArea[]): boolean {
  if (!areas.length) return true;
  if (study.modality === "remote") return areas.includes("online");
  const metros = new Set<Metro>();
  for (const a of areas) {
    if (a === "online") continue;
    for (const m of AREA_METROS[a]) metros.add(m);
  }
  if (metros.size === 0) return false;
  if (!study.metro?.length) return true;
  return study.metro.some((m) => metros.has(m));
}

/** Public screener hosts that open without a panel password. */
const DIRECT_SCREENER_RE =
  /(?:^|\.)decipherinc\.com|surveymonkey\.com|qualtrics\.com|tfaforms\.com|jotform\.com|typeform\.com|docs\.google\.com\/forms|alchemer\.com|surveygizmo\.com|surveymethods\.com|survey\.sago\.com|userinterviews\.com\/projects\//i;

/** Password-portal hosts used by Bay Area panels. */
const PORTAL_HOST_RE =
  /curionpanelist\.com|curioninsights\.com|focusgroup\.com|facilitymanagerplus\.com|myaccount\.tasteocracy\.com|participate\.fieldwork\.com|pate\.fieldwork\.com/i;

export function isDirectScreenerUrl(url: string | undefined): boolean {
  return !!url && DIRECT_SCREENER_RE.test(url);
}

export function isPortalLoginStudy(
  study: Study,
  firm?: HubFirm
): boolean {
  const url = study.applyUrl ?? "";
  if (isDirectScreenerUrl(url)) return false;
  const hay = `${study.firm} ${study.firmDomain ?? ""} ${url}`.toLowerCase();
  if (PORTAL_HOST_RE.test(hay)) return true;
  if (/facilitymanagerplus/.test(hay)) return true;
  if (/tasteocracy/.test(hay) && !isDirectScreenerUrl(url)) return true;
  if (firm?.portal) return true;
  return loginAccess(study) != null;
}

function payFits(study: Study, profile: HubProfile, areaOk: boolean): boolean {
  if (profile.minPay === "any") {
    if (study.modality === "remote") return true;
    return areaOk;
  }
  const pay = effectivePay(study);
  if (pay <= 0) return true;
  return pay >= profile.minPay;
}

function firmNotesFor(study: Study, firm: HubFirm | undefined): string[] {
  const notes: string[] = [];
  if (study.portalNote) notes.push(study.portalNote);
  if (firm?.portal) {
    notes.push(
      `${firm.shortName} keeps screeners and time pickers behind a password portal. Log in with your own account, then search the study code.`
    );
  }
  if (firm?.humanScreener) {
    notes.push(
      `${firm.shortName} asks you to complete the screener yourself. Answer in your own words — do not paste AI-written responses.`
    );
  }
  if (firm?.fastClose || /decipher/i.test(study.applyUrl)) {
    notes.push("This screener link can close quickly. Apply while it is still open.");
  }
  if (firm?.tips?.length) notes.push(firm.tips[0]);
  return Array.from(new Set(notes));
}

export function prequalifyStudy(
  study: Study,
  profile: HubProfile,
  firms: HubFirmMap
): PrequalResult {
  const reasons: PrequalReason[] = [];
  const failReasons: string[] = [];
  const quickChecks: QuickCheck[] = [];
  let score = 50;

  const firm = matchHubFirm(
    study as Study & { matchedSourceId?: string }
  );
  const firmId = firm?.id ?? null;
  const status = firmId ? firmStatus(firms, firmId) : "not-started";
  const firmJoined = status === "joined";
  const portalLogin = isPortalLoginStudy(study, firm);
  const directLink = !portalLogin;

  const age = typeof profile.age === "number" ? profile.age : null;
  const { ageMin, ageMax, genders } = study.eligibility ?? { notes: "" };
  const genderRule = genderAgeRule(study);

  if (ageMin != null || ageMax != null) {
    const range =
      ageMin != null && ageMax != null
        ? `${ageMin}–${ageMax}`
        : ageMin != null
          ? `${ageMin}+`
          : `up to ${ageMax}`;
    if (age == null) {
      quickChecks.push({
        tag: "age",
        prompt: "What is your age?",
        detail: `This study wants ages ${range}.`,
      });
      reasons.push({ ok: false, label: `Needs your age (study wants ${range})` });
    } else if ((ageMin != null && age < ageMin) || (ageMax != null && age > ageMax)) {
      failReasons.push(`Outside age range ${range}`);
      reasons.push({ ok: false, label: `You’re ${age}; this study wants ages ${range}` });
    } else {
      score += 12;
      reasons.push({ ok: true, label: `Age ${age} fits ${range}` });
    }
  }

  if (genderRule) {
    if (!profile.gender || profile.gender === "prefer-not") {
      quickChecks.push({
        tag: "gender",
        prompt: "Which gender should we use for matching?",
        detail: "This study lists different age ranges for women and men.",
      });
    } else if (age != null) {
      const band =
        profile.gender === "woman"
          ? genderRule.female
          : profile.gender === "man"
            ? genderRule.male
            : null;
      if (band && (age < band.min || age > band.max)) {
        failReasons.push(
          `Age ${age} is outside this study’s range for your gender (${band.min}–${band.max})`
        );
      } else if (band) {
        score += 8;
        reasons.push({
          ok: true,
          label: `Fits the ${band.min}–${band.max} range listed for your gender`,
        });
      }
    }
  } else if (genders && genders.length > 0) {
    if (!profile.gender) {
      quickChecks.push({
        tag: "gender",
        prompt: "Which gender should we use for matching?",
        detail: "This screener lists a gender requirement.",
      });
    } else if (profile.gender !== "prefer-not" && !genders.includes(profile.gender)) {
      failReasons.push("Gender may not match what this screener asks for");
    } else {
      score += 6;
      reasons.push({ ok: true, label: "Gender fits this screener" });
    }
  }

  const areaOk = areaFits(study, profile.areas);
  if (!areaOk) {
    failReasons.push(
      study.modality === "remote"
        ? "Online / at-home isn’t in your preferred areas"
        : "Outside your preferred Bay Area locations"
    );
    reasons.push({
      ok: false,
      label:
        study.modality === "remote"
          ? "Online study, and Online isn’t in your areas"
          : `${study.location} is outside your preferred areas`,
    });
  } else {
    score += 10;
    reasons.push({
      ok: true,
      label:
        study.modality === "remote"
          ? "Online / at-home matches your areas"
          : `${study.location} matches your preferred areas`,
    });
  }

  if (!payFits(study, profile, areaOk)) {
    const pay = effectivePay(study);
    failReasons.push(
      profile.minPay === "any"
        ? "Pay is only open if the study is online or nearby"
        : `$${pay} is below your $${profile.minPay} minimum`
    );
    reasons.push({
      ok: false,
      label:
        profile.minPay === "any"
          ? "Below your “any pay if online or nearby” rule"
          : `$${pay} is below your $${profile.minPay} minimum`,
    });
  } else {
    const pay = effectivePay(study);
    score += 6;
    reasons.push({
      ok: true,
      label:
        profile.minPay === "any"
          ? pay > 0
            ? `$${pay} · any pay if online or nearby`
            : "Pay listed on the screener"
          : pay > 0
            ? `$${pay} meets your $${profile.minPay}+ minimum`
            : "Pay listed on the screener",
    });
  }

  if (!studyFitsAvailability(study, profile.availability)) {
    failReasons.push("Session times fall outside your weekly availability");
    reasons.push({
      ok: false,
      label: "Listed times don’t overlap your usual availability",
    });
  } else if (study.when) {
    score += 4;
    reasons.push({ ok: true, label: study.when });
  }

  for (const need of detectNeeds(study)) {
    const value = profile.tags[need.tag];
    if (value === true) {
      score += 8;
      reasons.push({ ok: true, label: `${HUB_TAG_LABELS[need.tag]} — matches your profile` });
    } else if (value === false && need.required) {
      failReasons.push(`Requires ${HUB_TAG_LABELS[need.tag].toLowerCase()}`);
      reasons.push({
        ok: false,
        label: `Requires ${HUB_TAG_LABELS[need.tag].toLowerCase()}`,
      });
    } else if (value === false && !need.required) {
      reasons.push({
        ok: true,
        label: `${need.detail} You can still apply.`,
      });
    } else {
      quickChecks.push({
        tag: need.tag,
        prompt: need.prompt,
        detail: need.detail,
      });
      reasons.push({ ok: false, label: need.detail });
    }
  }

  if (firmJoined) {
    score += 10;
    reasons.push({ ok: true, label: `You’ve joined ${firm?.shortName ?? study.firm}` });
  } else if (directLink) {
    score += 6;
    reasons.push({ ok: true, label: "Direct public screener — no panel login required" });
  } else if (firm) {
    reasons.push({
      ok: false,
      label: `Join ${firm.shortName} first, then apply`,
    });
  }

  if (study.eligibility?.notes) {
    reasons.push({ ok: true, label: study.eligibility.notes });
  }

  let bucket: PrequalResult["bucket"] = "ready";
  if (failReasons.length) bucket = "no-fit";
  else if (quickChecks.length) bucket = "quick-check";
  else if (!firmJoined && !directLink) bucket = "join-firm";

  return {
    bucket,
    score: Math.max(1, Math.min(99, Math.round(score))),
    reasons,
    failReasons,
    quickChecks,
    firmId,
    firmJoined,
    directLink,
    portalLogin,
    accessKind: portalLogin ? "portal" : "direct",
    firmNotes: firmNotesFor(study, firm),
  };
}

export function rankPrequal<T extends { result: PrequalResult }>(rows: T[]): T[] {
  const order = { ready: 0, "quick-check": 1, "join-firm": 2, "no-fit": 3 };
  return [...rows].sort((a, b) => {
    const d = order[a.result.bucket] - order[b.result.bucket];
    if (d !== 0) return d;
    return b.result.score - a.result.score;
  });
}
