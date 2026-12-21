/**
 * Fill engine: writes only saved factual profile values, dispatches
 * input/change/blur, never clicks Submit/Next, never checks attestations.
 */
(function (root) {
  const Profile = root.BayStudiesProfile || (typeof require !== "undefined" ? require("./profile.js") : null);
  const Safety = root.BayStudiesSafety || (typeof require !== "undefined" ? require("./safety.js") : null);
  const Match = root.BayStudiesMatch || (typeof require !== "undefined" ? require("./match.js") : null);

  const FILLED_ATTR = "data-bay-studies-filled";
  const NEED_ATTR = "data-bay-studies-need";

  function nativeSet(el, value) {
    const proto =
      el instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : el instanceof HTMLSelectElement
          ? HTMLSelectElement.prototype
          : HTMLInputElement.prototype;
    const desc = Object.getOwnPropertyDescriptor(proto, "value");
    if (desc && desc.set) desc.set.call(el, value);
    else el.value = value;
  }

  function fire(el) {
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.dispatchEvent(new Event("blur", { bubbles: true }));
    try {
      el.dispatchEvent(new InputEvent("input", { bubbles: true, data: el.value }));
    } catch {
      /* InputEvent may be missing in older test DOMs */
    }
  }

  function currentValue(el) {
    const type = (el.type || "").toLowerCase();
    if (type === "checkbox" || type === "radio") return el.checked ? el.value || "on" : "";
    return (el.value || "").trim();
  }

  function markFilled(el) {
    el.setAttribute(FILLED_ATTR, "1");
    el.style.outline = "2px solid #17643F";
    el.style.outlineOffset = "2px";
  }

  function markNeed(el) {
    el.setAttribute(NEED_ATTR, "1");
    el.style.outline = "2px solid #F2A93B";
    el.style.outlineOffset = "2px";
  }

  function fillText(el, value) {
    if (!value) return false;
    if (currentValue(el)) return false;
    nativeSet(el, value);
    fire(el);
    markFilled(el);
    return true;
  }

  function fillSelect(el, value, key) {
    if (!value) return false;
    if (el.value && el.selectedIndex > 0) return false;
    const options = Array.from(el.options || []);
    const hit = options.find((o) => Match.optionMatches(o.text || o.label || o.value, value, key));
    if (!hit) return false;
    nativeSet(el, hit.value);
    fire(el);
    markFilled(el);
    return true;
  }

  function groupInputs(doc, el) {
    const name = el.name;
    if (!name) return [el];
    return Array.from(doc.querySelectorAll(`input[name="${name.replace(/"/g, '\\"')}"]`));
  }

  function fillChoice(doc, el, value, key) {
    if (!value) return false;
    const type = (el.type || "").toLowerCase();
    if (type === "checkbox" && key === "devices") {
      const hay = Match.descriptor(el).hay;
      const devices = String(value)
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      const hit = devices.some((d) => hay.includes(d.toLowerCase()) || Match.optionMatches(hay, d, key));
      if (!hit || el.checked) return false;
      el.checked = true;
      fire(el);
      markFilled(el);
      return true;
    }
    const group = type === "radio" || type === "checkbox" ? groupInputs(doc, el) : [el];
    if (group.some((g) => g.checked)) return false;
    const target = group.find((g) => {
      const label =
        (g.id && doc.querySelector(`label[for="${g.id}"]`) && Safety.textOf(doc.querySelector(`label[for="${g.id}"]`))) ||
        (g.closest("label") && Safety.textOf(g.closest("label"))) ||
        g.value;
      return Match.optionMatches(label, value, key) || Match.optionMatches(g.value, value, key);
    });
    if (!target) return false;
    if (Safety.isAttestationField(target, Match.nearbyQuestionText(target))) return false;
    target.checked = true;
    fire(target);
    markFilled(target);
    return true;
  }

  function valueFor(values, key, el) {
    if (key === "fullName") {
      const hay = Match.descriptor(el).hay;
      if (/\bfirst\b/.test(hay)) return values.firstName;
      if (/\blast\b/.test(hay)) return values.lastName;
      return values.fullName;
    }
    if (key === "devices") return values.devices;
    return values[key] || "";
  }

  function collectControls(doc) {
    return Array.from(doc.querySelectorAll("input, select, textarea"));
  }

  function isRequiredUnanswered(el) {
    if (!el.required && el.getAttribute("aria-required") !== "true") return false;
    const type = (el.type || "").toLowerCase();
    if (type === "checkbox" || type === "radio") {
      const group = groupInputs(el.ownerDocument, el);
      return !group.some((g) => g.checked);
    }
    if ((el.tagName || "").toLowerCase() === "select") return !el.value;
    return !(el.value || "").trim();
  }

  function fillDocument(doc, profile) {
    const values = Profile.fillValues(profile);
    const filled = [];
    const skipped = [];
    const seenRadio = new Set();

    for (const el of collectControls(doc)) {
      if (Safety.isSubmitControl(el)) {
        skipped.push({ el, reason: "submit" });
        continue;
      }
      const question = Match.nearbyQuestionText(el);
      if (Safety.isSecretField(el, question)) {
        skipped.push({ el, reason: "secret" });
        continue;
      }
      if (Safety.isAttestationField(el, question)) {
        skipped.push({ el, reason: "attestation" });
        continue;
      }
      const match = Match.matchField(el);
      if (!match) {
        skipped.push({ el, reason: "unknown" });
        continue;
      }
      const type = (el.type || "").toLowerCase();
      if ((type === "radio" || type === "checkbox") && el.name) {
        if (seenRadio.has(el.name + ":" + match.key)) continue;
        seenRadio.add(el.name + ":" + match.key);
      }
      const value = valueFor(values, match.key, el);
      if (!value) {
        skipped.push({ el, reason: "blank-profile" });
        continue;
      }
      let ok = false;
      if ((el.tagName || "").toLowerCase() === "select") ok = fillSelect(el, value, match.key);
      else if (type === "radio" || type === "checkbox") ok = fillChoice(doc, el, value, match.key);
      else ok = fillText(el, value);
      if (ok) filled.push({ el, key: match.key });
      else skipped.push({ el, reason: "no-option-or-already-filled" });
    }

    const unanswered = collectControls(doc).filter((el) => {
      if (Safety.isSubmitControl(el) || Safety.isSecretField(el, Match.nearbyQuestionText(el))) return false;
      return isRequiredUnanswered(el);
    });
    unanswered.forEach(markNeed);
    if (unanswered[0] && unanswered[0].scrollIntoView) {
      unanswered[0].scrollIntoView({ block: "center", behavior: "smooth" });
    }

    return {
      filledCount: filled.length,
      remainingRequired: unanswered.length,
      filled,
      skipped,
      summary: `Filled ${filled.length} field${filled.length === 1 ? "" : "s"} · ${unanswered.length} study question${
        unanswered.length === 1 ? "" : "s"
      } left for you`,
    };
  }

  const api = {
    FILLED_ATTR,
    NEED_ATTR,
    nativeSet,
    fire,
    fillDocument,
    isRequiredUnanswered,
  };

  root.BayStudiesFill = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
