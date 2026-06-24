# Roadmap — Vouch Night Handover

## Now

The current version is a working end-to-end service: it ingests both structured events and free-text night logs, reconciles issues across nights into threads, and generates a grounded, action-first handover report.

**What's included:**
- `POST /handover` — stateless API accepting JSON events + free-text log
- LLM-powered normalization of free-text logs (any language → English)
- Cross-night thread reconciliation with classification (new / still open / resolved / contradictory / suspicious)
- Prompt injection detection and quarantine
- Action-first handover report (HTML + JSON)
- Structured logging per request

## Next

Improvements that would make this production-ready for a real fleet of hotels:

- **Persistent thread state** — store reconciled threads per hotel so the caller doesn't need to pass full history on every request. A lightweight SQLite or key-value store per hotel would suffice.
- **Confidence scoring** — flag threads where the LLM extraction was uncertain, so the morning manager knows which items need manual verification.
- **Delivery channels** — push the handover to a Slack channel or email at shift end, rather than requiring a manual API call.
- **Multi-hotel batch run** — a scheduler that hits `/handover` for each hotel at their local 07:00, with per-hotel timezone handling.
- **Retry and rate-limit handling** — graceful degradation if the LLM API is unavailable (fall back to raw event listing with a warning).

## Later

Longer-horizon improvements as the product scales:

- **Feedback loop** — morning managers can mark items as "actioned" or "dispute this", feeding back into future reconciliation accuracy.
- **Trend detection** — surface recurring issues across nights (e.g. "Room 112 aircon has been flagged 3 times this month") to prompt proactive maintenance.
- **Custom report templates** — different hotel groups may want different handover formats or sections.
- **Dashboard** — a simple web UI showing handover history per hotel, with search and filtering.
- **Audit trail** — full traceability from every handover statement back to the source event, stored for compliance purposes.
- **Model evaluation** — a test suite of known-good handovers to detect regressions when the LLM prompt or model changes.
