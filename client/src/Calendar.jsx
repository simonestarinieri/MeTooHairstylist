import { useCallback, useEffect, useRef, useState } from 'react';
import { useCalendarApp, ScheduleXCalendar } from '@schedule-x/react';
import { createViewDay, createViewWeekAgenda, createViewMonthAgenda, createViewMonthGrid, createViewWeek } from '@schedule-x/calendar';
import { createEventsServicePlugin } from '@schedule-x/events-service';
import '@schedule-x/theme-default/dist/index.css';
import { listAppointments, AuthRequiredError } from './api';
import { calendars, toCalendarEvent, valuesFromAppointment, valuesForSlot } from './appointments';
import AppointmentDialog from './AppointmentDialog';

const isoOf = (zdt) => new Date(zdt.epochMilliseconds).toISOString();

export default function CalendarApp() {
  const [dialog, setDialog] = useState(null); // { initial, appointment }
  const [auth, setAuth] = useState(null); // { loginUrl } when Google needs sign-in
  const [loadError, setLoadError] = useState('');
  const [toast, setToast] = useState('');
  const eventsService = useState(() => createEventsServicePlugin())[0];
  const lastRange = useRef(null);

  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  }, []);

  /** Single read path: server -> DTOs -> calendar events. */
  const load = useCallback(async (range) => {
    lastRange.current = range;
    try {
      const items = await listAppointments(isoOf(range.start), isoOf(range.end));
      setAuth(null);
      setLoadError('');
      return items.map(toCalendarEvent);
    } catch (err) {
      if (err instanceof AuthRequiredError) setAuth({ loginUrl: err.loginUrl });
      else setLoadError(err.message);
      return null;
    }
  }, []);

  const calendar = useCalendarApp({
    locale: 'it-IT',
    timezone: 'Europe/Rome',
    dayBoundaries: { start: '07:00', end: '21:00' },
    firstDayOfWeek: 2,
    defaultView: 'week',
    views: [createViewDay(), createViewWeekAgenda(), createViewWeek(), createViewMonthGrid(), createViewMonthAgenda()],
    calendars,
    events: [],
    weekOptions: { gridHeight: 900, nDays: 5 },
    callbacks: {
      async fetchEvents(range) {
        return (await load(range)) ?? [];
      },
      onEventClick(ev) {
        setDialog({ initial: valuesFromAppointment(ev.appointment), appointment: ev.appointment });
      },
      onDoubleClickDateTime(dt) {
        setDialog({ initial: valuesForSlot(dt), appointment: null });
      },
      onDoubleClickDate(date) {
        setDialog({ initial: valuesForSlot(date), appointment: null });
      },
    },
    plugins: [eventsService],
  });

  // Keep the view fresh when coming back to the tab (other device, or after Google sign-in).
  useEffect(() => {
    const refresh = async () => {
      if (document.visibilityState !== 'visible' || !lastRange.current) return;
      const events = await load(lastRange.current);
      if (events) eventsService.set(events);
    };
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [load, eventsService]);

  // Writes: the server replies with the saved appointment, so patch the calendar directly (no page reload).
  const saved = (appointment, isNew) => {
    const ev = toCalendarEvent(appointment);
    if (isNew) eventsService.add(ev);
    else eventsService.update(ev);
    setDialog(null);
    notify(isNew ? 'Appuntamento creato' : 'Appuntamento aggiornato');
  };
  const deleted = (id) => {
    eventsService.remove(id);
    setDialog(null);
    notify('Appuntamento eliminato');
  };

  return (
    <main className="calendar-page">
      {auth && (
        <div className="banner warn" role="alert">
          <span>Il collegamento a Google Calendar è scaduto.</span>
          <a className="btn primary small" href={auth.loginUrl}>Accedi con Google</a>
        </div>
      )}
      {loadError && !auth && <div className="banner error" role="alert">{loadError}</div>}

      <div className="calendar-card">
        <ScheduleXCalendar calendarApp={calendar} />
      </div>
      <p className="hint">Doppio clic su un orario per aggiungere · clic su un appuntamento per modificarlo</p>

      {dialog && (
        <AppointmentDialog
          initial={dialog.initial}
          appointment={dialog.appointment}
          onClose={() => setDialog(null)}
          onSaved={saved}
          onDeleted={deleted}
        />
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  );
}
