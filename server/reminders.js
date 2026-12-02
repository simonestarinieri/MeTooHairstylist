const cron = require('node-cron');
const config = require('./config');
const google = require('./googleHandler');
const whatsapp = require('./whatsappHandler');
const { zonedToDate, todayIn, addDays } = require('./timeUtil');
const { exec } = require('node:child_process');

function openInBrowser(url) {
  const cmd = process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
  exec(cmd, () => {}); // best effort
}

/** Ask the owner to sign in again (the server runs on their own machine). */
function requestLogin() {
  const url = `${config.serverUrl}/login`;
  console.warn(`Google non autorizzato. Accedi qui: ${url}`);
  if (config.openLoginOnStart) openInBrowser(url);
}

/** WhatsApp reminders for tomorrow's appointments; each one is sent at most once. */
async function sendTomorrowReminders() {
  const tomorrow = addDays(todayIn(config.timeZone), 1);
  const start = zonedToDate(tomorrow, '00:00', config.timeZone);
  const end = zonedToDate(addDays(tomorrow, 1), '00:00', config.timeZone);
  const stats = { sent: 0, skipped: 0, failed: 0 };

  for (const a of await google.list(start, end)) {
    if (a.reminderSent || !a.phone) { stats.skipped++; continue; }
    try {
      await whatsapp.sendReminder(a);
      await google.markReminderSent(a.id);
      stats.sent++;
    } catch (err) {
      stats.failed++;
      console.error(`Promemoria fallito per ${a.client}:`, err.response?.data?.error?.message || err.message);
    }
  }
  console.log(`Promemoria per ${tomorrow}:`, stats);
  return stats;
}

function schedule() {
  cron.schedule(
    config.reminderCron,
    async () => {
      try {
        await sendTomorrowReminders();
      } catch (err) {
        if (err instanceof google.AuthRequiredError) requestLogin();
        else console.error(err);
      }
    },
    { timezone: config.timeZone },
  );
}

module.exports = { schedule, sendTomorrowReminders, requestLogin };
