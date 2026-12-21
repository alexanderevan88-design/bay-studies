/**
 * Hard safety rules: never guess study answers, never touch consent / anti-AI
 * attestations, never submit, never fill secrets.
 */
(function (root) {
  const SECRET_RE =
    /\b(password|passwd|ssn|social security|credit card|card number|cvv|cvc|iban|routing number|account number|passport|driver'?s? licen[cs]e|government id|one[- ]time code|otp)\b/i;

  const ATTESTATION_RE =
    /generative\s*ai|chatgpt|large language model|\bllm\b|artificial intelligence|honest and truthful|i agree|terms of (?:use|service)|consent|attestation|privacy policy|i certify|i confirm that i|anti[- ]?ai|not use (?:ai|chatgpt)|written by (?:me|a human)/i;

  const SUBMIT_RE =
    /^(submit|next|continue|apply|send|finish|done|save and continue|save & continue|proceed)$/i;

  function textOf(el) {
    if (!el) return "";
    return String(el.innerText || el.textContent || el.value || "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function fieldHaystack(el, extra) {
    const bits = [
      extra || "",
      el.getAttribute && el.getAttribute("aria-label"),
      el.getAttribute && el.getAttribute("placeholder"),
      el.getAttribute && el.getAttribute("name"),
      el.getAttribute && el.getAttribute("id"),
      el.getAttribute && el.getAttribute("autocomplete"),
      el.getAttribute && el.getAttribute("title"),
      el.type,
    ];
    if (el.id && el.ownerDocument) {
      const lab = el.ownerDocument.querySelector(`label[for="${cssEscape(el.id)}"]`);
      if (lab) bits.push(textOf(lab));
    }
    const parentLabel = el.closest && el.closest("label");
    if (parentLabel) bits.push(textOf(parentLabel));
    return bits.filter(Boolean).join(" ").toLowerCase();
  }

  function cssEscape(id) {
    if (typeof CSS !== "undefined" && CSS.escape) return CSS.escape(id);
    return String(id).replace(/"/g, '\\"');
  }

  function isSecretField(el, labelText) {
    const type = (el.type || "").toLowerCase();
    if (type === "password" || type === "hidden" || type === "file") return true;
    const auto = (el.getAttribute("autocomplete") || "").toLowerCase();
    if (/password|cc-|one-time/.test(auto)) return true;
    return SECRET_RE.test(fieldHaystack(el, labelText));
  }

  function isAttestationField(el, labelText) {
    const hay = fieldHaystack(el, labelText);
    if (!ATTESTATION_RE.test(hay)) return false;
    const type = (el.type || "").toLowerCase();
    const tag = (el.tagName || "").toLowerCase();
    if (type === "checkbox" || type === "radio" || tag === "button") return true;
    // Long legal copy next to a required checkbox group.
    if (ATTESTATION_RE.test(labelText || "") && (type === "checkbox" || type === "radio")) return true;
    return ATTESTATION_RE.test(hay);
  }

  function isSubmitControl(el) {
    if (!el) return false;
    const tag = (el.tagName || "").toLowerCase();
    const type = (el.type || "").toLowerCase();
    if (type === "submit" || type === "image") return true;
    if (tag === "button" && (type === "" || type === "submit")) {
      const t = textOf(el);
      if (!t || SUBMIT_RE.test(t)) return true;
    }
    if (tag === "input" && SUBMIT_RE.test(el.value || "")) return true;
    if ((tag === "a" || tag === "button") && SUBMIT_RE.test(textOf(el))) return true;
    return false;
  }

  function isFillableControl(el) {
    if (!el || el.disabled || el.readOnly) return false;
    const tag = (el.tagName || "").toLowerCase();
    const type = (el.type || "").toLowerCase();
    if (tag === "textarea") return true;
    if (tag === "select") return true;
    if (tag !== "input") return false;
    if (["button", "submit", "reset", "image", "hidden", "file", "password"].includes(type)) {
      return false;
    }
    return true;
  }

  const api = {
    SECRET_RE,
    ATTESTATION_RE,
    SUBMIT_RE,
    textOf,
    fieldHaystack,
    isSecretField,
    isAttestationField,
    isSubmitControl,
    isFillableControl,
  };

  root.BayStudiesSafety = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
