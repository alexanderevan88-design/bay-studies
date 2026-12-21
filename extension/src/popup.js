const HUB_ORIGINS = ["https://bay-studies.vercel.app", "http://localhost:3000"];

function $(id) {
  return document.getElementById(id);
}

async function getState() {
  const stored = await chrome.storage.local.get(["bayStudiesState", "bayStudiesShowFab"]);
  return {
    state: stored.bayStudiesState || null,
    showFab: stored.bayStudiesShowFab !== false,
  };
}

function renderStatus(state) {
  const el = $("status");
  if (!state || !state.profile) {
    el.innerHTML = "<strong>No profile yet.</strong> Sync from the Hub or edit the profile.";
    return;
  }
  const p = BayStudiesProfile.normalizeProfile(state.profile);
  const bits = [p.fullName, p.email, p.zip].filter(Boolean);
  const when = state.syncedAt ? new Date(state.syncedAt).toLocaleString() : "saved locally";
  el.innerHTML = `<strong>${bits.join(" · ") || "Profile saved"}</strong><br /><span class="note">${
    state.source === "hub" ? "Synced from Hub" : "Saved in this extension"
  } · ${when}</span>`;
}

async function refresh() {
  const { state, showFab } = await getState();
  $("fab").checked = showFab;
  renderStatus(state);
}

$("fill").addEventListener("click", async () => {
  $("status").textContent = "Filling saved fields…";
  const res = await chrome.runtime.sendMessage({ type: "BAY_STUDIES_FILL_ACTIVE" });
  if (!res || !res.ok) {
    $("status").textContent = (res && res.error) || "Could not fill this page.";
    return;
  }
  await refresh();
});

$("sync").addEventListener("click", async () => {
  const tabs = await chrome.tabs.query({});
  const hub = tabs.find((t) => t.url && HUB_ORIGINS.some((o) => t.url.startsWith(o)));
  if (!hub || !hub.id) {
    $("status").innerHTML =
      '<strong>Open the Hub first.</strong> Visit <a href="https://bay-studies.vercel.app/hub" target="_blank">bay-studies.vercel.app/hub</a>, then sync.';
    return;
  }
  try {
    await chrome.scripting.executeScript({
      target: { tabId: hub.id },
      files: ["src/profile.js", "src/content-hub.js"],
    });
  } catch {
    /* already injected via content_scripts */
  }
  const res = await chrome.tabs.sendMessage(hub.id, { type: "BAY_STUDIES_SYNC_HUB" });
  if (!res || !res.ok) {
    $("status").textContent = (res && res.error) || "Could not read the Hub profile on that tab.";
    return;
  }
  await chrome.storage.local.set({ bayStudiesState: res.payload });
  renderStatus(res.payload);
});

$("fab").addEventListener("change", async () => {
  const visible = $("fab").checked;
  await chrome.storage.local.set({ bayStudiesShowFab: visible });
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && tab.id) {
    try {
      await chrome.tabs.sendMessage(tab.id, { type: "BAY_STUDIES_FAB", visible });
    } catch {
      /* page may not have the content script */
    }
  }
});

refresh();
