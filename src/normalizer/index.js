const { normalizeJsonEvents } = require('./jsonNormalizer');
const { normalizeNightLog } = require('./textNormalizer');
const logger = require('../logger');

async function normalize({ events, night_log_text, shift_date }, hotel) {
  const start = Date.now();

  const jsonEvents = normalizeJsonEvents(events);

  let nightLogEvents = [];
  if (night_log_text) {
    nightLogEvents = await normalizeNightLog(night_log_text, shift_date);
    logger.info('night_log_parsed', {
      hotel_id: hotel.id,
      shift_date,
      night_log_events_extracted: nightLogEvents.length,
    });
  }

  const allEvents = [...jsonEvents, ...nightLogEvents];

  logger.info('normalization_complete', {
    hotel_id: hotel.id,
    shift_date,
    json_events: jsonEvents.length,
    night_log_events: nightLogEvents.length,
    total_events: allEvents.length,
    duration_ms: Date.now() - start,
  });

  return allEvents;
}

module.exports = { normalize };
