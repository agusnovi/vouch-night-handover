# Vouch Night Handover

A service that automatically generates an action-first night-shift handover report for hotel morning managers.

## What It Does

At the end of every night shift (23:00–07:00), the morning team needs to know — within 60 seconds — what's on fire, what's pending, and what's just FYI. This service ingests structured front-desk events and free-text night logs, reconciles issues across multiple nights, and produces a grounded handover report.

## Live Demo

```bash
curl -X POST https://web-production-1cddc.up.railway.app/handover \
  -H "Content-Type: application/json" \
  -d @data/sample-request.json
```

## Quick Start

### Prerequisites
- Node.js v18+
- An [Anthropic API key](https://console.anthropic.com)

### Install & Run

```bash
git clone git@github.com:agusnovi/vouch-night-handover.git
cd vouch-night-handover
npm install
cp .env.example .env
# Edit .env and add your ANTHROPIC_API_KEY
npm start
```

Server runs on `http://localhost:3000`.

### Using the Sample Data

```bash
curl -X POST http://localhost:3000/handover \
  -H "Content-Type: application/json" \
  -d @data/sample-request.json
```

## Response

Returns both HTML (for browser rendering) and JSON:

```json
{
  "handover": {
    "hotel": "Lumen Boutique Hotel",
    "morning_of": "2026-05-31",
    "generated_at": "2026-05-30T07:02:11+08:00",
    "sections": {
      "immediate_action": [...],
      "follow_up_today": [...],
      "fyi_resolved": [...],
      "flagged": [...]
    }
  },
  "html": "<html>...</html>"
}
```

## Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full pipeline design and grounding strategy.

## Decisions & Tradeoffs

See [DECISIONS.md](DECISIONS.md).

## Deployment

Deployed on Railway. See [docs/API.md](docs/API.md) for the live URL and curl command.
