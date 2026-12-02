import { Temporal } from 'temporal-polyfill';

export const SERVICE_SUGGESTIONS = ['Piega', 'Taglio', 'Taglio uomo', 'Barba', 'Colore', 'Meches', 'Trattamento'];
export const DEFAULT_WORKER = 'Federico';

// Colour families by service, matching the logo's magenta -> blue sweep.
const palette = (name, main, container, onContainer) => ({
  colorName: name, // must be a plain word: it becomes part of a CSS variable name
  lightColors: { main, container, onContainer },
  darkColors: { main: container, container: onContainer, onContainer: container },
});

export const calendars = {
  piega: palette('piega', '#e5238c', '#fde4f1', '#7a0f48'),
  taglio: palette('taglio', '#3f51d9', '#e3e7fc', '#1c2a8a'),
  colore: palette('colore', '#8e3fd9', '#f0e4fc', '#4a1a80'),
  trattamento: palette('trattamento', '#0f9d8a', '#ddf5f1', '#0a5a4e'),
  uomo: palette('uomo', '#d97b00', '#fdf0d9', '#7a4a00'),
  altro: palette('altro', '#5b6070', '#eceef2', '#2a2e3a'),
};

export function serviceKey(service = '') {
  const s = service.toLowerCase();
  if (/uomo|barba/.test(s)) return 'uomo';
  if (/color|tint|meches|schiarit/.test(s)) return 'colore';
  if (/piega/.test(s)) return 'piega';
  if (/taglio/.test(s)) return 'taglio';
  if (/trattament|cheratina|maschera/.test(s)) return 'trattamento';
  return 'altro';
}

const zoned = (iso, timeZone) => Temporal.Instant.from(iso).toZonedDateTimeISO(timeZone);

/** Server appointment -> Schedule-X event. The DTO rides along as `appointment`. */
export function toCalendarEvent(a) {
  return {
    id: a.id,
    title: [a.service, a.client].filter(Boolean).join(' · '),
    start: zoned(a.start, a.timeZone),
    end: zoned(a.end, a.timeZone),
    calendarId: serviceKey(a.service),
    appointment: a,
  };
}

const hhmm = (t) => t.toString({ smallestUnit: 'minute' });

/** Server appointment -> initial form values. */
export function valuesFromAppointment(a) {
  const start = zoned(a.start, a.timeZone);
  const end = zoned(a.end, a.timeZone);
  return {
    client: a.client,
    phone: a.phone,
    worker: a.worker,
    service: a.service,
    date: start.toPlainDate().toString(),
    startTime: hhmm(start.toPlainTime()),
    endTime: hhmm(end.toPlainTime()),
  };
}

/** A clicked slot (ZonedDateTime/PlainDateTime) or a clicked day (PlainDate) -> blank form, 1h long. */
export function valuesForSlot(slot) {
  const date = slot.toPlainDate();
  let start = slot.toPlainTime ? slot.toPlainTime() : Temporal.PlainTime.from('09:00');
  start = start.with({ minute: start.minute - (start.minute % 15), second: 0, millisecond: 0, microsecond: 0, nanosecond: 0 });
  const end = start.hour >= 23 ? Temporal.PlainTime.from('23:59') : start.add({ hours: 1 });
  return {
    client: '',
    phone: '',
    worker: DEFAULT_WORKER,
    service: 'Piega',
    date: date.toString(),
    startTime: hhmm(start),
    endTime: hhmm(end),
  };
}
