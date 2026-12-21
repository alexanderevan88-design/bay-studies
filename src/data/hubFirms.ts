/**
 * Bay Area research firms for the hub Setup / My Firms flow.
 * Signup URLs come from docs/FIRM_SIGNUP_CHECKLIST.md and src/data/firms.ts.
 * Tips are practical notes from those docs — never invented join URLs.
 */

export type HubFirmTier = "high-volume" | "online-national" | "specialty";

export interface HubFirm {
  id: string;
  name: string;
  shortName: string;
  joinUrl: string;
  loginUrl?: string;
  tier: HubFirmTier;
  blurb: string;
  tips: string[];
  /** Match tokens against study.firm / firmDomain / applyUrl / matchedSourceId. */
  match: RegExp;
  /** True when studies usually sit behind a password portal. */
  portal?: boolean;
  /** Human must complete the screener (anti-generative-AI rules). */
  humanScreener?: boolean;
  /** Direct public screener links can close quickly. */
  fastClose?: boolean;
}

export const HUB_FIRM_TIER_LABELS: Record<HubFirmTier, string> = {
  "high-volume": "High-volume Bay Area",
  "online-national": "Online & National",
  specialty: "Specialty / Tech",
};

export const HUB_FIRMS: HubFirm[] = [
  {
    id: "curion",
    name: "Curion",
    shortName: "Curion",
    joinUrl: "https://curionpanelist.com/register",
    loginUrl: "https://curionpanelist.com/Portal/default",
    tier: "high-volume",
    blurb: "Product and taste tests at their Redwood City center.",
    tips: [
      "Pick Redwood City (San Francisco area) on signup.",
      "Screeners and time pickers sit behind the Curion password portal — log in, then search the study code.",
      "Bring a photo ID to check in at 350 Bridge Parkway.",
    ],
    match: /curion/,
    portal: true,
  },
  {
    id: "tasteocracy",
    name: "Tasteocracy",
    shortName: "Tasteocracy",
    joinUrl: "https://www.tasteocracy.com/become-tester",
    loginUrl: "https://myaccount.tasteocracy.com/",
    tier: "high-volume",
    blurb: "Taste tests in Livermore, plus some at-home product tests.",
    tips: [
      "Join the Local Panel and choose Livermore.",
      "In-person tests usually need a Tasteocracy login, then search the Test #.",
      "Some at-home tests use a direct Decipher screener that can close quickly.",
    ],
    match: /tasteocracy/,
    portal: true,
    fastClose: true,
  },
  {
    id: "nichols",
    name: "Nichols Research",
    shortName: "Nichols",
    joinUrl: "https://nicholsresearch.com/registration-form/",
    tier: "high-volume",
    blurb: "Focus groups around the Bay (Sunnyvale, Peninsula, East Bay, Oakland).",
    tips: [
      "Prefer San Jose / Peninsula / East Bay on the form.",
      "Nichols screeners often include an anti-generative-AI attestation — answer the screener yourself.",
      "Public SurveyMonkey links can close once they fill the group.",
    ],
    match: /nichols/,
    humanScreener: true,
    fastClose: true,
  },
  {
    id: "sago",
    name: "Focus Group by Sago",
    shortName: "Sago",
    joinUrl: "https://www.focusgroup.com/Account/Join",
    loginUrl: "https://www.focusgroup.com/",
    tier: "high-volume",
    blurb: "At-home product tests and online studies. Invites come by email.",
    tips: [
      "Choose a Bay Area metro when the profile asks.",
      "Sago screeners are per-member invites, so join first, then watch email.",
    ],
    match: /\bsago\b|focusgroup\.com|focus group/,
    portal: true,
  },
  {
    id: "fieldwork",
    name: "Fieldwork",
    shortName: "Fieldwork",
    joinUrl: "https://participate.fieldwork.com/Account/Register",
    loginUrl: "https://participate.fieldwork.com/Account/Login",
    tier: "high-volume",
    blurb: "Focus groups at their San Francisco Financial District office.",
    tips: [
      "Register and choose San Francisco as the nearest facility.",
      "After joining, log in and search the study code.",
    ],
    match: /fieldwork/,
    portal: true,
  },
  {
    id: "clc",
    name: "CLC",
    shortName: "CLC",
    joinUrl: "https://www.theclc.com/individualregistration.html",
    loginUrl: "https://my.theclc.com/",
    tier: "high-volume",
    blurb: "Taste, product, and UX studies in Pleasanton (East Bay).",
    tips: [
      "Use the same signup email you save in My Profile so invites are easy to find.",
      "Check email for a verification link after you register.",
    ],
    match: /\bclc\b|theclc|consumer learning|consumerlearningcenter/,
  },
  {
    id: "le-opinions",
    name: "L&E Opinions",
    shortName: "L&E",
    joinUrl:
      "https://www.leopinions.com/san-francisco-oakland-san-jose-ca-paid-studies/",
    tier: "high-volume",
    blurb: "SF–Oakland–San Jose metro studies, plus some online projects.",
    tips: [
      "Click Join Now and set metro to SF–Oakland–SJ.",
      "Some studies use a public screener page; joining still helps future invites.",
    ],
    match: /l&e|le opinions|leopinions|leresearch/,
  },
  {
    id: "hagen-sinclair",
    name: "Hagen/Sinclair",
    shortName: "Hagen/Sinclair",
    joinUrl: "https://hagensinclair.com/paid-research-studies-2/online-form/",
    tier: "high-volume",
    blurb: "Bay Area respondent database for focus groups and interviews.",
    tips: [
      "Confirmations often come from cynthia@hagensinclair.com.",
      "Watch email after you submit the online form.",
    ],
    match: /hagen|sinclair/,
  },
  {
    id: "nelson-recruiting",
    name: "Nelson Recruiting",
    shortName: "Nelson",
    joinUrl: "https://nelsonrecruiting.com/register-for-a-focus-group/",
    tier: "high-volume",
    blurb: "Bay Area focus groups. Registration includes a photo-ID step.",
    tips: [
      "Have a photo ID ready — Nelson asks you to register with ID.",
      "Photo ID is shown to the firm; Bay Studies never stores ID numbers.",
    ],
    match: /nelson/,
  },
  {
    id: "fleischman",
    name: "Fleischman Field Research",
    shortName: "Fleischman",
    joinUrl: "https://www.ffrsf.com/join-database/",
    tier: "high-volume",
    blurb: "SF Union Square facility for focus groups and UX.",
    tips: ["Join the respondent database if you are not already on their list."],
    match: /fleischman|ffrsf|probe market/,
  },
  {
    id: "userinterviews",
    name: "User Interviews",
    shortName: "User Interviews",
    joinUrl: "https://www.userinterviews.com/participants/signup",
    loginUrl: "https://www.userinterviews.com/accounts/signin",
    tier: "online-national",
    blurb: "Paid interviews and product feedback, often online.",
    tips: [
      "Project apply links are usually direct — you can apply study by study.",
      "Verify your email after signup.",
    ],
    match: /user interviews|userinterviews/,
  },
  {
    id: "google-ux",
    name: "Google UX Research",
    shortName: "Google UX",
    joinUrl: "https://userresearch.google.com/",
    tier: "online-national",
    blurb: "Public consumer UX panel; some Bay Area office sessions.",
    tips: ["Outreach often comes from userresearch@withgoogle.com."],
    match: /google ux|userresearch\.google|withgoogle/,
  },
  {
    id: "playtestcloud",
    name: "PlaytestCloud",
    shortName: "PlaytestCloud",
    joinUrl: "https://app.playtestcloud.com/signup",
    tier: "online-national",
    blurb: "Remote paid game playtests.",
    tips: ["Invites are remote — a phone or computer is usually enough."],
    match: /playtestcloud/,
  },
  {
    id: "salesforce",
    name: "Salesforce Research",
    shortName: "Salesforce",
    joinUrl: "https://uxresearch.my.site.com/uxsignup/",
    tier: "online-national",
    blurb: "UX / customer research, often remote.",
    tips: ["Email invites arrive after the UX signup form."],
    match: /salesforce/,
  },
  {
    id: "iq-research-sf",
    name: "IQ Research SF",
    shortName: "IQ Research",
    joinUrl: "https://www.iqrsf.com/participant-intake-form",
    tier: "online-national",
    blurb: "San Francisco qualitative intake for interviews and groups.",
    tips: ["The intake form asks profile questions up front — Copy next helps."],
    match: /iq research|iqrsf/,
  },
  {
    id: "wilkins-survey",
    name: "Wilkins Research",
    shortName: "Wilkins",
    joinUrl: "https://wilkinsresearch.com/join-our-panel/",
    tier: "online-national",
    blurb: "Panel signup for surveys and qualitative studies.",
    tips: ["Invite mail may come from wilkinssurvey.com."],
    match: /wilkins/,
  },
  {
    id: "vgm",
    name: "VGM",
    shortName: "VGM",
    joinUrl: "https://vgm.co/signup/",
    tier: "specialty",
    blurb: "Game research labs in South San Francisco, plus remote playtests.",
    tips: [
      "If the date-of-birth field fails on a phone, retry signup on a laptop.",
    ],
    match: /\bvgm\b/,
  },
  {
    id: "ea",
    name: "EA Playtesting",
    shortName: "EA",
    joinUrl: "https://www.ea.com/playtesting",
    tier: "specialty",
    blurb: "Playtests at the Redwood Shores campus.",
    tips: ["Create a Playtester profile for Redwood Shores sessions."],
    match: /\bea\b|ea playtest|ea.com/,
  },
  {
    id: "watchlab",
    name: "watchLAB",
    shortName: "watchLAB",
    joinUrl: "https://watchlab.com/sign-up/",
    tier: "specialty",
    blurb: "Qualitative recruiting in SF, Oakland, and San Jose.",
    tips: [
      "The join form may show a reCAPTCHA — complete it yourself.",
      "Screeners sometimes live on tfaforms.com.",
    ],
    match: /watchlab/,
  },
  {
    id: "bowen-research",
    name: "Bowen Research",
    shortName: "Bowen",
    joinUrl: "https://www.bowenresearch.com/sign-up.php",
    tier: "specialty",
    blurb: "Games and high-tech recruiting around the Bay.",
    tips: ["Mobile signup works; watch Gmail if a recruiter follows up."],
    match: /bowen/,
  },
  {
    id: "steele-recruiting",
    name: "Steele Recruiting",
    shortName: "Steele",
    joinUrl: "https://www.steele-recruiting.com/join-the-fun",
    tier: "specialty",
    blurb: "Gamer and playtest recruiting.",
    tips: ["The join page is a short Google Form."],
    match: /steele/,
  },
  {
    id: "satellite-research",
    name: "Satellite Research",
    shortName: "Satellite",
    joinUrl: "https://satelliteresearch.net/join/",
    tier: "specialty",
    blurb: "Independent Bay Area recruiting for groups and interviews.",
    tips: ["Join once so Claudia can match you to upcoming studies."],
    match: /satellite/,
  },
  {
    id: "meta-arvr",
    name: "Meta AR/VR Research",
    shortName: "Meta AR/VR",
    joinUrl: "https://www.meta.com/research/ar-vr-panel/",
    tier: "specialty",
    blurb: "AR/VR research panel, sometimes onsite near Menlo Park.",
    tips: [
      "This is the public AR/VR panel, not the Viewpoints app.",
      "Onsite sessions often ask for a photo ID at check-in.",
    ],
    match: /meta ar|ar-vr|arvr-research/,
  },
];

export const HUB_FIRM_IDS = HUB_FIRMS.map((f) => f.id);

export function hubFirmById(id: string): HubFirm | undefined {
  return HUB_FIRMS.find((f) => f.id === id);
}

export function hubFirmsInTier(tier: HubFirmTier): HubFirm[] {
  return HUB_FIRMS.filter((f) => f.tier === tier);
}

export function matchHubFirm(study: {
  firm: string;
  firmDomain?: string;
  applyUrl?: string;
  matchedSourceId?: string;
}): HubFirm | undefined {
  const hay = `${study.firm} ${study.firmDomain ?? ""} ${study.applyUrl ?? ""} ${
    study.matchedSourceId ?? ""
  }`.toLowerCase();
  return HUB_FIRMS.find((f) => f.match.test(hay));
}

/** Map hub firm ids onto the existing joined-firms keys used by the public feed. */
export function joinedFirmsKey(hubId: string): string {
  if (hubId === "userinterviews") return "userinterviews";
  if (hubId === "sago") return "sago";
  return hubId;
}
