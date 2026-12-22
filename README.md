# Bhuvana Chandra Maradani — Recruiter Portfolio

Static recruiter portfolio for Bhuvana Chandra Maradani. The site covers Saanvi, FarmerAdvisorChatbot, ResearchAI, skills, experience, public GitHub stats, and contact.

Live site: https://bhuvan9182.github.io/saanvi-portfolio/

## What this site claims

- Saanvi replies switch among English, Telugu, Hindi, and Tamil. Whisper uses auto language detection, with Google STT fallback.
- LangChain structured tool calling, Prometheus, Grafana, and 59 tests passed are implemented and verified on private main.
- Pydantic schemas, fail-closed confirmation, PII redaction, memory, mocked Playwright/WhatsApp/system tools, and docker-compose tests also passed. Saanvi source is not published here.
- `ALLOW_DESTRUCTIVE` defaults to false.
- FarmerAdvisorChatbot copy is limited to what the current Farmer Advisory showcase pages already state.
- ResearchAI is listed, but the current portfolio pages do not describe its capabilities, so none are claimed.
- The Saanvi browser demo is typed. No demo video is included because the repository has no video file.
- Experience headings, locations, dates, and bullets match the approved experience text.

## Run locally

```bash
python3 -m http.server 4173 --bind 127.0.0.1
```

Open `http://127.0.0.1:4173`.

## GitHub Pages

`.github/workflows/pages.yml` deploys the static site from `main`.

## Secrets

This repository must not contain `.env` files, API keys, or tokens. The browser demos use no paid keys.
