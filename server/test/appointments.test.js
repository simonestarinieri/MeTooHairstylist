const test = require('node:test');
const assert = require('node:assert/strict');
const { parseInput, toGoogleEvent, fromGoogleEvent, normalizePhone, ValidationError } = require('../appointments');
const { zonedToDate, todayIn, addDays } = require('../timeUtil');

const valid = { client: ' Maria ', phone: '+39 333 123 4567', worker: 'Federico', service: 'Piega', date: '2026-12-05', startTime: '10:00', endTime: '11:00' };

test('normalizePhone strips formatting and Italian prefix', () => {
  assert.equal(normalizePhone('+39 333 123 4567'), '3331234567');
  assert.equal(normalizePhone('0039 3331234567'), '3331234567');
  assert.equal(normalizePhone('3331234567'), '3331234567');
  assert.equal(normalizePhone(undefined), '');
});

test('parseInput cleans valid input', () => {
  const a = parseInput(valid);
  assert.equal(a.client, 'Maria');
  assert.equal(a.phone, '3331234567');
});

test('parseInput reports per-field errors', () => {
  assert.throws(() => parseInput({ ...valid, client: '', endTime: '09:00', date: 'x' }), (e) => {
    assert.ok(e instanceof ValidationError);
    assert.deepEqual(Object.keys(e.fields).sort(), ['client', 'date', 'endTime']);
    return true;
  });
  assert.doesNotThrow(() => parseInput({ ...valid, phone: '' })); // phone optional
});

test('event round trip keeps quotes safe and data intact', () => {
  const a = parseInput({ ...valid, client: 'Anna "Nanà" D\'Amico' });
  const g = { id: 'e1', ...toGoogleEvent(a), start: { dateTime: '2026-12-05T10:00:00+01:00', timeZone: 'Europe/Rome' }, end: { dateTime: '2026-12-05T11:00:00+01:00' } };
  const back = fromGoogleEvent(g);
  assert.equal(back.client, 'Anna "Nanà" D\'Amico');
  assert.equal(back.service, 'Piega');
  assert.equal(back.start, '2026-12-05T10:00:00+01:00');
  assert.equal(back.reminderSent, false);
});

test('legacy JSON-description events and foreign events still map', () => {
  const legacy = fromGoogleEvent({ id: 'l', summary: 'Piega Rosa', description: '{"client":"Rosa","worker":"Fede","phone":"3331112222","type":"Piega"}', start: { dateTime: '2026-12-05T09:00:00+01:00' }, end: { dateTime: '2026-12-05T10:00:00+01:00' } });
  assert.equal(legacy.client, 'Rosa');
  assert.equal(legacy.phone, '3331112222');
  const foreign = fromGoogleEvent({ id: 'f', summary: 'Dentista', description: 'portare tessera', start: { dateTime: '2026-12-05T09:00:00+01:00' }, end: { dateTime: '2026-12-05T10:00:00+01:00' } });
  assert.equal(foreign.client, 'Dentista');
  assert.equal(fromGoogleEvent({ id: 'x', start: { date: '2026-12-05' }, end: { date: '2026-12-06' } }), null);
});

test('zonedToDate handles winter, summer and DST edges in Rome', () => {
  assert.equal(zonedToDate('2026-12-05', '00:00', 'Europe/Rome').toISOString(), '2026-12-04T23:00:00.000Z');
  assert.equal(zonedToDate('2026-07-05', '00:00', 'Europe/Rome').toISOString(), '2026-07-04T22:00:00.000Z');
  assert.equal(zonedToDate('2026-03-29', '12:00', 'Europe/Rome').toISOString(), '2026-03-29T10:00:00.000Z'); // after spring-forward
  assert.equal(zonedToDate('2026-10-25', '12:00', 'Europe/Rome').toISOString(), '2026-10-25T11:00:00.000Z'); // after fall-back
});

test('todayIn / addDays use the zone, not the host clock', () => {
  assert.equal(todayIn('Europe/Rome', new Date('2026-12-05T23:30:00Z')), '2026-12-06');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});
