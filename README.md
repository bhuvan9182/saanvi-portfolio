# Bhuvana Chandra Maradani — Recruiter Portfolio

Static recruiter portfolio for Bhuvana Chandra Maradani. The site covers Saanvi, FarmerAdvisorChatbot, ResearchAI, skills, experience, public GitHub stats, and contact.

## What this site claims

- On the open Saanvi upgrade pull request, replies switch among English, Telugu, Hindi, and Tamil. Whisper uses auto language detection, with Google STT fallback.
- LangChain tool calling, Pydantic schemas, fail-closed confirmation, PII redaction, memory, mocked Playwright/WhatsApp/system tools, Prometheus, Grafana config, and docker-compose were tested on that open pull request. The pull request is not merged. Saanvi source is not published here.
- `ALLOW_DESTRUCTIVE` defaults to false on the upgrade branch.
- Verified test evidence: 59 pytest tests passed, 0 failed. GitHub CI pytest succeeded.
- FarmerAdvisorChatbot copy is limited to what the current Farmer Advisory showcase pages already state.
- ResearchAI is listed, but the current portfolio pages do not describe its capabilities, so none are claimed.
- The Saanvi browser demo is typed. No demo video is included because the repository has no video file.

## Run locally

```bash
python3 -m http.server 4173 --bind 127.0.0.1
```

Open `http://127.0.0.1:4173`.

## GitHub Pages

`.github/workflows/pages.yml` deploys the static site from `main` after GitHub Pages is enabled for this repository. The Pages URL is not live until the pull request is merged and Pages is enabled.

## Secrets

This repository must not contain `.env` files, API keys, or tokens. The browser demos use no paid keys.
