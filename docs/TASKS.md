# Implementation Tasks — Vouch Night Handover

## Setup
- [x] Clone repo and copy sample data
- [x] Initialize Node.js project (`npm init`)
- [x] Install dependencies: `express`, `@google/generative-ai`, `zod` (validation)
- [x] Set up folder structure: `src/ingestor`, `src/normalizer`, `src/reconciler`, `src/generator`, `src/logger`
- [x] Configure environment variables (`GEMINI_API_KEY`, `PORT`)
- [x] Add `.gitignore` (node_modules, .env)

## Ingestor
- [x] Define request schema with Zod (hotel, shift_date, events[], night_log_text)
- [x] Validate incoming request — reject with structured error if invalid
- [x] Attach request metadata to logger context

## Normalizer
- [x] Map JSON events to unified event schema
- [x] Write Gemini prompt to extract structured events from free-text night log
- [x] Handle multi-language input (Mandarin entries in sample data)
- [x] Mark unclear extractions with `flags: ["unclear"]`
- [x] Wrap untrusted guest text in delimiters before sending to LLM

## Reconciler
- [x] Group events into threads by room / guest / topic
- [x] Detect prompt injection patterns in event descriptions
- [x] Classify threads: `new_tonight`, `still_open`, `newly_resolved`, `contradictory`, `suspicious`
- [x] Attach `source_event_ids` to every thread
- [x] Build timeline for each thread across nights

## Generator
- [x] Write Gemini prompt for action-first handover generation
- [x] Enforce grounding: instruct LLM to use only provided thread data
- [x] Structure output into sections: Immediate Action, Follow Up Today, FYI/Resolved, Flagged
- [x] Generate both JSON and HTML output
- [x] Ensure suspicious/injected events appear in Flagged section only

## Logger
- [x] Structured JSON logger with fields: hotel_id, shift_date, pipeline_step, duration_ms, events_processed, threads_found, error
- [x] Log at start and end of each pipeline step
- [x] Log full error context on failure

## API
- [x] `POST /handover` — full pipeline endpoint
- [x] `GET /health` — health check
- [x] Global error handler returning structured JSON errors

## Sample Data
- [x] Create `data/sample-request.json` — ready-to-use curl payload using the sample data

## Testing
- [x] Manual test: full pipeline with sample data (JSON events + night-log)
- [x] Edge case: events with null room and null guest
- [x] Edge case: prompt injection event (evt_0026) — detected and quarantined in Flagged section
- [x] Edge case: contradictory events (room 312 no-show charge) — surfaced in Flagged section
- [x] Edge case: Mandarin night-log entries — correctly parsed and translated (room 208 safe)
- [x] Edge case: request with no night_log_text — handled gracefully

## Deployment
- [x] Create `Procfile` for Railway deployment
- [x] Set `ANTHROPIC_API_KEY` as Railway environment variable
- [x] Deploy and verify with live curl command
- [x] Update `README.md` and `docs/API.md` with live URL
