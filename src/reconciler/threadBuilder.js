const { detectInjection } = require('./injectionDetector');
const { isTonight } = require('./shiftDetector');

const TYPE_FAMILY = {
  check_in: 'checkin',
  check_in_issue: 'checkin',
  maintenance: 'maintenance',
  facilities: 'maintenance',
  complaint: 'complaint',
  compliance: 'compliance',
  deposit_issue: 'finance',
  finance_note: 'finance',
  no_show: 'finance',
  early_checkout_request: 'checkout',
  damage_report: 'damage',
  incident: 'incident',
  lost_keycard: 'keycard',
  walk_in: 'walkin',
  guest_message: 'message',
  note: 'note',
};

function getFamily(type) {
  return TYPE_FAMILY[type] || 'other';
}

function extractRoomFromText(text) {
  const match = text.match(/\broom\s+(\d{3})\b|\b(\d{3})\b/i);
  return match ? (match[1] || match[2]) : null;
}

function getThreadKey(event) {
  const family = getFamily(event.type);

  // All compliance events are one thread (scanner issue)
  if (family === 'compliance') return 'compliance';

  // Facilities with no room — try to find a room number in description
  if (family === 'maintenance' && !event.room) {
    const room = extractRoomFromText(event.description);
    return room ? `maintenance-${room}` : 'facilities-general';
  }

  if (event.room) return `${family}-${event.room}`;

  // No room: group by family + standalone id (won't merge with others)
  return `${family}-standalone-${event.id}`;
}

function buildTimeline(events) {
  return [...events]
    .filter((e) => e.timestamp)
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
    .map((e) => ({
      event_id: e.id,
      timestamp: e.timestamp,
      source: e.source,
      summary: e.description,
      status: e.status,
    }));
}

function classifyThread(events, shiftDate, timezone) {
  const tonightEvents = events.filter((e) => isTonight(e.timestamp, shiftDate, timezone));
  const historicalEvents = events.filter((e) => !isTonight(e.timestamp, shiftDate, timezone));

  const hasHistorical = historicalEvents.length > 0;
  const hasTonightResolved = tonightEvents.some((e) => e.status === 'resolved');
  const hasTonightUnresolved = tonightEvents.some((e) => e.status !== 'resolved');

  // Contradiction: same issue has conflicting status signals
  const allStatuses = events.map((e) => e.status);
  const hasContradiction =
    hasHistorical &&
    allStatuses.includes('resolved') &&
    allStatuses.includes('unresolved');

  if (hasContradiction) return 'contradictory';
  if (!hasHistorical && tonightEvents.length > 0) return 'new_tonight';
  if (hasHistorical && hasTonightResolved && !hasTonightUnresolved) return 'newly_resolved';
  return 'still_open';
}

function buildThreads(events, shiftDate, timezone) {
  const groups = new Map();

  for (const event of events) {
    // Pre-classify injection before grouping
    if (detectInjection(event.description)) {
      const key = `suspicious-${event.id}`;
      groups.set(key, { events: [event], forced: 'suspicious' });
      continue;
    }

    const key = getThreadKey(event);
    if (!groups.has(key)) groups.set(key, { events: [], forced: null });
    groups.get(key).events.push(event);
  }

  const threads = [];

  for (const [key, { events: groupEvents, forced }] of groups) {
    const sorted = [...groupEvents].sort(
      (a, b) => new Date(a.timestamp || 0) - new Date(b.timestamp || 0)
    );

    const classification = forced || classifyThread(sorted, shiftDate, timezone);
    const tonightEvents = sorted.filter((e) => isTonight(e.timestamp, shiftDate, timezone));
    const latestEvent = sorted[sorted.length - 1];

    const allFlags = sorted.flatMap((e) => e.flags || []);
    if (allFlags.includes('unclear')) allFlags.push('needs_review');

    threads.push({
      thread_id: `thread-${key}`,
      classification,
      room: sorted.find((e) => e.room)?.room || null,
      guest: sorted.find((e) => e.guest)?.guest || null,
      type: sorted[0].type,
      source_event_ids: sorted.map((e) => e.id),
      timeline: buildTimeline(sorted),
      current_status: latestEvent?.status || 'pending',
      latest_description: latestEvent?.description || '',
      is_tonight: tonightEvents.length > 0,
      flags: [...new Set(allFlags)],
    });
  }

  return threads;
}

module.exports = { buildThreads };
