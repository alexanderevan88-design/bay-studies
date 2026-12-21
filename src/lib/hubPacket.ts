import { studyCode, cleanTitle, payBadge, lengthLabel } from "./display";
import { copyText } from "./copyNext";
import type { HubProfile, SignupPacket, StudySnapshot } from "./hubTypes";
import { snapshotToStudy } from "./hubTypes";
import { saveActivePacket } from "./hubStore";

const GOV_ID = /ssn|social.?security|license|licence|passport|tax.?id|itin|government.?id/i;

export function buildSignupPacket(opts: {
  snapshot: StudySnapshot;
  profile: HubProfile;
  chosenSlots: string[];
  studyAnswers: Record<string, string>;
  firmNotes: string[];
}): SignupPacket {
  const study = snapshotToStudy(opts.snapshot);
  const code = studyCode(study);
  const pay = payBadge(study);
  const length = lengthLabel(study);
  const fields: SignupPacket["fields"] = [];
  const push = (key: string, label: string, value: string) => {
    if (!value.trim() || GOV_ID.test(key) || GOV_ID.test(label)) return;
    fields.push({ key, label, value: value.trim() });
  };

  const name = opts.profile.fullName.trim();
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    push("firstName", "First name", parts.slice(0, -1).join(" "));
    push("lastName", "Last name", parts[parts.length - 1]);
  }
  push("fullName", "Full name", name);
  push("email", "Signup email", opts.profile.email);
  push("phone", "Phone", opts.profile.phone);
  push("city", "City", opts.profile.city);
  push("zip", "ZIP", opts.profile.zip);
  if (opts.profile.age !== "") push("age", "Age", String(opts.profile.age));
  if (opts.profile.gender) push("gender", "Gender", opts.profile.gender);
  if (opts.profile.tags.homeowner != null) {
    push("homeowner", "Homeowner", opts.profile.tags.homeowner ? "Yes" : "No");
  }
  if (opts.profile.tags.parent != null) {
    push("parent", "Parent / kids at home", opts.profile.tags.parent ? "Yes" : "No");
  }
  if (opts.profile.tags.poolOwner != null) {
    push("poolOwner", "Pool owner", opts.profile.tags.poolOwner ? "Yes" : "No");
  }
  if (opts.profile.tags.pets != null) {
    push("pets", "Pets", opts.profile.tags.pets ? "Yes" : "No");
  }
  if (opts.profile.tags.devices.length) {
    push("devices", "Devices", opts.profile.tags.devices.join(", "));
  }
  push("pay", "Pay", pay.text);
  if (length) push("length", "Length", length);
  push("when", "Listed window", opts.snapshot.when);
  if (opts.chosenSlots.length) {
    push("slots", "Preferred times", opts.chosenSlots.join("; "));
  }
  if (code) push("studyCode", "Study code", code);
  push("applyUrl", "Screener / portal", opts.snapshot.applyUrl);

  const packet: SignupPacket = {
    studyId: opts.snapshot.id,
    generatedAt: new Date().toISOString(),
    studyTitle: cleanTitle(study),
    firm: opts.snapshot.firm,
    studyCode: code,
    applyUrl: opts.snapshot.applyUrl,
    portalNote: opts.snapshot.portalNote ?? null,
    chosenSlots: opts.chosenSlots,
    fields,
    studyAnswers: Object.entries(opts.studyAnswers)
      .filter(([, answer]) => answer.trim())
      .map(([prompt, answer]) => ({ prompt, answer })),
    firmNotes: opts.firmNotes,
  };
  saveActivePacket(packet);
  return packet;
}

export function packetPlainText(packet: SignupPacket): string {
  const lines = [
    `${packet.studyTitle} · ${packet.firm}`,
    packet.studyCode ? `Study code: ${packet.studyCode}` : "",
    packet.chosenSlots.length ? `Preferred times: ${packet.chosenSlots.join("; ")}` : "",
    "",
    ...packet.fields.map((f) => `${f.label}: ${f.value}`),
    ...packet.studyAnswers.map((a) => `${a.prompt}: ${a.answer}`),
    "",
    packet.applyUrl,
  ];
  return lines.filter((l, i) => l !== "" || i === 3).join("\n");
}

export async function copyPacketAll(packet: SignupPacket): Promise<boolean> {
  return copyText(packetPlainText(packet));
}
