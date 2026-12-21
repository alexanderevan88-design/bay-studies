/** Reads /hub localStorage when the popup asks to sync. No network. */
(function () {
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || msg.type !== "BAY_STUDIES_SYNC_HUB") return;
    try {
      const payload = BayStudiesProfile.readHubFromLocalStorage(window.localStorage);
      sendResponse({ ok: true, payload });
    } catch (err) {
      sendResponse({ ok: false, error: String(err && err.message ? err.message : err) });
    }
    return true;
  });
})();
