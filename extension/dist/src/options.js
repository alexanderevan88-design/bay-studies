function triFromSelect(v) {
  if (v === "true") return true;
  if (v === "false") return false;
  return null;
}

function selectFromTri(v) {
  if (v === true) return "true";
  if (v === false) return "false";
  return "";
}

async function load() {
  const stored = await chrome.storage.local.get(["bayStudiesState"]);
  const profile = BayStudiesProfile.normalizeProfile(
    (stored.bayStudiesState && stored.bayStudiesState.profile) || {}
  );
  const form = document.getElementById("form");
  for (const name of [
    "fullName",
    "email",
    "phone",
    "streetAddress",
    "city",
    "state",
    "zip",
    "birthYear",
    "gender",
    "education",
    "employment",
    "maritalStatus",
    "vehicle",
    "interests",
  ]) {
    form.elements[name].value = profile[name] || "";
  }
  form.elements.age.value = profile.age === "" ? "" : String(profile.age);
  form.elements.parent.value = selectFromTri(profile.tags.parent);
  form.elements.homeowner.value = selectFromTri(profile.tags.homeowner);
  form.elements.poolOwner.value = selectFromTri(profile.tags.poolOwner);
  form.elements.pets.value = selectFromTri(profile.tags.pets);
  form.elements.devices.value = (profile.tags.devices || []).join(", ");
  document.getElementById("json").value = JSON.stringify(
    BayStudiesProfile.exportPayload({ profile, firms: (stored.bayStudiesState && stored.bayStudiesState.firms) || {} }),
    null,
    2
  );
}

document.getElementById("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.target;
  const stored = await chrome.storage.local.get(["bayStudiesState"]);
  const prev = BayStudiesProfile.normalizeProfile(
    (stored.bayStudiesState && stored.bayStudiesState.profile) || {}
  );
  const ageRaw = form.elements.age.value.trim();
  const profile = BayStudiesProfile.normalizeProfile({
    ...prev,
    fullName: form.elements.fullName.value.trim(),
    email: form.elements.email.value.trim(),
    phone: form.elements.phone.value.trim(),
    streetAddress: form.elements.streetAddress.value.trim(),
    city: form.elements.city.value.trim(),
    state: form.elements.state.value.trim(),
    zip: form.elements.zip.value.trim(),
    age: ageRaw === "" ? "" : Number(ageRaw) || "",
    birthYear: form.elements.birthYear.value.trim(),
    gender: form.elements.gender.value,
    education: form.elements.education.value.trim(),
    employment: form.elements.employment.value.trim(),
    maritalStatus: form.elements.maritalStatus.value.trim(),
    vehicle: form.elements.vehicle.value.trim(),
    interests: form.elements.interests.value.trim(),
    tags: {
      ...prev.tags,
      parent: triFromSelect(form.elements.parent.value),
      homeowner: triFromSelect(form.elements.homeowner.value),
      poolOwner: triFromSelect(form.elements.poolOwner.value),
      pets: triFromSelect(form.elements.pets.value),
      devices: form.elements.devices.value
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    },
  });
  await chrome.storage.local.set({
    bayStudiesState: {
      ...(stored.bayStudiesState || {}),
      profile,
      syncedAt: new Date().toISOString(),
      source: "extension",
    },
  });
  document.getElementById("msg").textContent = "Saved on this device.";
  await load();
});

document.getElementById("export").addEventListener("click", async () => {
  const stored = await chrome.storage.local.get(["bayStudiesState"]);
  const payload = BayStudiesProfile.exportPayload(stored.bayStudiesState || { profile: {} });
  document.getElementById("json").value = JSON.stringify(payload, null, 2);
});

document.getElementById("import").addEventListener("click", async () => {
  try {
    const payload = BayStudiesProfile.importPayload(document.getElementById("json").value);
    await chrome.storage.local.set({ bayStudiesState: payload });
    document.getElementById("msg").textContent = "Imported.";
    await load();
  } catch (err) {
    document.getElementById("msg").textContent = String(err && err.message ? err.message : err);
  }
});

load();
