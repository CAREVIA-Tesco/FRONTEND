import React, { useEffect, useState } from 'react';
import { X, CalendarClock } from 'lucide-react';
import api from '../services/api';

// Patient: move a visit to another free slot of the same professional. The professional is asked to
// accept the new time (the visit shows "Waiting for confirmation" again until they do).
export const canPatientReschedule = (a) => (a.status === 'Waiting' || a.status === 'Confirmed') && !!a.providerId
  && !(a.attendance?.entries || []).length && !(a.carePlan?.days > 1);

export default function RescheduleVisit({ appointment: a, onClose, onDone }) {
  const [days, setDays] = useState(null);
  const [error, setError] = useState('');
  const [day, setDay] = useState('');
  const [time, setTime] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    api.getProviderSlots(a.providerId, { type: a.consultationType, days: 14 })
      .then((r) => {
        if (!live) return;
        const list = (r.days || []).map((d) => ({ ...d, free: (d.slots || []).filter((s) => s.available) })).filter((d) => d.free.length);
        setDays(list);
        setDay(list[0]?.date || '');
        if (r.configured === false || !list.length) setError('No free times are published for the next two weeks – please call the Carevaa team to change this visit.');
      })
      .catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [a.providerId, a.consultationType]);

  const save = async () => {
    if (!day || !time) return;
    setBusy(true); setError('');
    try {
      const r = await api.rescheduleAppointment(a.id, day, time);
      onDone?.(r?.message || 'New time sent to your professional.');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const current = days?.find((d) => d.date === day);
  const label = (d) => new Date(`${d.date}T12:00:00+05:30`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

  return (
    <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label="Change visit time">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-6 max-h-[90vh] overflow-auto" data-testid="reschedule-dialog">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="text-lg font-bold text-primary flex items-center gap-2"><CalendarClock className="w-5 h-5 text-secondary" /> Change visit time</h3>
            <p className="text-sm text-gray-500 mt-1">{a.provider} · now {a.date} at {a.timeSlot}. {a.provider} will be asked to accept the new time.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1.5 rounded-full hover:bg-gray-100"><X className="w-5 h-5" /></button>
        </div>
        {!days && !error && <p className="text-sm text-gray-500">Loading free times…</p>}
        {days?.length > 0 && (
          <>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {days.map((d) => (
                <button key={d.date} type="button" onClick={() => { setDay(d.date); setTime(''); }} className={`shrink-0 px-3 py-2 rounded-xl text-sm font-semibold border ${d.date === day ? 'bg-primary text-white border-primary' : 'border-gray-200 text-gray-700 hover:bg-gray-50'}`}>{label(d)}</button>
              ))}
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mt-3" data-testid="reschedule-slots">
              {(current?.free || []).map((s) => (
                <button key={s.time} type="button" onClick={() => setTime(s.time)} className={`py-2 rounded-xl text-sm font-semibold border ${s.time === time ? 'bg-secondary text-white border-secondary' : 'border-gray-200 text-gray-700 hover:bg-gray-50'}`}>{s.time}</button>
              ))}
            </div>
          </>
        )}
        {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-600">{error}</p>}
        <div className="flex gap-2 mt-5">
          <button type="button" disabled={!day || !time || busy} onClick={save} className="flex-1 py-3 rounded-xl bg-primary text-white font-bold disabled:opacity-50" data-testid="reschedule-save">{busy ? 'Sending…' : 'Request this time'}</button>
          <button type="button" onClick={onClose} className="px-5 py-3 rounded-xl border border-gray-200 font-bold text-gray-600">Cancel</button>
        </div>
      </div>
    </div>
  );
}
