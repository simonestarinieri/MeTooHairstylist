import axios from 'axios';

const http = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  timeout: 15000,
});

/** Google sign-in is needed again. `loginUrl` is where to send the user. */
export class AuthRequiredError extends Error {
  constructor(loginUrl) {
    super('Accesso a Google richiesto');
    this.loginUrl = loginUrl;
  }
}

/** Any other failure. `fields` maps form field -> message for validation errors. */
export class ApiError extends Error {
  constructor(message, fields = {}) {
    super(message);
    this.fields = fields;
  }
}

async function request(config) {
  try {
    return (await http(config)).data;
  } catch (err) {
    const res = err.response;
    if (res?.status === 401) throw new AuthRequiredError(res.data?.loginUrl);
    if (res) throw new ApiError(res.data?.error || 'Errore del server', res.data?.fields);
    throw new ApiError('Server non raggiungibile');
  }
}

// All functions deal in the server's appointment DTO:
// { id, client, phone, worker, service, start, end, timeZone, reminderSent }

export const listAppointments = (start, end) =>
  request({ url: '/appointments', params: { start, end } }).then((d) => d.appointments);

export const createAppointment = (values) =>
  request({ method: 'post', url: '/appointments', data: values }).then((d) => d.appointment);

export const updateAppointment = (id, values) =>
  request({ method: 'put', url: `/appointments/${encodeURIComponent(id)}`, data: values }).then((d) => d.appointment);

export const deleteAppointment = (id) =>
  request({ method: 'delete', url: `/appointments/${encodeURIComponent(id)}` });
