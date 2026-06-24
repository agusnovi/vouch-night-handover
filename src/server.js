require('dotenv').config();
const express = require('express');
const logger = require('./logger');
const { ingest } = require('./ingestor');
const { normalize } = require('./normalizer');
const { reconcile } = require('./reconciler');
const { generate_handover } = require('./generator');

const app = express();
app.use(express.json({ limit: '2mb' }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', version: '1.0.0' });
});

app.post('/handover', async (req, res) => {
  const requestStart = Date.now();

  let hotel_id = 'unknown';
  let shift_date = 'unknown';

  try {
    const data = ingest(req.body);
    hotel_id = data.hotel.id;
    shift_date = data.shift_date;

    logger.info('request_received', {
      hotel_id,
      shift_date,
      events_count: data.events.length,
      has_night_log: !!data.night_log_text,
    });

    const events = await normalize(data, data.hotel);
    const threads = reconcile(events, data);
    const result = await generate_handover(threads, data);

    logger.info('request_complete', {
      hotel_id,
      shift_date,
      duration_ms: Date.now() - requestStart,
    });

    res.json({
      ...result,
      meta: {
        events_processed: events.length,
        threads_found: threads.length,
        duration_ms: Date.now() - requestStart,
      },
    });
  } catch (err) {
    logger.error('request_failed', {
      hotel_id,
      shift_date,
      error: err.message,
      code: err.code,
      duration_ms: Date.now() - requestStart,
    });

    if (err.code === 'VALIDATION_ERROR') {
      return res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: err.message,
        field: err.field,
      });
    }

    res.status(500).json({
      error: 'PIPELINE_ERROR',
      message: err.message,
      hotel_id,
      shift_date,
    });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  logger.info('server_started', { port: PORT, env: process.env.NODE_ENV || 'development' });
});
