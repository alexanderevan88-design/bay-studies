/** Service worker: keyboard shortcut + injecting fill scripts on demand. */

const FILL_FILES = [
  "src/profile.js",
  "src/safety.js",
  "src/match.js",
  "src/fill.js",
  "src/content-fill.js",
];

async function fillActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) return;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: "BAY_STUDIES_FILL" });
  } catch {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      files: FILL_FILES,
    });
    await chrome.scripting.insertCSS({
      target: { tabId: tab.id, allFrames: true },
      files: ["src/content.css"],
    });
    await chrome.tabs.sendMessage(tab.id, { type: "BAY_STUDIES_FILL" });
  }
}

chrome.commands.onCommand.addListener((command) => {
  if (command === "fill-page") fillActiveTab();
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === "BAY_STUDIES_FILL_ACTIVE") {
    fillActiveTab().then(() => sendResponse({ ok: true })).catch((err) => {
      sendResponse({ ok: false, error: String(err && err.message ? err.message : err) });
    });
    return true;
  }
});
