# Product Requirements Document — Vouch Night Handover

## Problem Statement

Vouch operates front desks for small hotels overnight. When the night shift ends at 07:00, the morning team needs a clear picture of what happened and — more importantly — what they need to act on first. Today these handovers are assembled manually and the quality is inconsistent: items are missed, context is lost across nights, and the format varies by staff member.

The goal is a service that generates reliable, action-first handovers automatically, across many hotels, every night.

## Primary User

**Morning manager** — arrives at 07:00, reads the handover, needs to triage and act within 60 seconds. They trust this report to be complete and accurate; they will not go back and verify raw event logs.

## Input

The service accepts two data sources for a given hotel and shift:

### 1. Structured Events (JSON)
Logged by the front-desk system on most nights. Each event has:
- `id` — unique event identifier
- `timestamp` — ISO 8601 with timezone
- `type` — category (check_in, maintenance, complaint, compliance, etc.)
- `room` — room number (may be null)
- `guest` — guest name (may be null)
- `description` — free-text description written by staff
- `status` — `resolved`, `unresolved`, or `pending`

### 2. Free-Text Night Log (plain text / markdown)
Written by relief staff when the system is down. Written in whatever language the staff member is comfortable in (may not be English). Unstructured, conversational, messy.

Both sources cover the same hotel and must be reconciled together.

## Output

An **action-first handover report** structured as:

| Section | Description |
|---------|-------------|
| Immediate Action | Issues requiring attention in the next 1–2 hours |
| Follow Up Today | Pending items that need resolution before end of day |
| FYI / Resolved | Items closed overnight, noted for awareness |
| Flagged | Incomplete data, contradictions, or suspicious entries requiring human review |

The report is returned as:
- **HTML** — for direct browser rendering or email delivery
- **JSON** — for programmatic use by downstream systems

## Functional Requirements

### FR1 — Ingest Both Formats
- Accept structured JSON events and free-text log in a single API request
- Validate input; reject malformed requests with a clear error

### FR2 — Normalize to a Unified Schema
- Parse free-text logs using an LLM, extracting structured events
- Handle non-English input (the LLM must normalize to English output)
- Preserve source attribution — every normalized event must reference its origin

### FR3 — Reconcile Across Nights
- Group events into threads (one thread per issue, potentially spanning multiple nights)
- Classify each thread as: `new_tonight`, `still_open`, `newly_resolved`, `contradictory`, or `suspicious`
- Do not re-report every open item from scratch; track the thread

### FR4 — Generate Action-First Report
- Order by urgency, not chronology
- Every statement must trace to a source event
- Flag incomplete or contradictory entries explicitly — do not paper over them
- Detect and quarantine prompt injection attempts in guest-supplied text

### FR5 — Structured Logging
- Log hotel ID, shift date, events processed, pipeline step, duration, and any errors
- Format: newline-delimited JSON to stdout

## Non-Functional Requirements

| Requirement | Target |
|-------------|--------|
| Response time | < 10 seconds per request |
| Grounding | Zero hallucinated facts; all claims traceable to source event IDs |
| Language support | Input in any language; output always in English |
| Stateless | No database required; caller passes full event history |
| Deployable | Accessible via `curl` on a public URL |

## Out of Scope

- Authentication and hotel-scoped access control
- Persistent storage of handover history
- Multi-hotel batch processing
- Push delivery (Slack, email) — HTTP response only in this version
- Real-time streaming
- UI beyond the returned HTML
