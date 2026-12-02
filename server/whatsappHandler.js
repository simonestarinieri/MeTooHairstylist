const axios = require('axios');
const { whatsapp: wa, timeZone } = require('./config');

const http = axios.create({
  baseURL: `https://graph.facebook.com/${wa.numberId}`,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

const text = (name, value) => ({ type: 'text', parameter_name: name, text: String(value) });

function buildMessage(a) {
  const start = new Date(a.start);
  return {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: wa.countryPrefix + a.phone,
    type: 'template',
    template: {
      name: wa.template,
      language: { code: wa.language },
      components: [
        { type: 'header', parameters: [text('service', a.service || 'Appuntamento')] },
        {
          type: 'body',
          parameters: [
            text('customer_name', a.client),
            text('appointment_date', start.toLocaleDateString('it-IT', { dateStyle: 'long', timeZone })),
            text('appointment_time', start.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', timeZone })),
          ],
        },
      ],
    },
  };
}

/** Send one reminder. Throws on failure. */
exports.sendReminder = async (appointment) => {
  if (!wa.numberId || !wa.token) throw new Error('WA_BUSINESS_NUMBER_ID / WA_ACCESS_TOKEN non configurati');
  const { data } = await http.post('/messages', buildMessage(appointment), {
    headers: { Authorization: `Bearer ${wa.token}` },
  });
  return data;
};
