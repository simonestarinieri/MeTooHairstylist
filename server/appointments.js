// The single definition of what an "appointment" is, and how it maps to and
// from a Google Calendar event. Both the HTTP API and the WhatsApp reminders
// use this, so the rest of the code never touches raw Google events.
const { timeZone } = require('./config');

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

class ValidationError extends Error {
  constructor(fields) {
    super('Dati non validi');
    this.status = 400;
    this.fields = fields;
  }
}

/** Keep digits only and drop a leading Italian prefix: "+39 333 123 4567" -> "3331234567". */
function normalizePhone(raw) {
  let digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.startsWith('0039')) digits = digits.slice(4);
  else if (digits.length > 10 && digits.startsWith('39')) digits = digits.slice(2);
  return digits;
}

/** Validate + clean the body sent by the client. Throws ValidationError. */
function parseInput(body = {}) {
  const fields = {};
  const text = (v) => String(v ?? '').trim();
  const out = {
    client: text(body.client),
    phone: normalizePhone(body.phone),
    worker: text(body.worker),
    service: text(body.service),
    date: text(body.date),
    startTime: text(body.startTime),
    endTime: text(body.endTime),
  };
  if (!out.client) fields.client = 'Inserisci il nome del cliente';
  if (!out.service) fields.service = 'Inserisci il servizio';
  if (out.phone && !/^\d{6,11}$/.test(out.phone)) fields.phone = 'Numero di telefono non valido';
  if (!DATE_RE.test(out.date)) fields.date = 'Data non valida';
  if (!TIME_RE.test(out.startTime)) fields.startTime = 'Ora non valida';
  if (!TIME_RE.test(out.endTime)) fields.endTime = 'Ora non valida';
  if (!fields.startTime && !fields.endTime && out.endTime <= out.startTime) {
    fields.endTime = "L'ora di fine deve essere dopo l'inizio";
  }
  if (Object.keys(fields).length) throw new ValidationError(fields);
  return out;
}

/** Appointment fields -> Google Calendar event body. Times are sent as local wall-clock + zone. */
function toGoogleEvent(a, { patch = false } = {}) {
  // Google rejects null/empty values on insert. On patch, null deletes a property.
  const meta = { client: a.client, phone: a.phone, worker: a.worker, service: a.service };
  const priv = {};
  for (const [k, v] of Object.entries(meta)) {
    if (v) priv[k] = v;
    else if (patch) priv[k] = null;
  }
  if (patch) priv.reminderSentAt = null; // event changed -> allow a fresh reminder
  return {
    summary: `${a.service} ${a.client}`,
    description: [`Cliente: ${a.client}`, a.phone && `Telefono: ${a.phone}`, a.worker && `Gestito da: ${a.worker}`, `Servizio: ${a.service}`]
      .filter(Boolean)
      .join('\n'),
    start: { dateTime: `${a.date}T${a.startTime}:00`, timeZone },
    end: { dateTime: `${a.date}T${a.endTime}:00`, timeZone },
    // Structured data lives here instead of a hand-built JSON string in the description.
    extendedProperties: { private: priv },
  };
}

/** Google event -> clean appointment DTO (or null for all-day / unusable events). */
function fromGoogleEvent(event) {
  if (!event?.start?.dateTime || !event?.end?.dateTime) return null; // all-day events are not appointments
  const meta = { ...(event.extendedProperties?.private ?? {}) };

  // Events created by the old version stored JSON in the description.
  if (!meta.client && event.description) {
    try {
      const legacy = JSON.parse(event.description);
      meta.client = legacy.client;
      meta.worker = legacy.worker;
      meta.phone = legacy.phone;
      meta.service = legacy.type;
    } catch { /* plain-text description, ignore */ }
  }

  return {
    id: event.id,
    client: meta.client || event.summary || '',
    phone: normalizePhone(meta.phone),
    worker: meta.worker || '',
    service: meta.service || '',
    start: event.start.dateTime, // ISO with offset
    end: event.end.dateTime,
    timeZone: event.start.timeZone || timeZone,
    reminderSent: Boolean(meta.reminderSentAt),
  };
}

module.exports = { parseInput, toGoogleEvent, fromGoogleEvent, normalizePhone, ValidationError };
