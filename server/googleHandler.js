const { google } = require('googleapis');
const fs = require('node:fs/promises');
const path = require('node:path');
const config = require('./config');
const { fromGoogleEvent, toGoogleEvent } = require('./appointments');

const TOKENS_FILE = path.join(__dirname, 'tokens.json');
const credentials = require(process.env.GOOGLE_CREDENTIALS || './credentials.json');
const web = credentials.web;
const redirectUri =
  process.env.GOOGLE_REDIRECT_URI ||
  web.redirect_uris.find((u) => u.includes('oauth2callback')) ||
  web.redirect_uris[0];

const oauth2Client = new google.auth.OAuth2(web.client_id, web.client_secret, redirectUri);
const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
const scopes = ['https://www.googleapis.com/auth/calendar'];

class AuthRequiredError extends Error {
  constructor() {
    super('Accesso a Google richiesto');
    this.status = 401;
    this.code = 'auth_required';
  }
}

let authorized = false;

async function saveTokens(tokens) {
  let current = {};
  try { current = JSON.parse(await fs.readFile(TOKENS_FILE, 'utf-8')); } catch { /* first run */ }
  const merged = { ...current, ...tokens };
  if (!current.createdAt || tokens.refresh_token) merged.createdAt = Date.now();
  await fs.writeFile(TOKENS_FILE, JSON.stringify(merged, null, 2), { mode: 0o600 });
}

// Google rotates access tokens on its own; persist whatever it gives us.
oauth2Client.on('tokens', (tokens) => saveTokens(tokens).catch((e) => console.error('token save failed:', e.message)));

function refreshTokenExpired(t) {
  // Only present for apps in "testing" mode (refresh token dies after 7 days).
  return Boolean(t.refresh_token_expires_in) && t.createdAt + t.refresh_token_expires_in * 1000 <= Date.now();
}

/** Load stored tokens; true when we can talk to Google. */
async function init() {
  try {
    const t = JSON.parse(await fs.readFile(TOKENS_FILE, 'utf-8'));
    if (!t.refresh_token || refreshTokenExpired(t)) return (authorized = false);
    oauth2Client.setCredentials(t);
    return (authorized = true);
  } catch {
    return (authorized = false);
  }
}

const isAuthorized = () => authorized;

function authorizationUrl(state) {
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: scopes,
    prompt: 'consent', // needed to always receive a refresh_token
    include_granted_scopes: true,
    state,
  });
}

async function handleCallback(query, expectedState) {
  if (query.error || !query.code || !expectedState || query.state !== expectedState) return false;
  const { tokens } = await oauth2Client.getToken(query.code);
  oauth2Client.setCredentials(tokens);
  await saveTokens({ ...tokens, createdAt: Date.now() });
  authorized = true;
  return true;
}

async function revoke() {
  const t = JSON.parse(await fs.readFile(TOKENS_FILE, 'utf-8'));
  await oauth2Client.revokeToken(t.access_token || t.refresh_token);
  await fs.rm(TOKENS_FILE, { force: true });
  authorized = false;
}

/** Run a Calendar call; turn "token no longer valid" into AuthRequiredError. */
async function call(fn) {
  if (!authorized && !(await init())) throw new AuthRequiredError();
  try {
    return await fn();
  } catch (err) {
    const msg = String(err?.response?.data?.error || err?.message || '');
    if (err?.code === 401 || msg.includes('invalid_grant')) {
      authorized = false;
      throw new AuthRequiredError();
    }
    throw err;
  }
}

const calendarId = () => config.calendarId;

exports.init = init;
exports.isAuthorized = isAuthorized;
exports.authorizationUrl = authorizationUrl;
exports.handleCallback = handleCallback;
exports.revoke = revoke;
exports.AuthRequiredError = AuthRequiredError;

exports.list = (start, end) =>
  call(async () => {
    const { data } = await calendar.events.list({
      calendarId: calendarId(),
      timeMin: start.toISOString(),
      timeMax: end.toISOString(),
      singleEvents: true,
      orderBy: 'startTime',
      maxResults: 500,
    });
    return (data.items ?? []).filter((e) => e.status !== 'cancelled').map(fromGoogleEvent).filter(Boolean);
  });

exports.create = (input) =>
  call(async () => {
    const { data } = await calendar.events.insert({ calendarId: calendarId(), requestBody: toGoogleEvent(input) });
    return fromGoogleEvent(data);
  });

// patch (not update) so fields we don't manage are left untouched.
exports.update = (id, input) =>
  call(async () => {
    const { data } = await calendar.events.patch({ calendarId: calendarId(), eventId: id, requestBody: toGoogleEvent(input, { patch: true }) });
    return fromGoogleEvent(data);
  });

exports.remove = (id) =>
  call(async () => {
    await calendar.events.delete({ calendarId: calendarId(), eventId: id });
  });

exports.markReminderSent = (id) =>
  call(async () => {
    await calendar.events.patch({
      calendarId: calendarId(),
      eventId: id,
      requestBody: { extendedProperties: { private: { reminderSentAt: new Date().toISOString() } } },
    });
  });
