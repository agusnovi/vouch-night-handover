const { buildThreads } = require('./threadBuilder');
const logger = require('../logger');

function reconcile(events, { shift_date, hotel }) {
  const start = Date.now();

  const threads = buildThreads(events, shift_date, hotel.timezone);

  const counts = threads.reduce((acc, t) => {
    acc[t.classification] = (acc[t.classification] || 0) + 1;
    return acc;
  }, {});

  logger.info('reconciliation_complete', {
    hotel_id: hotel.id,
    shift_date,
    threads_total: threads.length,
    ...counts,
    duration_ms: Date.now() - start,
  });

  return threads;
}

module.exports = { reconcile };
