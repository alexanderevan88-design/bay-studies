# Bay Studies Chrome Autofill Extension

Manifest V3 helper that fills **saved factual profile fields** on Bay Area research screeners in your own Chrome browser. It never asks for panel passwords, never sends telemetry, never guesses study answers, and never clicks Submit.

## Install (3 steps)

1. In this repo, run `npm run build:extension` (or load the `extension/` folder directly).
2. Open Chrome → `chrome://extensions` → turn on **Developer mode**.
3. Click **Load unpacked** and choose `extension/` or `extension/dist/`.

Then open [Bay Studies Hub](https://bay-studies.vercel.app/hub), click the extension, and choose **Sync from Bay Studies Hub**. On a screener, click **Fill this page** or press `Alt+Shift+B`. Review every answer and press the firm’s Submit yourself.

## What it fills

Only values you saved: name, email, phone, address, city, state, ZIP, age / birth year, gender, education, employment, marital status, parent/kids, homeowner, pool, pets, devices, vehicle, and interests.

## What it never does

- Collect or store passwords, SSNs, government ID numbers, or payment cards
- Fabricate answers to unknown study questions
- Auto-check consent, honesty, or anti-generative-AI attestations
- Click Submit or Next
- Make network requests

## Tests

```bash
npm run test:extension
```
