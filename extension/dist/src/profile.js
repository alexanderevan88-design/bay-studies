/**
 * Bay Studies extension profile.
 * Compatible with /hub localStorage keys. Never stores passwords, SSNs,
 * government ID numbers, or payment cards.
 */
(function (root) {
  const HUB_PROFILE_KEY = "bay-studies-hub-profile-v1";
  const HUB_FIRMS_KEY = "bay-studies-hub-firms-v1";
  const HUB_QUEUE_KEY = "bay-studies-hub-queue-v1";
  const VAULT_KEY = "bay-studies-vault-v1";
  const PUBLIC_PROFILE_KEY = "bay-studies-profile-v1";

  const BLOCKED_KEY_RE =
    /pass(word)?|ssn|social.?security|credit.?card|card.?number|cvv|cvc|iban|routing|account.?number|passport|driver.?s?.?licen[cs]e|gov(ernment)?.?id|pin\b/i;

  const DEFAULT_TAGS = {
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

  const DEFAULT_PROFILE = {
    minPay: "any",
    areas: ["online", "east-bay", "oakland-sf", "peninsula", "south-bay"],
    email: "",
    phone: "",
    fullName: "",
    firstName: "",
    lastName: "",
    availability: [
      "weekday-mornings",
      "weekday-afternoons",
      "weekday-evenings",
      "weekends",
    ],
    age: "",
    birthYear: "",
    gender: "",
    city: "",
    state: "CA",
    zip: "",
    streetAddress: "",
    education: "",
    employment: "",
    maritalStatus: "",
    vehicle: "",
    interests: "",
    tags: { ...DEFAULT_TAGS, devices: [] },
    setupComplete: false,
    selectedFirmIds: [],
    updatedAt: "",
  };

  function splitName(fullName) {
    const parts = String(fullName || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length === 0) return { firstName: "", lastName: "" };
    if (parts.length === 1) return { firstName: parts[0], lastName: "" };
    return { firstName: parts[0], lastName: parts.slice(1).join(" ") };
  }

  function stripBlocked(value) {
    if (!value || typeof value !== "object") return value;
    if (Array.isArray(value)) return value.map(stripBlocked);
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (BLOCKED_KEY_RE.test(k)) continue;
      out[k] = stripBlocked(v);
    }
    return out;
  }

  function mergeTags(raw) {
    const devices = Array.isArray(raw && raw.devices) ? raw.devices.slice() : [];
    return { ...DEFAULT_TAGS, ...(raw || {}), devices };
  }

  function normalizeProfile(raw) {
    const src = stripBlocked(raw && typeof raw === "object" ? raw : {});
    const tags = mergeTags(src.tags);
    const names = splitName(src.fullName || [src.firstName, src.lastName].filter(Boolean).join(" "));
    const age = src.age === "" || src.age == null ? "" : Number(src.age) || "";
    return {
      ...DEFAULT_PROFILE,
      ...src,
      tags,
      age,
      firstName: src.firstName || names.firstName,
      lastName: src.lastName || names.lastName,
      fullName: src.fullName || [names.firstName, names.lastName].filter(Boolean).join(" "),
      areas: Array.isArray(src.areas) ? src.areas : DEFAULT_PROFILE.areas.slice(),
      availability: Array.isArray(src.availability)
        ? src.availability
        : DEFAULT_PROFILE.availability.slice(),
      selectedFirmIds: Array.isArray(src.selectedFirmIds) ? src.selectedFirmIds : [],
    };
  }

  function yesNo(tri) {
    if (tri === true) return "Yes";
    if (tri === false) return "No";
    return "";
  }

  function genderLabel(gender) {
    if (gender === "woman") return "Woman";
    if (gender === "man") return "Man";
    if (gender === "nonbinary") return "Non-binary";
    if (gender === "prefer-not") return "Prefer not to say";
    return gender || "";
  }

  /** Flatten saved facts the fill engine is allowed to use. Blank = skip. */
  function fillValues(profile) {
    const p = normalizeProfile(profile);
    const pets =
      p.tags.pets === true
        ? p.tags.catOwner && p.tags.dogOwner
          ? "Cat and dog"
          : p.tags.catOwner
            ? "Cat"
            : p.tags.dogOwner
              ? "Dog"
              : "Yes"
        : p.tags.pets === false
          ? "No"
          : "";
    return {
      fullName: p.fullName,
      firstName: p.firstName,
      lastName: p.lastName,
      email: p.email,
      phone: p.phone,
      streetAddress: p.streetAddress,
      city: p.city,
      state: p.state,
      zip: p.zip,
      age: p.age === "" ? "" : String(p.age),
      birthYear: p.birthYear === "" ? "" : String(p.birthYear),
      gender: genderLabel(p.gender),
      genderRaw: p.gender,
      education: p.education,
      employment: p.employment,
      maritalStatus: p.maritalStatus,
      parent: yesNo(p.tags.parent),
      homeowner: yesNo(p.tags.homeowner),
      pool: yesNo(p.tags.poolOwner),
      pets,
      catOwner: yesNo(p.tags.catOwner),
      dogOwner: yesNo(p.tags.dogOwner),
      devices: (p.tags.devices || []).join(", "),
      deviceList: p.tags.devices || [],
      vehicle: p.vehicle,
      interests: p.interests,
    };
  }

  function readJson(storage, key, fallback) {
    try {
      const raw = storage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  /**
   * Read /hub (and sibling vault/profile) from a Bay Studies origin.
   * Quick-check answers live on hub profile tags. Joined firms live in the firms map.
   */
  function readHubFromLocalStorage(storage) {
    const hub = readJson(storage, HUB_PROFILE_KEY, null);
    const firms = readJson(storage, HUB_FIRMS_KEY, {});
    const vault = readJson(storage, VAULT_KEY, { fields: {} });
    const pub = readJson(storage, PUBLIC_PROFILE_KEY, {});
    const queue = readJson(storage, HUB_QUEUE_KEY, { skippedIds: [], applications: [] });
    const fields = (vault && vault.fields) || {};
    const merged = normalizeProfile({
      ...(hub || {}),
      email: (hub && hub.email) || pub.email || "",
      phone: (hub && hub.phone) || pub.phone || "",
      zip: (hub && hub.zip) || pub.zip || "",
      age: hub && hub.age !== "" && hub.age != null ? hub.age : pub.age || "",
      gender: (hub && hub.gender) || pub.gender || "",
      fullName: (hub && hub.fullName) || fields.fullName || "",
      streetAddress: fields.streetAddress || "",
      education: fields.education || "",
      maritalStatus: fields.maritalStatus || "",
      vehicle: fields.vehicle || "",
      interests: fields.hobbies || "",
      employment: pub.employment || "",
    });
    if (fields.deviceOs && (!merged.tags.devices || !merged.tags.devices.length)) {
      merged.tags.devices = [fields.deviceOs];
    }
    return {
      profile: merged,
      firms: stripBlocked(firms && typeof firms === "object" ? firms : {}),
      queueMeta: {
        skippedCount: Array.isArray(queue.skippedIds) ? queue.skippedIds.length : 0,
        applicationCount: Array.isArray(queue.applications) ? queue.applications.length : 0,
      },
      syncedAt: new Date().toISOString(),
      source: "hub",
    };
  }

  function exportPayload(state) {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      profile: normalizeProfile(state.profile),
      firms: stripBlocked(state.firms || {}),
    };
  }

  function importPayload(raw) {
    const data = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!data || typeof data !== "object") throw new Error("JSON must be an object");
    const profile = normalizeProfile(data.profile || data);
    return {
      profile,
      firms: stripBlocked(data.firms && typeof data.firms === "object" ? data.firms : {}),
      syncedAt: new Date().toISOString(),
      source: "import",
    };
  }

  const api = {
    HUB_PROFILE_KEY,
    HUB_FIRMS_KEY,
    HUB_QUEUE_KEY,
    VAULT_KEY,
    DEFAULT_PROFILE,
    DEFAULT_TAGS,
    BLOCKED_KEY_RE,
    splitName,
    stripBlocked,
    normalizeProfile,
    fillValues,
    readHubFromLocalStorage,
    exportPayload,
    importPayload,
    genderLabel,
  };

  root.BayStudiesProfile = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
