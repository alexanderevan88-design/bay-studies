import type { Gender, Metro, Study } from "./types";

/** Preferred Bay Area areas on the hub profile. */
export type HubArea =
  | "online"
  | "east-bay"
  | "oakland-sf"
  | "peninsula"
  | "south-bay";

export type HubAvailability =
  | "weekday-mornings"
  | "weekday-afternoons"
  | "weekday-evenings"
  | "weekends";

export type HubPayPref = number | "any";

/** Yes / no / not answered yet. Null triggers a 1-tap prompt when a study asks. */
export type HubTri = boolean | null;

export type HubTagKey =
  | "homeowner"
  | "parent"
  | "poolOwner"
  | "pets"
  | "catOwner"
  | "dogOwner"
  | "sensitiveSkin"
  | "usCitizen";

export interface HubTags {
  homeowner: HubTri;
  parent: HubTri;
  poolOwner: HubTri;
  pets: HubTri;
  catOwner: HubTri;
  dogOwner: HubTri;
  sensitiveSkin: HubTri;
  usCitizen: HubTri;
  devices: string[];
}

export interface HubProfile {
  minPay: HubPayPref;
  areas: HubArea[];
  email: string;
  phone: string;
  fullName: string;
  availability: HubAvailability[];
  age: number | "";
  gender: Gender;
  city: string;
  zip: string;
  tags: HubTags;
  /** True after the first-run hub onboarding (profile + firm pick). */
  setupComplete: boolean;
  selectedFirmIds: string[];
  updatedAt?: string;
}

export type FirmJoinStatus =
  | "not-started"
  | "joined"
  | "needs-verification"
  | "skipped";

export interface FirmJoinRecord {
  status: FirmJoinStatus;
  updatedAt: string;
}

export type HubFirmMap = Record<string, FirmJoinRecord>;

export type PrequalBucket = "ready" | "quick-check" | "join-firm" | "no-fit";

export interface PrequalReason {
  ok: boolean;
  label: string;
}

export interface QuickCheck {
  tag: HubTagKey | "gender" | "age";
  prompt: string;
  detail: string;
}

/** How the apply link opens: a password portal vs a public screener. */
export type StudyAccessKind = "portal" | "direct";

export interface PrequalResult {
  bucket: PrequalBucket;
  score: number;
  reasons: PrequalReason[];
  failReasons: string[];
  quickChecks: QuickCheck[];
  firmId: string | null;
  firmJoined: boolean;
  directLink: boolean;
  /** True when the study sits behind a firm login (Curion, Sago, L&E FMP, Tasteocracy portal). */
  portalLogin: boolean;
  accessKind: StudyAccessKind;
  firmNotes: string[];
}

export type ApplicationState = "needs-input" | "waiting" | "booked";

export interface StudySnapshot {
  id: string;
  title: string;
  firm: string;
  firmDomain: string;
  pay: number;
  payLabel?: string;
  durationMinutes: number;
  durationLabel?: string;
  modality: "in-person" | "remote";
  location: string;
  address?: string;
  when: string;
  applyUrl: string;
  portalNote?: string;
  description: string;
  eligibilityNotes: string;
}

export interface BookingDetails {
  date: string;
  time: string;
  location: string;
  link: string;
  studyCode: string;
  notes: string;
}

export interface SignupPacket {
  studyId: string;
  generatedAt: string;
  studyTitle: string;
  firm: string;
  studyCode: string | null;
  applyUrl: string;
  portalNote: string | null;
  chosenSlots: string[];
  fields: { key: string; label: string; value: string }[];
  studyAnswers: { prompt: string; answer: string }[];
  firmNotes: string[];
}

export interface HubApplication {
  studyId: string;
  state: ApplicationState;
  snapshot: StudySnapshot;
  chosenSlots: string[];
  studyAnswers: Record<string, string>;
  packet: SignupPacket | null;
  booking: BookingDetails | null;
  startedAt: string;
  updatedAt: string;
}

export interface HubQueue {
  skippedIds: string[];
  applications: HubApplication[];
}

export const HUB_AREA_LABELS: Record<HubArea, string> = {
  online: "Online / at-home",
  "east-bay": "East Bay & Livermore",
  "oakland-sf": "Oakland & SF",
  peninsula: "Peninsula & Redwood City",
  "south-bay": "South Bay / San Jose",
};

export const HUB_AVAILABILITY_LABELS: Record<HubAvailability, string> = {
  "weekday-mornings": "Weekday mornings",
  "weekday-afternoons": "Weekday afternoons",
  "weekday-evenings": "Weekday evenings",
  weekends: "Weekends",
};

export const HUB_TAG_LABELS: Record<HubTagKey, string> = {
  homeowner: "Homeowner",
  parent: "Parent / kids at home",
  poolOwner: "Pool owner",
  pets: "Has pets",
  catOwner: "Cat owner",
  dogOwner: "Dog owner",
  sensitiveSkin: "Sensitive skin",
  usCitizen: "U.S. citizen",
};

export const DEVICE_OPTIONS = [
  "iPhone",
  "Android",
  "Mac",
  "Windows PC",
  "iPad / tablet",
  "Game console",
] as const;

export const DEFAULT_HUB_TAGS: HubTags = {
  homeowner: null,
  parent: null,
  poolOwner: null,
  pets: null,
  catOwner: null,
  dogOwner: null,
  sensitiveSkin: null,
  usCitizen: null,
  devices: [],
};

export const DEFAULT_HUB_PROFILE: HubProfile = {
  minPay: "any",
  areas: ["online", "east-bay", "oakland-sf", "peninsula", "south-bay"],
  email: "",
  phone: "",
  fullName: "",
  availability: [
    "weekday-mornings",
    "weekday-afternoons",
    "weekday-evenings",
    "weekends",
  ],
  age: "",
  gender: "",
  city: "",
  zip: "",
  tags: { ...DEFAULT_HUB_TAGS },
  setupComplete: false,
  selectedFirmIds: [],
};

export const EMPTY_HUB_QUEUE: HubQueue = { skippedIds: [], applications: [] };

export function snapshotStudy(study: Study): StudySnapshot {
  return {
    id: study.id,
    title: study.title,
    firm: study.firm,
    firmDomain: study.firmDomain,
    pay: study.pay,
    payLabel: study.payLabel,
    durationMinutes: study.durationMinutes || 0,
    durationLabel: study.durationLabel,
    modality: study.modality,
    location: study.location,
    address: study.address,
    when: study.when,
    applyUrl: study.applyUrl,
    portalNote: study.portalNote,
    description: study.description,
    eligibilityNotes: study.eligibility?.notes ?? "",
  };
}

export function snapshotToStudy(snap: StudySnapshot): Study {
  return {
    id: snap.id,
    title: snap.title,
    firm: snap.firm,
    firmDomain: snap.firmDomain,
    verified: true,
    pay: snap.pay,
    payLabel: snap.payLabel,
    durationMinutes: snap.durationMinutes,
    durationLabel: snap.durationLabel,
    type: "focus-group",
    modality: snap.modality,
    location: snap.location,
    metro: [] as Metro[],
    when: snap.when,
    address: snap.address,
    eligibility: { notes: snap.eligibilityNotes },
    description: snap.description,
    applyUrl: snap.applyUrl,
    portalNote: snap.portalNote,
  };
}
