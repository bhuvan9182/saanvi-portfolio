# Saanvi — Voice-First Desktop AI Copilot (Portfolio)

A standalone, static, responsive single-page portfolio showcasing **Saanvi**, a local-first Windows desktop voice assistant built by **Bhuvana Chandra**.

Saanvi executes **71 zero-token local skill handlers**, spoken timers, compound commands, and **12 Hey Spark–inspired voice shortcuts**, reserving cloud or local LLMs for complex reasoning, research, and natural conversation. *(Stock and crypto handlers were intentionally removed and verified absent in regression tests.)*

## Interactive Browser Demo Note

- The interactive command box runs with **zero paid API keys, zero LLM tokens, and zero backend calls**.
- Local utilities (timers, clocks, timezones, moon phase, stopwatch, math, unit conversions, secure passwords, UUIDs, Base64, word count, and in-session notes/reminders/calendar) execute directly in the browser.
- Live knowledge, weather, news, and currency queries call free, no-key public APIs directly from the browser (**Wikipedia REST**, **Open-Meteo**, **NYT RSS**, **Hacker News API**, and **Frankfurter**) with graceful offline fallbacks.
- Any destructive or OS-level action (`shutdown`, `delete`, `screenshot`, `typing`, hotkeys, processes, file operations, and network probes) is explicitly badged **Desktop only** and never executes in the browser.
- This site is a demo of Saanvi — the full Windows desktop assistant does far more than a static browser page can show.

## What Is Included

- **Hero & Overview** — local-first positioning, key stats (71 skills, 0 local LLM tokens, 12 shortcuts, 11/11 unit tests & 66/66 live phrases), and dispatch preview.
- **Interactive Simulated Demo** — scripted browser sandbox with live simulated countdown timers, sample phrase chips, voice shortcut previews, and fail-closed **Desktop only** guardrails.
- **Architecture** — five-stage execution pipeline plus Python 3.11+ runtime, Whisper/Google STT, context-aware ElevenLabs TTS, and multi-provider LLM router details.
- **Categorized Skills Inventory** — all 71 active handlers across categories A–M with category, Browser-Safe (29) / Desktop-Only (42), and live search filters.
- **Voice Shortcuts & Safety Model** — all 12 `config/shortcuts.json` expansions and the fail-closed spoken yes/no confirmation model (`ALLOW_DESTRUCTIVE=false`).
- **Media Placeholders, Testing, OSS Credits & Self-Hosted Setup** — embed-ready video and screenshot slots, verification results, MIT inspirations (Hey Spark, VIJAY Voice Assistant, OpenDex, Earshot), and Bring-Your-Own-Key local setup steps.

## Verification & Test Results

- **Static syntax & sanitization checks:** Passed (`node --check data.js app.js`; verified 71 skills across 13 categories, 29 Browser-Safe / 42 Desktop-Only, 0 stock/crypto handlers, 0 API keys, 0 `.env` files, 0 personal paths, 0 private repo URLs, and 0 `innerHTML`/`eval` usages).
- **Desktop (`1440×900`) & Mobile (`390×844`) headless Chrome verification:** Passed.
  - All 10 sections rendered with zero console errors, zero failed requests, zero external network requests, and zero horizontal overflow (`scrollWidth <= innerWidth` on both widths; mobile hamburger nav active at `390px`).
  - Interactive demo verified for `"set a tea timer for 1 minute"`, `"what time is it"`, `"calculate 25 percent of 80"`, `"good morning"`, and **Desktop only** enforcement on `"shutdown the computer"`, `"delete file temp.txt"`, `"take a screenshot"`, and `"type 'hello world'"`.
  - Skills filters verified (`Browser-Safe`: 29, `Desktop-Only`: 42, `All`: 71, `"bitcoin"` search: 0).
- **Underlying Saanvi desktop test suite (from specification):** 11/11 unit smoke tests passing (`test_oss_new_features.py`, 0 failures, 0 errors) and 66/66 live phrases handled locally (`scripts/run_oss_live_check.py`).

## Screenshots

### Desktop — Hero & Overview
![Saanvi Portfolio Desktop Hero](./screenshots/desktop-hero.png)

### Desktop — Interactive Simulated Demo
![Saanvi Portfolio Desktop Demo](./screenshots/desktop-demo.png)

### Desktop — 71 Categorized Skills
![Saanvi Portfolio Desktop Skills](./screenshots/desktop-skills.png)

### Mobile (`390px`) — Hero & Interactive Demo
| Mobile Hero | Mobile Simulated Demo |
|---|---|
| ![Saanvi Portfolio Mobile Hero](./screenshots/mobile-hero.png) | ![Saanvi Portfolio Mobile Demo](./screenshots/mobile-demo.png) |

## Run Locally

Serve the static folder with any local HTTP server:

```bash
python3 -m http.server 4173 --bind 127.0.0.1
```

Then open `http://127.0.0.1:4173` in your browser.
