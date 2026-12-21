const { describe, it, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { loadDom, loadEngine } = require("./helpers");

const SAMPLE = {
  fullName: "Alex Rivera",
  email: "alex@example.com",
  phone: "5105550100",
  city: "Oakland",
  state: "CA",
  zip: "94612",
  age: 34,
  gender: "woman",
  streetAddress: "123 Broadway",
  education: "Bachelor's degree",
  employment: "Employed full-time",
  maritalStatus: "Single",
  tags: {
    parent: true,
    homeowner: false,
    poolOwner: false,
    pets: true,
    catOwner: true,
    dogOwner: false,
    devices: ["iPhone"],
  },
};

describe("field matching", () => {
  beforeEach(() => {
    loadDom(`
      <label for="email">Email address</label>
      <input id="email" name="email" autocomplete="email" />
      <input id="zip" name="zipcode" placeholder="ZIP code" />
      <input id="first" name="first_name" />
    `);
  });

  it("matches email, ZIP, and first name from labels and attributes", () => {
    const { Match } = loadEngine();
    assert.equal(Match.matchField(document.getElementById("email")).key, "email");
    assert.equal(Match.matchField(document.getElementById("zip")).key, "zip");
    assert.equal(Match.matchField(document.getElementById("first")).key, "firstName");
  });
});

describe("fill engine", () => {
  it("fills standard and React-style inputs and fires events", () => {
    loadDom(`
      <form>
        <label for="name">Full name</label>
        <input id="name" name="name" />
        <label for="email">Email</label>
        <input id="email" type="email" />
        <label for="zip">ZIP</label>
        <input id="zip" />
        <label>Gender
          <select id="gender" name="gender">
            <option value="">Select</option>
            <option value="f">Female</option>
            <option value="m">Male</option>
          </select>
        </label>
        <fieldset>
          <legend>Are you a parent?</legend>
          <label><input type="radio" name="parent" value="yes" /> Yes</label>
          <label><input type="radio" name="parent" value="no" /> No</label>
        </fieldset>
      </form>
    `);
    const { Fill, Profile } = loadEngine();
    const email = document.getElementById("email");
    const events = [];
    email.addEventListener("input", () => events.push("input"));
    email.addEventListener("change", () => events.push("change"));
    email.addEventListener("blur", () => events.push("blur"));

    const result = Fill.fillDocument(document, Profile.normalizeProfile(SAMPLE));
    assert.equal(document.getElementById("name").value, "Alex Rivera");
    assert.equal(email.value, "alex@example.com");
    assert.equal(document.getElementById("zip").value, "94612");
    assert.equal(document.getElementById("gender").value, "f");
    assert.equal(document.querySelector('input[name="parent"][value="yes"]').checked, true);
    assert.ok(result.filledCount >= 4);
    assert.ok(events.includes("input"));
    assert.ok(events.includes("change"));
    assert.ok(events.includes("blur"));
  });

  it("never checks anti-AI or consent boxes and never clicks Submit", () => {
    loadDom(`
      <form>
        <label for="email">Email</label>
        <input id="email" />
        <label>
          <input id="ai" type="checkbox" name="ai" />
          I confirm I did not use generative AI to complete this screener
        </label>
        <label>
          <input id="honest" type="checkbox" name="honest" />
          I agree that my answers are honest and truthful
        </label>
        <label>
          <input id="terms" type="checkbox" name="terms" />
          I agree to the terms of service and consent
        </label>
        <label for="why">Why do you want to join this study?</label>
        <textarea id="why" required></textarea>
        <button id="submit" type="submit">Submit</button>
        <button id="next" type="button">Next</button>
      </form>
    `);
    const { Fill, Profile } = loadEngine();
    let submitClicks = 0;
    let nextClicks = 0;
    document.getElementById("submit").addEventListener("click", () => {
      submitClicks += 1;
    });
    document.getElementById("next").addEventListener("click", () => {
      nextClicks += 1;
    });
    document.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      submitClicks += 1;
    });

    Fill.fillDocument(document, Profile.normalizeProfile(SAMPLE));

    assert.equal(document.getElementById("email").value, "alex@example.com");
    assert.equal(document.getElementById("ai").checked, false);
    assert.equal(document.getElementById("honest").checked, false);
    assert.equal(document.getElementById("terms").checked, false);
    assert.equal(document.getElementById("why").value, "");
    assert.equal(submitClicks, 0);
    assert.equal(nextClicks, 0);
  });

  it("does not fill password, SSN, or card fields", () => {
    loadDom(`
      <label for="pw">Password</label>
      <input id="pw" type="password" />
      <label for="ssn">Social Security Number</label>
      <input id="ssn" name="ssn" />
      <label for="cc">Credit card number</label>
      <input id="cc" autocomplete="cc-number" />
    `);
    const { Fill, Profile } = loadEngine();
    Fill.fillDocument(
      document,
      Profile.normalizeProfile({ ...SAMPLE, password: "nope", ssn: "000" })
    );
    assert.equal(document.getElementById("pw").value, "");
    assert.equal(document.getElementById("ssn").value, "");
    assert.equal(document.getElementById("cc").value, "");
  });
});

describe("profile safety", () => {
  it("strips blocked keys and reads Hub localStorage", () => {
    loadDom("<div></div>");
    const { Profile } = loadEngine();
    const store = {
      data: {
        "bay-studies-hub-profile-v1": JSON.stringify({
          fullName: "Alex Rivera",
          email: "alex@example.com",
          zip: "94612",
          tags: { parent: true, devices: ["iPhone"] },
        }),
        "bay-studies-hub-firms-v1": JSON.stringify({
          curion: { status: "joined", updatedAt: "2026-12-01T00:00:00.000Z" },
        }),
      },
      getItem(k) {
        return this.data[k] || null;
      },
    };
    const payload = Profile.readHubFromLocalStorage(store);
    assert.equal(payload.profile.fullName, "Alex Rivera");
    assert.equal(payload.profile.firstName, "Alex");
    assert.equal(payload.firms.curion.status, "joined");
    const cleaned = Profile.stripBlocked({ email: "a@b.c", password: "x", ssn: "1" });
    assert.equal(cleaned.email, "a@b.c");
    assert.equal(cleaned.password, undefined);
    assert.equal(cleaned.ssn, undefined);
  });
});
