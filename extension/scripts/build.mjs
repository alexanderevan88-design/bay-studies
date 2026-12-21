#!/usr/bin/env node
/**
 * Copy the unpacked extension into extension/dist and sanity-check the manifest.
 * The source folder extension/ is already loadable; dist/ is a clean package.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");

const iconPy = join(root, "scripts", "make-icons.py");
const py = spawnSync("python3", [iconPy], { stdio: "inherit" });
if (py.status !== 0) {
  console.error("Icon generation failed");
  process.exit(py.status ?? 1);
}

const manifestPath = join(root, "manifest.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
if (manifest.manifest_version !== 3) {
  console.error("manifest_version must be 3");
  process.exit(1);
}

const required = [
  "manifest.json",
  "src/background.js",
  "src/popup.html",
  "src/popup.js",
  "src/options.html",
  "src/content-hub.js",
  "src/content-fill.js",
  "src/fill.js",
  "src/match.js",
  "src/safety.js",
  "src/profile.js",
  "icons/icon16.png",
  "icons/icon48.png",
  "icons/icon128.png",
];
for (const rel of required) {
  if (!existsSync(join(root, rel))) {
    console.error("Missing", rel);
    process.exit(1);
  }
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
for (const rel of ["manifest.json", "src", "icons", "README.md"]) {
  cpSync(join(root, rel), join(dist, rel), { recursive: true });
}

writeFileSync(
  join(dist, "BUILD.txt"),
  `Bay Studies Autofill unpacked build\nmanifest_version=${manifest.manifest_version}\nversion=${manifest.version}\n`
);

console.log("Built unpacked extension at", dist);
