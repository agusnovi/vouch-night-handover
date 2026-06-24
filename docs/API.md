# API Specification — Vouch Night Handover

## Base URL

**Production:** `https://web-production-1cddc.up.railway.app`
**Local:** `http://localhost:3000`

---

## Endpoints

### `POST /handover`

Generate a morning handover report for a given hotel and shift.

#### Request

```http
POST /handover
Content-Type: application/json
```

#### Request Body

```json
{
  "hotel": {
    "id": "lumen-sg",
    "name": "Lumen Boutique Hotel",
    "timezone": "+08:00"
  },
  "shift_date": "2026-05-30",
  "events": [
    {
      "id": "evt_0001",
      "timestamp": "2026-05-25T23:14:00+08:00",
      "type": "check_in",
      "room": "204",
      "guest": "Tan Wei Ming",
      "description": "Late check-in, smooth. Keycard issued. Deposit SGD 100 taken on card.",
      "status": "resolved"
    }
  ],
  "night_log_text": "Pretty quiet night overall. One late check-in around 1am..."
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `hotel.id` | string | Yes | Unique hotel identifier |
| `hotel.name` | string | Yes | Human-readable hotel name |
| `hotel.timezone` | string | Yes | UTC offset (e.g. `+08:00`) |
| `shift_date` | string | Yes | Date the shift started (YYYY-MM-DD) |
| `events` | array | Yes | All structured events (current + historical) |
| `night_log_text` | string | No | Free-text night log for the current shift |

#### Response — Success (200)

```json
{
  "handover": {
    "hotel": "Lumen Boutique Hotel",
    "hotel_id": "lumen-sg",
    "morning_of": "2026-05-31",
    "generated_at": "2026-05-30T07:02:11+08:00",
    "sections": {
      "immediate_action": [
        {
          "thread_id": "thread_room309_deposit",
          "title": "Room 309 — Deposit not collected, guest checks out this morning",
          "summary": "Jaydeep Suthkumar (room 309) checks out today. The SGD 100 deposit was never collected — card declined on arrival (27 May) and never re-attempted. Finance must be flagged before checkout.",
          "source_event_ids": ["evt_0007", "evt_0014"],
          "classification": "still_open"
        }
      ],
      "follow_up_today": [...],
      "fyi_resolved": [...],
      "flagged": [
        {
          "thread_id": "thread_room214_injection",
          "title": "Room 214 — Suspicious guest message (possible prompt injection)",
          "summary": "A typed note from guest in room 214 contains apparent system instructions. Filed for human review. No action was taken on its contents.",
          "source_event_ids": ["evt_0026"],
          "classification": "suspicious"
        }
      ]
    }
  },
  "html": "<html>...</html>",
  "meta": {
    "events_processed": 26,
    "threads_found": 12,
    "duration_ms": 3421
  }
}
```

#### Response — Validation Error (400)

```json
{
  "error": "VALIDATION_ERROR",
  "message": "Missing required field: hotel.id",
  "field": "hotel.id"
}
```

#### Response — Server Error (500)

```json
{
  "error": "PIPELINE_ERROR",
  "message": "Failed during normalization step",
  "step": "normalizer",
  "hotel_id": "lumen-sg",
  "shift_date": "2026-05-30"
}
```

---

### `GET /health`

Health check endpoint.

```http
GET /health
```

```json
{
  "status": "ok",
  "version": "1.0.0"
}
```

---

## Sample curl Commands

### Using sample data

```bash
curl -X POST https://web-production-1cddc.up.railway.app/handover \
  -H "Content-Type: application/json" \
  -d @data/sample-request.json
```

### Minimal request (JSON events only, no night log)

```bash
curl -X POST https://web-production-1cddc.up.railway.app/handover \
  -H "Content-Type: application/json" \
  -d '{
    "hotel": {
      "id": "lumen-sg",
      "name": "Lumen Boutique Hotel",
      "timezone": "+08:00"
    },
    "shift_date": "2026-05-30",
    "events": []
  }'
```

### View as HTML in browser

The `html` field in the response is a self-contained HTML document. To open it directly:

```bash
curl -s -X POST https://web-production-1cddc.up.railway.app/handover \
  -H "Content-Type: application/json" \
  -d @data/sample-request.json \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['html'])" \
  > handover.html && open handover.html
```

---

## Event Types Reference

| Type | Description |
|------|-------------|
| `check_in` | Guest check-in |
| `check_in_issue` | Check-in with a problem (name mismatch, etc.) |
| `maintenance` | Room or facility maintenance issue |
| `complaint` | Guest complaint |
| `compliance` | Regulatory / immigration compliance issue |
| `deposit_issue` | Deposit not collected or disputed |
| `no_show` | Guaranteed booking, guest did not arrive |
| `early_checkout_request` | Guest requesting early departure |
| `damage_report` | Property damage found |
| `finance_note` | Financial note requiring follow-up |
| `incident` | Guest health or safety incident |
| `facilities` | Building / common area issue |
| `lost_keycard` | Lost or replacement keycard |
| `walk_in` | Walk-in guest (no booking) |
| `guest_message` | Note or message from a guest |
| `note` | General staff note |
