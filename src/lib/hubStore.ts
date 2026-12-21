/**
 * Hub profile, firm-join status, queue, and sign-up packets.
 * Everything stays in this browser's localStorage. Nothing is sent to a server.
 */
import { DEFAULT_PROFILE, type Profile } from "./types";
import { loadProfile, saveProfile } from "./storage";
import { loadVault, saveVault, type VaultData } from "./vault";
import { loadJoined, setJoined } from "./joinedFirms";
import { joinedFirmsKey } from "@/data/hubFirms";
import {
  DEFAULT_HUB_PROFILE,
  DEFAULT_HUB_TAGS,
  EMPTY_HUB_QUEUE,
  type FirmJoinRecord,
  type FirmJoinStatus,
  type HubApplication,
  type HubFirmMap,
  type HubProfile,
  type HubQueue,
  type HubTags,
  type SignupPacket,
} from "./hubTypes";

export const HUB_PROFILE_KEY = "bay-studies-hub-profile-v1";
export const HUB_FIRMS_KEY = "bay-studies-hub-firms-v1";
export const HUB_QUEUE_KEY = "bay-studies-hub-queue-v1";
export const HUB_PACKET_KEY = "bay-studies-hub-packet-v1";
export const HUB_EVENT = "bay-studies-hub-updated";

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(HUB_EVENT));
  } catch {
    /* private mode / full */
  }
}

function mergeTags(raw: Partial<HubTags> | undefined): HubTags {
  return {
    ...DEFAULT_HUB_TAGS,
    ...(raw ?? {}),
    devices: Array.isArray(raw?.devices) ? raw!.devices : [],
  };
}

export function loadHubProfile(): HubProfile {
  const raw = readJson<Partial<HubProfile> | null>(HUB_PROFILE_KEY, null);
  const seeded = seedFromExisting();
  if (!raw) return seeded;
  return {
    ...DEFAULT_HUB_PROFILE,
    ...seeded,
    ...raw,
    tags: mergeTags({ ...seeded.tags, ...raw.tags }),
    areas: Array.isArray(raw.areas) && raw.areas.length ? raw.areas : seeded.areas,
    availability:
      Array.isArray(raw.availability) && raw.availability.length
        ? raw.availability
        : seeded.availability,
    selectedFirmIds: Array.isArray(raw.selectedFirmIds)
      ? raw.selectedFirmIds
      : [],
  };
}

function seedFromExisting(): HubProfile {
  const profile = typeof window === "undefined" ? DEFAULT_PROFILE : loadProfile();
  const vault = typeof window === "undefined" ? { fields: {} } : loadVault();
  const housing = (vault.fields.housing ?? "").toLowerCase();
  const pets = (vault.fields.pets ?? "").trim();
  const tags: HubTags = {
    ...DEFAULT_HUB_TAGS,
    parent: profile.hasKids,
    homeowner: housing.includes("own") ? true : housing ? false : null,
    pets: pets ? !/^no\b|none/i.test(pets) : null,
    catOwner: /cat/i.test(pets) ? true : pets ? false : null,
    dogOwner: /dog/i.test(pets) ? true : pets ? false : null,
    devices: vault.fields.deviceOs ? [vault.fields.deviceOs] : [],
  };
  return {
    ...DEFAULT_HUB_PROFILE,
    email: profile.email,
    phone: profile.phone,
    fullName: vault.fields.fullName ?? "",
    age: profile.age,
    gender: profile.gender,
    zip: profile.zip,
    minPay: profile.minPay > 0 ? profile.minPay : "any",
    tags,
  };
}

export function saveHubProfile(profile: HubProfile): HubProfile {
  const next = { ...profile, updatedAt: new Date().toISOString() };
  writeJson(HUB_PROFILE_KEY, next);
  syncToExistingStores(next);
  return next;
}

/** Keep the older profile + vault in step so Copy next and the feed still work. */
function syncToExistingStores(hub: HubProfile): void {
  if (typeof window === "undefined") return;
  const profile = loadProfile();
  const nextProfile: Profile = {
    ...profile,
    email: hub.email || profile.email,
    phone: hub.phone || profile.phone,
    zip: hub.zip || profile.zip,
    age: hub.age === "" ? profile.age : hub.age,
    gender: hub.gender || profile.gender,
    hasKids: hub.tags.parent ?? profile.hasKids,
    minPay: hub.minPay === "any" ? 0 : hub.minPay,
    modality: hub.areas.includes("online")
      ? hub.areas.length === 1
        ? "remote"
        : "both"
      : "in-person",
  };
  saveProfile(nextProfile);

  const vault: VaultData = loadVault();
  const fields = { ...vault.fields };
  if (hub.fullName) fields.fullName = hub.fullName;
  if (hub.tags.homeowner === true) fields.housing = "Own";
  else if (hub.tags.homeowner === false && !fields.housing) fields.housing = "Rent";
  if (hub.tags.pets === false) fields.pets = "No pets";
  else if (hub.tags.catOwner && hub.tags.dogOwner) fields.pets = "Cat and dog";
  else if (hub.tags.catOwner) fields.pets = "Cat";
  else if (hub.tags.dogOwner) fields.pets = "Dog";
  else if (hub.tags.pets === true && !fields.pets) fields.pets = "Has pets";
  if (hub.tags.devices.length === 1) fields.deviceOs = hub.tags.devices[0];
  else if (hub.tags.devices.includes("iPhone") && hub.tags.devices.includes("Android")) {
    fields.deviceOs = "Both";
  } else if (hub.tags.devices.includes("iPhone")) fields.deviceOs = "iPhone (iOS)";
  else if (hub.tags.devices.includes("Android")) fields.deviceOs = "Android";
  saveVault({ fields, updatedAt: new Date().toISOString() });
}

export function loadHubFirms(): HubFirmMap {
  const raw = readJson<HubFirmMap>(HUB_FIRMS_KEY, {});
  const map = raw && typeof raw === "object" ? { ...raw } : {};
  const joined = typeof window === "undefined" ? {} : loadJoined();
  for (const [id, at] of Object.entries(joined)) {
    const hubId = id === "userinterviews" ? "userinterviews" : id;
    if (!map[hubId] || map[hubId].status === "not-started") {
      map[hubId] = { status: "joined", updatedAt: at };
    }
  }
  return map;
}

export function firmStatus(map: HubFirmMap, id: string): FirmJoinStatus {
  return map[id]?.status ?? "not-started";
}

export function setFirmStatus(id: string, status: FirmJoinStatus): HubFirmMap {
  const map = loadHubFirms();
  const record: FirmJoinRecord = { status, updatedAt: new Date().toISOString() };
  map[id] = record;
  writeJson(HUB_FIRMS_KEY, map);
  const key = joinedFirmsKey(id);
  if (status === "joined") setJoined(key, true);
  if (status === "skipped" || status === "not-started") setJoined(key, false);
  return map;
}

export function loadHubQueue(): HubQueue {
  const raw = readJson<Partial<HubQueue> | null>(HUB_QUEUE_KEY, null);
  if (!raw) return { ...EMPTY_HUB_QUEUE, skippedIds: [], applications: [] };
  return {
    skippedIds: Array.isArray(raw.skippedIds) ? raw.skippedIds : [],
    applications: Array.isArray(raw.applications) ? raw.applications : [],
  };
}

export function saveHubQueue(queue: HubQueue): HubQueue {
  writeJson(HUB_QUEUE_KEY, queue);
  return queue;
}

export function skipStudy(studyId: string): HubQueue {
  const q = loadHubQueue();
  if (!q.skippedIds.includes(studyId)) q.skippedIds = [...q.skippedIds, studyId];
  q.applications = q.applications.filter((a) => a.studyId !== studyId);
  return saveHubQueue(q);
}

export function unskipStudy(studyId: string): HubQueue {
  const q = loadHubQueue();
  q.skippedIds = q.skippedIds.filter((id) => id !== studyId);
  return saveHubQueue(q);
}

export function upsertApplication(app: HubApplication): HubQueue {
  const q = loadHubQueue();
  const idx = q.applications.findIndex((a) => a.studyId === app.studyId);
  const next = { ...app, updatedAt: new Date().toISOString() };
  if (idx >= 0) q.applications[idx] = next;
  else q.applications = [next, ...q.applications];
  q.skippedIds = q.skippedIds.filter((id) => id !== app.studyId);
  return saveHubQueue(q);
}

export function removeApplication(studyId: string): HubQueue {
  const q = loadHubQueue();
  q.applications = q.applications.filter((a) => a.studyId !== studyId);
  return saveHubQueue(q);
}

export function saveActivePacket(packet: SignupPacket | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!packet) localStorage.removeItem(HUB_PACKET_KEY);
    else localStorage.setItem(HUB_PACKET_KEY, JSON.stringify(packet));
    window.dispatchEvent(new Event(HUB_EVENT));
  } catch {
    /* ignore */
  }
}

export function loadActivePacket(): SignupPacket | null {
  return readJson<SignupPacket | null>(HUB_PACKET_KEY, null);
}
