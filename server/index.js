const crypto = require('node:crypto');
const express = require('express');
const session = require('express-session');
const cors = require('cors');
const config = require('./config');
const google = require('./googleHandler');
const reminders = require('./reminders');
const { parseInput, ValidationError } = require('./appointments');

const app = express();
app.use(cors({ origin: config.clientUrl }));
app.use(express.json());
app.use(
  session({
    secret: config.sessionSecret || crypto.randomBytes(32).toString('hex'),
    resave: false,
    saveUninitialized: false,
  }),
);

// ---------- Google sign-in (browser navigations, not XHR) ----------

app.get('/login', (req, res) => {
  req.session.oauthState = crypto.randomBytes(24).toString('hex');
  res.redirect(google.authorizationUrl(req.session.oauthState));
});

app.get('/oauth2callback', async (req, res) => {
  const ok = await google.handleCallback(req.query, req.session.oauthState).catch((e) => {
    console.error('OAuth callback failed:', e.message);
    return false;
  });
  delete req.session.oauthState;
  if (!ok) return res.redirect('/login');
  res.redirect(config.clientUrl);
});

app.get('/revoke', async (req, res, next) => {
  try {
    await google.revoke();
    res.json({ revoked: true });
  } catch (err) { next(err); }
});

// ---------- JSON API ----------
// Errors are always JSON: { error: <code|message>, fields?, loginUrl? }

const api = express.Router();

api.get('/status', (req, res) => {
  res.json({ authorized: google.isAuthorized(), loginUrl: `${config.serverUrl}/login` });
});

api.get('/appointments', async (req, res) => {
  const start = new Date(req.query.start);
  const end = new Date(req.query.end);
  if (isNaN(start) || isNaN(end) || end <= start || end - start > 100 * 864e5) {
    return res.status(400).json({ error: 'Intervallo non valido' });
  }
  res.json({ appointments: await google.list(start, end) });
});

api.post('/appointments', async (req, res) => {
  res.status(201).json({ appointment: await google.create(parseInput(req.body)) });
});

api.put('/appointments/:id', async (req, res) => {
  res.json({ appointment: await google.update(req.params.id, parseInput(req.body)) });
});

api.delete('/appointments/:id', async (req, res) => {
  await google.remove(req.params.id);
  res.json({ id: req.params.id });
});

app.use('/api', api);

// Express 5 forwards rejected promises here automatically.
app.use((err, req, res, next) => {
  if (err instanceof google.AuthRequiredError) {
    return res.status(401).json({ error: 'auth_required', loginUrl: `${config.serverUrl}/login` });
  }
  if (err instanceof ValidationError) {
    return res.status(400).json({ error: err.message, fields: err.fields });
  }
  const status = err?.code === 404 || err?.code === 410 ? 404 : 500;
  console.error(err?.response?.data || err);
  res.status(status).json({ error: status === 404 ? 'Appuntamento non trovato' : 'Errore del server' });
});

// ---------- Boot ----------

app.listen(config.port, async () => {
  console.log('server started on port:', config.port);
  if (!(await google.init())) reminders.requestLogin();
  // NOTE: no reminders on boot (the old version re-sent them on every restart).
  reminders.schedule();
});
