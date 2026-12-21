/** On-page fill trigger, floating button, and Fog & Bridge status pill. */
(function () {
  const PILL_ID = "bay-studies-fill-pill";
  const FAB_ID = "bay-studies-fill-fab";

  function showPill(text) {
    let pill = document.getElementById(PILL_ID);
    if (!pill) {
      pill = document.createElement("div");
      pill.id = PILL_ID;
      pill.setAttribute("role", "status");
      document.documentElement.appendChild(pill);
    }
    pill.textContent = text;
  }

  async function loadProfile() {
    const stored = await chrome.storage.local.get(["bayStudiesState"]);
    return (stored.bayStudiesState && stored.bayStudiesState.profile) || BayStudiesProfile.DEFAULT_PROFILE;
  }

  async function runFill() {
    const profile = await loadProfile();
    const result = BayStudiesFill.fillDocument(document, profile);
    showPill(result.summary + " · Check every answer, then press Submit yourself.");
    return result;
  }

  function setFab(visible) {
    let fab = document.getElementById(FAB_ID);
    if (!visible) {
      if (fab) fab.remove();
      return;
    }
    if (fab) return;
    fab = document.createElement("button");
    fab.id = FAB_ID;
    fab.type = "button";
    fab.textContent = "Fill saved fields";
    fab.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      runFill();
    });
    document.documentElement.appendChild(fab);
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg) return;
    if (msg.type === "BAY_STUDIES_FILL") {
      runFill().then((result) => sendResponse({ ok: true, result }));
      return true;
    }
    if (msg.type === "BAY_STUDIES_FAB") {
      setFab(!!msg.visible);
      sendResponse({ ok: true });
    }
  });

  chrome.storage.local.get(["bayStudiesShowFab"], (stored) => {
    if (stored.bayStudiesShowFab !== false) setFab(true);
  });
})();
