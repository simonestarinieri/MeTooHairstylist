# MeTooHairstylist

![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white)
![Google Calendar](https://img.shields.io/badge/Google%20Calendar-4285F4?style=flat-square&logo=googlecalendar&logoColor=white)
![WhatsApp](https://img.shields.io/badge/WhatsApp-25D366?style=flat-square&logo=whatsapp&logoColor=white)

Appointment agenda for a hair salon, with Google Calendar as the data store and automatic WhatsApp reminders for the next day's clients. The interface is in Italian.

## Features

- Day, week and month calendar views (Schedule-X), colour-coded by service
- Double-click a slot to create an appointment; click one to edit or delete it
- Client name, phone, service and staff member stored on the Google Calendar event (`extendedProperties`)
- Google OAuth sign-in with stored, auto-refreshed tokens and a re-login prompt when access expires
- Daily WhatsApp reminder (09:00 by default) for tomorrow's appointments, sent at most once per appointment
- Time-zone and DST-aware date handling (`Europe/Rome` by default)

## Stack

| Part | Technology |
|------|------------|
| Client | React, Schedule-X, Temporal polyfill, Axios |
| Server | Node.js, Express 5, googleapis, node-cron |
| Messaging | WhatsApp Business Cloud API (template messages) |

## Getting started

### Prerequisites

- Node.js 20.6 or newer
- A Google Cloud project with the Calendar API enabled and a **Web application** OAuth client
- A Google Calendar ID
- For reminders: a WhatsApp Business number, access token and an approved message template

### Server

```bash
cd server
npm install
cp .env.example .env      # then fill it in
npm run start:env         # http://localhost:5000
```

Download the OAuth client JSON as `server/credentials.json`, with `http://localhost:5000/oauth2callback` as an authorised redirect URI. On first start the server opens the Google sign-in page.

### Client

```bash
cd client
npm install
npm start                 # http://localhost:3000
```

## Configuration

| Variable | Default | Purpose |
|----------|---------|---------|
| `CALENDAR_ID` | required | Calendar holding the appointments |
| `WA_BUSINESS_NUMBER_ID`, `WA_ACCESS_TOKEN` | required for reminders | WhatsApp Cloud API credentials |
| `WA_TEMPLATE` | `metoohairstylistreminder` | Template name |
| `WA_LANGUAGE` | `it` | Template language |
| `WA_COUNTRY_PREFIX` | `+39` | Prefix added to phone numbers |
| `REMINDER_CRON` | `0 9 * * *` | When reminders are sent |
| `TIME_ZONE` | `Europe/Rome` | Salon time zone |
| `PORT`, `SERVER_URL`, `CLIENT_URL` | `5000`, localhost URLs | Network settings |
| `SESSION_SECRET` | random per start | Session signing key |
| `OPEN_LOGIN_ON_START` | `true` | Open the sign-in page automatically |
| `REACT_APP_API_URL` (client) | `http://localhost:5000/api` | API base URL |

The WhatsApp template needs the named parameters `service` (header), `customer_name`, `appointment_date` and `appointment_time` (body).

## API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/status` | Google authorisation state |
| GET | `/api/appointments?start=&end=` | List appointments (up to 100 days) |
| POST | `/api/appointments` | Create |
| PUT | `/api/appointments/:id` | Update |
| DELETE | `/api/appointments/:id` | Delete |

## Tests

```bash
cd server && npm test
```

## Security note

The API has no user authentication of its own. Run it on a trusted machine or network, not on the public internet.
