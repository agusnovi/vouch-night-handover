function normalizeJsonEvents(events) {
  return events.map((evt) => ({
    id: evt.id,
    source: 'json',
    timestamp: evt.timestamp,
    type: evt.type,
    room: evt.room ?? null,
    guest: evt.guest ?? null,
    description: evt.description,
    status: evt.status,
    flags: [],
    raw_text: null,
  }));
}

module.exports = { normalizeJsonEvents };
