/**
 * Hub pre-qualification: portal vs direct access, remote area matching,
 * Tasteocracy Decipher links, and Today session dates.
 * Run: npm run test:hub
 */
import assert from "node:assert/strict";
import {
  isDirectScreenerUrl,
  isPortalLoginStudy,
  prequalifyStudy,
} from "../src/lib/hubPrequal";
import { studyHasSessionToday } from "../src/lib/hubSlots";
import { DEFAULT_HUB_PROFILE, type HubFirmMap, type HubProfile } from "../src/lib/hubTypes";
import type { Study } from "../src/lib/types";

function study(partial: Partial<Study> & Pick<Study, "id" | "firm" | "applyUrl">): Study {
  return {
    firmDomain: "",
    verified: true,
    pay: 75,
    durationMinutes: 45,
    type: "product-taste",
    modality: "in-person",
    location: "Oakland",
    metro: ["oakland"],
    when: "Weekday afternoons",
    eligibility: { notes: "" },
    description: "A Bay Area research session.",
    title: partial.title ?? "Bay Area study",
    ...partial,
  };
}

const joined = (id: string): HubFirmMap => ({
  [id]: { status: "joined", updatedAt: "2026-12-01T00:00:00.000Z" },
});

const profile = (patch: Partial<HubProfile> = {}): HubProfile => ({
  ...DEFAULT_HUB_PROFILE,
  setupComplete: true,
  age: 34,
  gender: "woman",
  email: "pat@example.com",
  ...patch,
});

// Remote studies match only when "online" is actually selected.
{
  const remote = study({
    id: "remote-1",
    firm: "User Interviews",
    firmDomain: "userinterviews.com",
    applyUrl: "https://www.userinterviews.com/projects/abc/apply",
    modality: "remote",
    location: "Online",
    metro: [],
  });
  const eastBayOnly = prequalifyStudy(
    remote,
    profile({ areas: ["east-bay"] }),
    {}
  );
  assert.equal(
    eastBayOnly.failReasons.some((r) => /online/i.test(r)),
    true,
    "remote study should fail when Online is not in preferred areas"
  );
  assert.equal(eastBayOnly.bucket, "no-fit");

  const withOnline = prequalifyStudy(
    remote,
    profile({ areas: ["east-bay", "online"] }),
    joined("userinterviews")
  );
  assert.equal(
    withOnline.failReasons.some((r) => /online/i.test(r)),
    false,
    "remote study should match when Online is selected"
  );
}

// Tasteocracy Decipher links are direct screeners, even if the user has not joined.
{
  const decipher = study({
    id: "taste-decipher",
    firm: "Tasteocracy",
    firmDomain: "tasteocracy.com",
    applyUrl: "https://survey.decipherinc.com/survey/selfserve/taste/food",
    title: "At-home snack test",
  });
  assert.equal(isDirectScreenerUrl(decipher.applyUrl), true);
  assert.equal(isPortalLoginStudy(decipher), false);
  const result = prequalifyStudy(decipher, profile(), {});
  assert.equal(result.directLink, true);
  assert.equal(result.portalLogin, false);
  assert.equal(result.accessKind, "direct");
  assert.notEqual(
    result.bucket,
    "join-firm",
    "Tasteocracy Decipher links must not force join-firm"
  );
}

// Tasteocracy portal / become-tester stays a portal login.
{
  const portal = study({
    id: "taste-portal",
    firm: "Tasteocracy",
    firmDomain: "tasteocracy.com",
    applyUrl: "https://www.tasteocracy.com/become-tester",
  });
  const result = prequalifyStudy(portal, profile(), {});
  assert.equal(result.portalLogin, true);
  assert.equal(result.directLink, false);
  assert.equal(result.bucket, "join-firm");
}

// Curion, Sago, and L&E FacilityManagerPlus are portal sign-in.
{
  const curion = prequalifyStudy(
    study({
      id: "curion-1",
      firm: "Curion",
      firmDomain: "curioninsights.com",
      applyUrl: "https://curioninsights.com/",
    }),
    profile(),
    joined("curion")
  );
  assert.equal(curion.portalLogin, true);
  assert.equal(curion.bucket, "ready");

  const sago = prequalifyStudy(
    study({
      id: "sago-1",
      firm: "Focus Group (Sago)",
      firmDomain: "focusgroup.com",
      applyUrl: "https://www.focusgroup.com/Account/Join",
      modality: "remote",
      metro: [],
    }),
    profile({ areas: ["online"] }),
    joined("sago")
  );
  assert.equal(sago.portalLogin, true);

  const le = prequalifyStudy(
    study({
      id: "le-1",
      firm: "L&E Opinions",
      firmDomain: "leopinions.com",
      applyUrl:
        "https://participant.facilitymanagerplus.com/StudyDetails.aspx?k=bd737f8b-3378-4eb7-987b-1b8560aab11e",
      location: "San Francisco, CA",
      metro: ["sf"],
    }),
    profile({ areas: ["oakland-sf"] }),
    joined("le-opinions")
  );
  assert.equal(le.portalLogin, true, "L&E FacilityManagerPlus is a portal login");
}

// Nichols SurveyMonkey stays a direct screener.
{
  const nichols = prequalifyStudy(
    study({
      id: "nichols-1",
      firm: "Nichols Research",
      firmDomain: "nicholsresearch.com",
      applyUrl: "https://www.surveymonkey.com/r/26-6427",
    }),
    profile(),
    {}
  );
  assert.equal(nichols.portalLogin, false);
  assert.equal(nichols.directLink, true);
}

// Today badge helper.
{
  const now = new Date(2026, 11, 21); // Dec 21, 2026 local
  const todayStudy = study({
    id: "today-1",
    firm: "Curion",
    applyUrl: "https://curioninsights.com/",
    when: "Monday, December 21st — Sessions available from 9:00 AM - 4:15 PM",
  });
  const later = study({
    id: "later-1",
    firm: "Curion",
    applyUrl: "https://curioninsights.com/",
    when: "Tuesday, December 22nd — Sessions available from 9:00 AM - 4:15 PM",
  });
  assert.equal(studyHasSessionToday(todayStudy, now), true);
  assert.equal(studyHasSessionToday(later, now), false);
}

console.log("hub-prequal tests passed");
