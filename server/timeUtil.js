// Small timezone helpers (no dependencies). Dates are handled as plain
// 'YYYY-MM-DD' / 'HH:mm' strings and only turned into instants when needed.

function offsetMinutes(utcMs, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(utcMs));
  const get = (t) => Number(parts.find((p) => p.type === t).value);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  return (asUtc - Math.floor(utcMs / 1000) * 1000) / 60000;
}

/** Wall-clock time in a zone -> real Date (handles DST). */
function zonedToDate(dateStr, timeStr, timeZone) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const first = offsetMinutes(guess, timeZone);
  let ts = guess - first * 60000;
  const second = offsetMinutes(ts, timeZone);
  if (second !== first) ts = guess - second * 60000;
  return new Date(ts);
}

/** Today's calendar date in the given zone, as 'YYYY-MM-DD'. */
function todayIn(timeZone, now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

function addDays(dateStr, n) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

module.exports = { zonedToDate, todayIn, addDays };
