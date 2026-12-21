"use client";

import { GENDER_LABELS, type Gender } from "@/lib/types";
import {
  DEVICE_OPTIONS,
  HUB_AREA_LABELS,
  HUB_AVAILABILITY_LABELS,
  HUB_TAG_LABELS,
  type HubArea,
  type HubAvailability,
  type HubProfile,
  type HubTagKey,
  type HubTri,
} from "@/lib/hubTypes";
import { HubField, hubInputClass } from "./HubCopy";

const AREAS = Object.keys(HUB_AREA_LABELS) as HubArea[];
const WINDOWS = Object.keys(HUB_AVAILABILITY_LABELS) as HubAvailability[];
const TAGS: HubTagKey[] = [
  "homeowner",
  "parent",
  "poolOwner",
  "pets",
  "catOwner",
  "dogOwner",
  "sensitiveSkin",
];
const GENDERS = Object.keys(GENDER_LABELS) as Exclude<Gender, "">[];
const PAY_OPTIONS: { id: HubProfile["minPay"]; label: string }[] = [
  { id: "any", label: "Any pay if online or nearby" },
  { id: 40, label: "$40+" },
  { id: 75, label: "$75+" },
  { id: 100, label: "$100+" },
  { id: 150, label: "$150+" },
];

export function HubProfileForm({
  profile,
  onChange,
}: {
  profile: HubProfile;
  onChange: (partial: Partial<HubProfile>) => void;
}) {
  const toggleArea = (area: HubArea) => {
    const has = profile.areas.includes(area);
    onChange({
      areas: has ? profile.areas.filter((a) => a !== area) : [...profile.areas, area],
    });
  };
  const toggleWindow = (w: HubAvailability) => {
    const has = profile.availability.includes(w);
    onChange({
      availability: has
        ? profile.availability.filter((x) => x !== w)
        : [...profile.availability, w],
    });
  };
  const toggleDevice = (d: string) => {
    const has = profile.tags.devices.includes(d);
    onChange({
      tags: {
        ...profile.tags,
        devices: has
          ? profile.tags.devices.filter((x) => x !== d)
          : [...profile.tags.devices, d],
      },
    });
  };
  const setTri = (tag: HubTagKey, value: HubTri) => {
    onChange({ tags: { ...profile.tags, [tag]: value } });
  };

  return (
    <div className="space-y-5">
      <p className="text-sm leading-relaxed text-muted">
        Saved on this phone only. We never ask for an SSN, government ID number,
        or payment card.
      </p>

      <HubField label="Full name">
        <input
          className={hubInputClass}
          value={profile.fullName}
          onChange={(e) => onChange({ fullName: e.target.value })}
          placeholder="First and last name"
          autoComplete="name"
        />
      </HubField>
      <HubField label="Signup email">
        <input
          className={hubInputClass}
          type="email"
          value={profile.email}
          onChange={(e) => onChange({ email: e.target.value })}
          placeholder="you@email.com"
          autoComplete="email"
        />
      </HubField>
      <HubField label="Phone">
        <input
          className={hubInputClass}
          type="tel"
          value={profile.phone}
          onChange={(e) => onChange({ phone: e.target.value })}
          placeholder="Optional"
          autoComplete="tel"
        />
      </HubField>
      <div className="grid grid-cols-2 gap-3">
        <HubField label="City">
          <input
            className={hubInputClass}
            value={profile.city}
            onChange={(e) => onChange({ city: e.target.value })}
            placeholder="Oakland"
          />
        </HubField>
        <HubField label="ZIP">
          <input
            className={hubInputClass}
            inputMode="numeric"
            value={profile.zip}
            onChange={(e) => onChange({ zip: e.target.value })}
            placeholder="94612"
          />
        </HubField>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <HubField label="Age">
          <input
            className={hubInputClass}
            inputMode="numeric"
            value={profile.age === "" ? "" : String(profile.age)}
            onChange={(e) => {
              const n = e.target.value.trim();
              onChange({ age: n === "" ? "" : Number(n) || "" });
            }}
            placeholder="32"
          />
        </HubField>
        <HubField label="Gender">
          <select
            className={hubInputClass}
            value={profile.gender}
            onChange={(e) => onChange({ gender: e.target.value as Gender })}
          >
            <option value="">Select</option>
            {GENDERS.map((g) => (
              <option key={g} value={g}>
                {GENDER_LABELS[g]}
              </option>
            ))}
          </select>
        </HubField>
      </div>

      <fieldset>
        <legend className="text-[13px] font-semibold text-ink">Minimum pay</legend>
        <div className="mt-2 grid gap-2">
          {PAY_OPTIONS.map((opt) => (
            <Choice
              key={String(opt.id)}
              selected={profile.minPay === opt.id}
              label={opt.label}
              onClick={() => onChange({ minPay: opt.id })}
            />
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-[13px] font-semibold text-ink">Preferred areas</legend>
        <div className="mt-2 grid gap-2">
          {AREAS.map((area) => (
            <Choice
              key={area}
              selected={profile.areas.includes(area)}
              label={HUB_AREA_LABELS[area]}
              onClick={() => toggleArea(area)}
            />
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-[13px] font-semibold text-ink">Usual availability</legend>
        <div className="mt-2 grid gap-2">
          {WINDOWS.map((w) => (
            <Choice
              key={w}
              selected={profile.availability.includes(w)}
              label={HUB_AVAILABILITY_LABELS[w]}
              onClick={() => toggleWindow(w)}
            />
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-[13px] font-semibold text-ink">
          Eligibility tags
        </legend>
        <p className="mt-1 text-xs text-muted">
          Used to pre-qualify you. Leave blank until a study asks.
        </p>
        <div className="mt-2 space-y-2">
          {TAGS.map((tag) => (
            <div
              key={tag}
              className="flex items-center justify-between gap-2 rounded-[14px] border border-line bg-white px-3 py-2"
            >
              <span className="text-sm font-semibold text-ink">
                {HUB_TAG_LABELS[tag]}
              </span>
              <div className="flex gap-1">
                <Mini
                  label="Yes"
                  active={profile.tags[tag] === true}
                  onClick={() => setTri(tag, true)}
                />
                <Mini
                  label="No"
                  active={profile.tags[tag] === false}
                  onClick={() => setTri(tag, false)}
                />
              </div>
            </div>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-[13px] font-semibold text-ink">Devices</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {DEVICE_OPTIONS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => toggleDevice(d)}
              className={`min-h-11 rounded-full border px-3 text-sm font-semibold ${
                profile.tags.devices.includes(d)
                  ? "border-bridge bg-bridge-tint text-bridge-dark"
                  : "border-line bg-white text-ink"
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

function Choice({
  selected,
  label,
  onClick,
}: {
  selected: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-12 items-center rounded-xl border px-4 text-left text-sm font-semibold ${
        selected
          ? "border-bridge bg-bridge-tint text-ink"
          : "border-line bg-white text-ink"
      }`}
    >
      {label}
    </button>
  );
}

function Mini({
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
      className={`min-h-11 min-w-11 rounded-lg px-3 text-sm font-bold ${
        active ? "bg-bridge text-white" : "bg-fog text-ink"
      }`}
    >
      {label}
    </button>
  );
}
