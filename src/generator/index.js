const { generate } = require('../llm');
const { buildHandoverPrompt } = require('./prompt');
const { renderHtml } = require('./htmlRenderer');
const logger = require('../logger');

function getMorningOf(shiftDate) {
  const [y, m, d] = shiftDate.split('-').map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + 1));
  return next.toISOString().slice(0, 10);
}

async function generate_handover(threads, { hotel, shift_date }) {
  const start = Date.now();
  const morningOf = getMorningOf(shift_date);

  const prompt = buildHandoverPrompt(threads, hotel, morningOf);
  const raw = await generate(prompt, { jsonMode: true, temperature: 0.1 });

  let parsed;
  try {
    const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim();
    parsed = JSON.parse(cleaned);
  } catch {
    logger.error('generator_parse_error', { hotel_id: hotel.id, shift_date, raw: raw.slice(0, 200) });
    throw new Error('Failed to parse handover JSON from LLM');
  }

  const sections = parsed.sections || {};
  ['immediate_action', 'follow_up_today', 'fyi_resolved', 'flagged'].forEach((k) => {
    if (!Array.isArray(sections[k])) sections[k] = [];
  });

  const handover = {
    hotel: hotel.name,
    hotel_id: hotel.id,
    morning_of: morningOf,
    generated_at: new Date().toISOString(),
    sections,
  };

  logger.info('generation_complete', {
    hotel_id: hotel.id,
    shift_date,
    immediate_action: sections.immediate_action.length,
    follow_up_today: sections.follow_up_today.length,
    fyi_resolved: sections.fyi_resolved.length,
    flagged: sections.flagged.length,
    duration_ms: Date.now() - start,
  });

  return {
    handover,
    html: renderHtml(handover),
  };
}

module.exports = { generate_handover };
