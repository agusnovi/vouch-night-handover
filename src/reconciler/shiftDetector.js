function parseTimezoneOffset(tz) {
  const match = tz.match(/^([+-])(\d{2}):(\d{2})$/);
  if (!match) return 0;
  const sign = match[1] === '+' ? 1 : -1;
  return sign * (parseInt(match[2]) * 60 + parseInt(match[3]));
}

function toUtcMs(isoString) {
  return new Date(isoString).getTime();
}

function shiftWindowMs(shiftDate, timezone) {
  const offsetMin = parseTimezoneOffset(timezone);
  const offsetMs = offsetMin * 60 * 1000;

  // shift starts 23:00 local time on shiftDate
  const startLocal = new Date(`${shiftDate}T23:00:00Z`);
  const startUtc = startLocal.getTime() - offsetMs;

  // shift ends 07:00 local time the next day
  const [y, m, d] = shiftDate.split('-').map(Number);
  const nextDate = new Date(Date.UTC(y, m - 1, d + 1));
  const endStr = nextDate.toISOString().slice(0, 10);
  const endLocal = new Date(`${endStr}T07:00:00Z`);
  const endUtc = endLocal.getTime() - offsetMs;

  return { startUtc, endUtc };
}

function isTonight(timestamp, shiftDate, timezone) {
  if (!timestamp) return false;
  const { startUtc, endUtc } = shiftWindowMs(shiftDate, timezone);
  const ts = toUtcMs(timestamp);
  return ts >= startUtc && ts <= endUtc;
}

module.exports = { isTonight, shiftWindowMs };
