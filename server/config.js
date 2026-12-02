// Central place for every setting. Everything can be overridden with env vars.
const port = Number(process.env.PORT) || 5000;

module.exports = {
  port,
  serverUrl: process.env.SERVER_URL || `http://localhost:${port}`,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
  timeZone: process.env.TIME_ZONE || 'Europe/Rome',
  calendarId: process.env.CALENDAR_ID,
  sessionSecret: process.env.SESSION_SECRET || null, // random per boot if unset
  reminderCron: process.env.REMINDER_CRON || '0 9 * * *', // every day at 09:00
  openLoginOnStart: process.env.OPEN_LOGIN_ON_START !== 'false',
  whatsapp: {
    numberId: process.env.WA_BUSINESS_NUMBER_ID,
    token: process.env.WA_ACCESS_TOKEN,
    template: process.env.WA_TEMPLATE || 'metoohairstylistreminder',
    language: process.env.WA_LANGUAGE || 'it',
    countryPrefix: process.env.WA_COUNTRY_PREFIX || '+39',
  },
};
