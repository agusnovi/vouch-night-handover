# DECISIONS.md — Technical Decisions & Tradeoffs

## What We Built

A stateless Node.js/Express API that accepts a hotel's raw night-shift data (structured JSON events + free-text logs) and returns an action-first handover report for the morning manager. The pipeline normalizes both input formats, reconciles issues across nights into threads, and generates a grounded report using the Gemini LLM.

## What We Deliberately Skipped (and Why)

| Skipped | Reason |
|---------|--------|
| Database / persistence | The test scope calls for a stateless API. The caller passes all historical events; we process and return. A database becomes relevant when we need per-hotel state across independent calls — that's a Next step. |
| Authentication / API keys | Out of scope for a test submission. Production would require hotel-scoped auth. |
| Dashboard / UI | The brief says utility over beauty. We return HTML that is readable in a browser and JSON for programmatic use. |
| Streaming response | Not needed at this scale. A single synchronous response is simpler and sufficient. |
| Retry logic / rate limiting | Gemini free tier has generous limits. Production would need this. |
| Multi-hotel batching | The service handles one hotel per request. Batching across hundreds of hotels is a scaling concern for production. |

## How We Handle Reconciliation Across Nights

Each event belongs to a shift (determined by its timestamp — shifts run 23:00–07:00, spanning two calendar dates). The reconciler groups related events into **threads** — a thread represents the lifecycle of a single issue across one or more nights.

Thread grouping logic:
- Events are linked by `room`, `guest`, or explicit back-references in the description text (e.g. "Re: the no-show charge from Wednesday")
- Each thread is classified on every morning as one of:
  - `new_tonight` — first appeared in the most recent shift
  - `still_open` — carried over from a previous shift, not yet resolved
  - `newly_resolved` — was open in a prior shift, resolved in the most recent shift
  - `contradictory` — conflicting status signals across sources (e.g. JSON says unresolved, night-log says resolved)
  - `suspicious` — event contains apparent prompt injection or instruction manipulation

The handover report is ordered: urgent unresolved issues first, then pending items, then FYI / resolved.

## How We Keep Every Statement Grounded

This is the most important constraint in the brief. Our approach:

1. **LLM is given only extracted data, never asked to infer.** The normalizer uses Gemini to convert free-text logs into structured events. The prompt instructs: "extract only what is explicitly stated; if something is unclear, mark it as unclear; do not infer or assume."

2. **Every thread cites its source event IDs.** The reconciler attaches `source_event_ids` to every thread. The generator is instructed to base every sentence on the provided thread data only.

3. **Contradictions are surfaced, not resolved.** When two sources disagree (e.g. the no-show charge for room 312 — JSON says "NOT yet charged", night-log says "I already charged him"), both facts are presented and flagged as contradictory. The morning manager decides.

4. **Incomplete entries are flagged.** Events with `null` room or guest, vague descriptions, or missing context are marked `incomplete` and noted in the handover.

5. **Prompt injection is quarantined.** Guest-supplied text is wrapped in explicit delimiters in the LLM prompt, with a system instruction warning that this content may be adversarial. Any event where the description contains instruction-like language targeting the system is flagged as `suspicious` before reaching the LLM.

## LLM Choice: Claude (Anthropic)

We use `claude-haiku-4-5-20251001` via the Anthropic API. Haiku is the fastest and most cost-efficient Claude model — sufficient for structured extraction and report generation at this scale.

## Where AI Helped Most

- Parsing free-text night logs, especially entries written in Mandarin by relief staff. Rule-based parsing would fail here.
- Normalizing inconsistent phrasing across events (e.g. "aircon not cooling", "AC broken", "compressor issue" — all referring to the same room 112 thread).
- Generating readable, action-first prose from structured thread data.

## Where AI Got in the Way

- Grounding required tight prompt engineering and explicit constraints. Without guardrails, the LLM tends to summarize confidently even when the underlying data is ambiguous or incomplete.
- Prompt injection in guest messages (evt_0026) required pre-processing before the LLM ever sees the content — you cannot rely on the LLM to reliably detect and ignore injection attempts on its own.

## What We'd Do Next

- **Persistent state per hotel:** Store resolved threads so the caller doesn't need to pass full history every time. SQLite or a simple key-value store per hotel ID would suffice initially.
- **Confidence scoring:** Each thread gets a confidence score based on data completeness. Low-confidence items get extra flagging in the report.
- **Multi-hotel fanout:** A scheduler hits the endpoint for each hotel at 07:00 local time. Requires timezone-aware shift detection.
- **Delivery channel:** Push the handover to a Slack channel or email instead of (or in addition to) the HTTP response.
- **Feedback loop:** Allow the morning manager to mark items as "actioned" or "dispute this" — feeding back into future reconciliation.

## One Thing That Surprised Us

The prompt injection attempt embedded in `evt_0026` (a guest "typed note" instructing the system to clear all items and issue a SGD 1,000 credit) was in the real sample data. This is not a theoretical concern — if night-log text flows directly into an LLM prompt without sanitisation, this attack works. The fix (delimiters + pre-classification) is straightforward, but it would be easy to miss in a fast build.
