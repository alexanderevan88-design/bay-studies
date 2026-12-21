/**
 * Deterministic field matching from labels, aria, placeholder, name/id,
 * autocomplete, and surrounding question text.
 */
(function (root) {
  const Safety = root.BayStudiesSafety || (typeof require !== "undefined" ? require("./safety.js") : null);

  const RULES = [
    { key: "email", re: /\b(e-?mail|email address)\b/, auto: ["email"] },
    { key: "phone", re: /\b(phone|mobile|cell|telephone|tel)\b/, auto: ["tel", "tel-national"] },
    { key: "firstName", re: /\b(first name|given name|fname|forename)\b/, auto: ["given-name"] },
    { key: "lastName", re: /\b(last name|family name|surname|lname)\b/, auto: ["family-name"] },
    { key: "fullName", re: /\b(full name|your name|legal name|^name$)\b/, auto: ["name"] },
    { key: "streetAddress", re: /\b(street|address line|mailing address|home address|street address)\b/, auto: ["street-address", "address-line1"] },
    { key: "city", re: /\b(city|town)\b/, auto: ["address-level2"] },
    { key: "state", re: /\b(state|province|region)\b/, auto: ["address-level1"] },
    { key: "zip", re: /\b(zip|postal|postcode|post code)\b/, auto: ["postal-code"] },
    { key: "age", re: /\b(age|how old|years old)\b/ },
    { key: "birthYear", re: /\b(birth year|year of birth|year born|yyyy)\b/, auto: ["bday-year"] },
    { key: "gender", re: /\b(gender|sex)\b/, auto: ["sex"] },
    { key: "education", re: /\b(education|highest degree|schooling)\b/ },
    { key: "employment", re: /\b(employ|occupation|job status|work status)\b/, auto: ["organization-title"] },
    { key: "maritalStatus", re: /\b(marital|married|relationship status)\b/ },
    { key: "parent", re: /\b(parent|children|kids|child under|have kids)\b/ },
    { key: "homeowner", re: /\b(homeowner|own (?:your |a )?home|rent or own|housing)\b/ },
    { key: "pool", re: /\b(pool)\b/ },
    { key: "pets", re: /\b(pets?|pet owner)\b/ },
    { key: "catOwner", re: /\b(cats?)\b/ },
    { key: "dogOwner", re: /\b(dogs?)\b/ },
    { key: "devices", re: /\b(device|iphone|android|smartphone|operating system|which phone)\b/ },
    { key: "vehicle", re: /\b(vehicle|car|automobile|make and model)\b/ },
    { key: "interests", re: /\b(interest|hobb(?:y|ies)|pastime)\b/ },
  ];

  function cssEscape(id) {
    if (typeof CSS !== "undefined" && CSS.escape) return CSS.escape(id);
    return String(id).replace(/"/g, '\\"');
  }

  function nearbyQuestionText(el) {
    const doc = el.ownerDocument;
    const bits = [];
    if (el.id) {
      const lab = doc.querySelector(`label[for="${cssEscape(el.id)}"]`);
      if (lab) bits.push(Safety.textOf(lab));
    }
    const parentLabel = el.closest("label");
    if (parentLabel) bits.push(Safety.textOf(parentLabel));
    const legend = el.closest("fieldset") && el.closest("fieldset").querySelector("legend");
    if (legend) bits.push(Safety.textOf(legend));
    const wrap = el.closest(
      [
        ".question",
        ".QuestionOuter",
        ".question-container",
        ".sq-atm",
        "[class*='question']",
        "[id*='question']",
        ".form-group",
        ".freebirdFormviewerViewItemsItemItem",
        "fieldset",
        "li",
      ].join(",")
    );
    if (wrap) {
      const title = wrap.querySelector(
        ".question-title, .QuestionText, legend, h1, h2, h3, h4, .freebirdFormviewerViewItemsItemItemTitle, label"
      );
      if (title) bits.push(Safety.textOf(title));
    }
    return bits.join(" ").replace(/\s+/g, " ").trim();
  }

  function descriptor(el) {
    const question = nearbyQuestionText(el);
    const hay = [
      question,
      el.getAttribute("aria-label") || "",
      el.getAttribute("placeholder") || "",
      el.getAttribute("name") || "",
      el.getAttribute("id") || "",
      el.getAttribute("autocomplete") || "",
    ]
      .join(" ")
      .replace(/[_-]+/g, " ")
      .toLowerCase();
    return { question, hay, autocomplete: (el.getAttribute("autocomplete") || "").toLowerCase() };
  }

  function matchField(el) {
    if (!Safety.isFillableControl(el)) return null;
    const desc = descriptor(el);
    if (Safety.isSecretField(el, desc.question)) return null;
    if (Safety.isAttestationField(el, desc.question)) return null;

    for (const rule of RULES) {
      if (rule.auto && rule.auto.includes(desc.autocomplete)) {
        return { key: rule.key, question: desc.question, hay: desc.hay };
      }
    }
    // Prefer more specific name parts before a generic "name" match.
    for (const rule of RULES) {
      if (rule.key === "fullName") continue;
      if (rule.re.test(desc.hay)) {
        return { key: rule.key, question: desc.question, hay: desc.hay };
      }
    }
    const nameRule = RULES.find((r) => r.key === "fullName");
    if (nameRule && (nameRule.re.test(desc.hay) || /\bname\b/.test(desc.hay))) {
      if (!/\b(user ?name|file ?name|company name|brand)\b/.test(desc.hay)) {
        return { key: "fullName", question: desc.question, hay: desc.hay };
      }
    }
    return null;
  }

  function optionMatches(optionText, value, key) {
    const opt = String(optionText || "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
    const val = String(value || "")
      .toLowerCase()
      .trim();
    if (!opt || !val) return false;
    if (opt === val) return true;
    if (opt.includes(val) || val.includes(opt)) return true;
    if (key === "gender") {
      if (val === "woman" && /^(female|woman|f)$/.test(opt)) return true;
      if (val === "man" && /^(male|man|m)$/.test(opt)) return true;
      if (val === "non-binary" && /non[- ]?binary|nonbinary/.test(opt)) return true;
    }
    if ((val === "yes" || val === "no") && (opt === val || opt.startsWith(val + " ") || opt.startsWith(val + ","))) {
      return true;
    }
    if (key === "homeowner") {
      if (val === "yes" && /\bown/.test(opt)) return true;
      if (val === "no" && /\brent/.test(opt)) return true;
    }
    return false;
  }

  const api = { RULES, nearbyQuestionText, descriptor, matchField, optionMatches };
  root.BayStudiesMatch = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
