import { useEffect, useState } from 'react';
import { createAppointment, updateAppointment, deleteAppointment, ApiError } from './api';
import { SERVICE_SUGGESTIONS } from './appointments';

function Field({ label, error, hint, children }) {
  return (
    <label className={`field${error ? ' has-error' : ''}`}>
      <span className="field-label">{label}</span>
      {children}
      {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}

/**
 * One dialog for both creating and editing.
 * props: initial (form values), appointment (null when new), onClose, onSaved(appointment), onDeleted(id)
 */
export default function AppointmentDialog({ initial, appointment, onClose, onSaved, onDeleted }) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const isNew = !appointment;

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !busy && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  const set = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((er) => ({ ...er, [name]: undefined }));
  };

  async function run(action) {
    setBusy(true);
    setFormError('');
    try {
      await action();
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields || {});
        setFormError(Object.keys(err.fields || {}).length ? '' : err.message);
      } else {
        setFormError(err.message || 'Errore imprevisto'); // includes auth errors, handled by the parent too
        throw err;
      }
    } finally {
      setBusy(false);
    }
  }

  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      const saved = isNew ? await createAppointment(values) : await updateAppointment(appointment.id, values);
      onSaved(saved, isNew);
    }).catch(() => {});
  };

  const remove = () =>
    run(async () => {
      await deleteAppointment(appointment.id);
      onDeleted(appointment.id);
    }).catch(() => {});

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <form className="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-title" onSubmit={submit} noValidate>
        <header className="dialog-head">
          <h2 id="dlg-title">{isNew ? 'Nuovo appuntamento' : 'Appuntamento'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Chiudi" disabled={busy}>×</button>
        </header>

        <div className="grid two">
          <Field label="Cliente" error={errors.client}>
            <input name="client" value={values.client} onChange={set} autoFocus={isNew} autoComplete="off" />
          </Field>
          <Field label="Telefono" error={errors.phone} hint={values.phone ? null : 'Senza numero non parte il promemoria WhatsApp'}>
            <input name="phone" type="tel" inputMode="tel" value={values.phone} onChange={set} autoComplete="off" />
          </Field>
          <Field label="Servizio" error={errors.service}>
            <input name="service" list="services" value={values.service} onChange={set} autoComplete="off" />
            <datalist id="services">{SERVICE_SUGGESTIONS.map((s) => <option key={s} value={s} />)}</datalist>
          </Field>
          <Field label="Gestito da" error={errors.worker}>
            <input name="worker" value={values.worker} onChange={set} autoComplete="off" />
          </Field>
        </div>

        <div className="grid three">
          <Field label="Giorno" error={errors.date}>
            <input name="date" type="date" value={values.date} onChange={set} />
          </Field>
          <Field label="Dalle" error={errors.startTime}>
            <input name="startTime" type="time" step="300" value={values.startTime} onChange={set} />
          </Field>
          <Field label="Alle" error={errors.endTime}>
            <input name="endTime" type="time" step="300" value={values.endTime} onChange={set} />
          </Field>
        </div>

        {appointment?.reminderSent && <p className="note">✓ Promemoria WhatsApp già inviato</p>}
        {formError && <p className="form-error" role="alert">{formError}</p>}

        <footer className="dialog-actions">
          {!isNew && (
            <button
              type="button"
              className={`btn danger${confirmDelete ? ' armed' : ''}`}
              disabled={busy}
              onClick={() => (confirmDelete ? remove() : setConfirmDelete(true))}
              onBlur={() => setConfirmDelete(false)}
            >
              {confirmDelete ? 'Conferma eliminazione' : 'Elimina'}
            </button>
          )}
          <span className="spacer" />
          <button type="button" className="btn ghost" onClick={onClose} disabled={busy}>Annulla</button>
          <button type="submit" className="btn primary" disabled={busy}>
            {busy ? 'Salvataggio…' : isNew ? 'Crea' : 'Salva'}
          </button>
        </footer>
      </form>
    </div>
  );
}
