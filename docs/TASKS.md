# Implementation Tasks — Vouch Night Handover

## Setup
- [ ] Clone repo and copy sample data
- [ ] Initialize Node.js project (`npm init`)
- [ ] Install dependencies: `express`, `@google/generative-ai`, `zod` (validation)
- [ ] Set up folder structure: `src/ingestor`, `src/normalizer`, `src/reconciler`, `src/generator`, `src/logger`
- [ ] Configure environment variables (`GEMINI_API_KEY`, `PORT`)
- [ ] Add `.gitignore` (node_modules, .env)

## Ingestor
- [ ] Define request schema with Zod (hotel, shift_date, events[], night_log_text)
- [ ] Validate incoming request — reject with structured error if invalid
- [ ] Attach request metadata to logger context

## Normalizer
- [ ] Map JSON events to unified event schema
- [ ] Detect shift_date for each event based on timestamp + timezone
- [ ] Write Gemini prompt to extract structured events from free-text night log
- [ ] Handle multi-language input (Mandarin entries in sample data)
- [ ] Mark unclear extractions with `flags: ["unclear"]`
- [ ] Wrap untrusted guest text in delimiters before sending to LLM

## Reconciler
- [ ] Group events into threads by room / guest / topic
- [ ] Detect prompt injection patterns in event descriptions
- [ ] Classify threads: `new_tonight`, `still_open`, `newly_resolved`, `contradictory`, `suspicious`
- [ ] Attach `source_event_ids` to every thread
- [ ] Build timeline for each thread across nights

## Generator
- [ ] Write Gemini prompt for action-first handover generation
- [ ] Enforce grounding: instruct LLM to use only provided thread data
- [ ] Structure output into sections: Immediate Action, Follow Up Today, FYI/Resolved, Flagged
- [ ] Generate both JSON and HTML output
- [ ] Ensure suspicious/injected events appear in Flagged section only

## Logger
- [ ] Structured JSON logger with fields: hotel_id, shift_date, pipeline_step, duration_ms, events_processed, threads_found, error
- [ ] Log at start and end of each pipeline step
- [ ] Log full error context on failure

## API
- [ ] `POST /handover` — full pipeline endpoint
- [ ] `GET /health` — health check
- [ ] Global error handler returning structured JSON errors

## Sample Data
- [ ] Create `data/sample-request.json` — ready-to-use curl payload using the sample data

## Testing
- [ ] Manual test: full pipeline with sample data (JSON events + night-log)
- [ ] Edge case: request with no night_log_text
- [ ] Edge case: events with null room and null guest
- [ ] Edge case: prompt injection event (evt_0026)
- [ ] Edge case: contradictory events (room 312 no-show charge)
- [ ] Edge case: Mandarin night-log entries

## Deployment
- [ ] Create `railway.json` or `Procfile` for Railway deployment
- [ ] Set `GEMINI_API_KEY` as Railway environment variable
- [ ] Deploy and verify with live curl command
- [ ] Update `README.md` and `docs/API.md` with live URL
