import React, { useState } from 'react';
import { Zap, CheckCircle2 } from 'lucide-react';
import api, { getSessionUser } from '../services/api';

// "Need care today?" – an urgent call-back request. It reaches the admin panel's Emergency Requests
// page (and the care team's notifications) so someone calls back straight away.
// Not for medical emergencies – those go to 108.
const NEEDS = ['Nurse needed today', 'Doctor home visit today', 'Caretaker needed today', 'Patient fell / needs help moving', 'Other urgent need'];

export default function UrgentHelp({ className = '' }) {
  const user = getSessionUser();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ patientName: user?.role === 'patient' ? user.name || '' : '', phone: user?.role === 'patient' ? String(user.phone || '').replace(/\D/g, '').slice(-10) : '', location: '', type: NEEDS[0], notes: '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: k === 'phone' ? e.target.value.replace(/\D/g, '').slice(0, 10) : e.target.value });
  const field = 'w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-secondary/40';

  const submit = async (e) => {
    e.preventDefault();
    if (!form.patientName.trim()) return setMsg({ ok: false, text: 'Please enter the patient name.' });
    if (!/^[6-9]\d{9}$/.test(form.phone)) return setMsg({ ok: false, text: 'Please enter a valid 10-digit mobile number.' });
    if (form.location.trim().length < 3) return setMsg({ ok: false, text: 'Please enter the area / address where help is needed.' });
    setBusy(true); setMsg(null);
    try {
      const r = await api.createEmergency({ ...form, patientName: form.patientName.trim(), location: form.location.trim(), notes: form.notes.trim(), priority: 'HIGH' });
      setMsg({ ok: true, text: r?.message || 'Request received – our team will call you shortly.' });
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`rounded-2xl bg-amber-50 border border-amber-100 p-5 text-[14px] text-amber-950 ${className}`} data-testid="urgent-help">
      <div className="flex gap-3">
        <Zap className="w-5 h-5 shrink-0 text-amber-600" />
        <div className="flex-1 min-w-0">
          <p><span className="font-semibold">Need care today?</span> Send an urgent request and our care team calls you back right away.</p>
          {!open && !msg?.ok && <button type="button" onClick={() => setOpen(true)} className="mt-2 font-bold text-amber-800 underline" data-testid="urgent-open">Request an urgent call-back</button>}
        </div>
      </div>
      {msg?.ok ? (
        <p className="mt-3 flex items-center gap-2 font-semibold text-emerald-700" role="status"><CheckCircle2 className="w-4 h-4" /> {msg.text}</p>
      ) : open && (
        <form onSubmit={submit} className="mt-4 grid gap-3" noValidate>
          <div className="grid sm:grid-cols-2 gap-3">
            <input aria-label="Patient name" className={field} placeholder="Patient name" value={form.patientName} onChange={set('patientName')} />
            <input aria-label="Mobile number" className={field} placeholder="Mobile number" inputMode="numeric" value={form.phone} onChange={set('phone')} />
          </div>
          <input aria-label="Area / address" className={field} placeholder="Area / address (e.g. Anna Nagar, Chennai)" value={form.location} onChange={set('location')} />
          <select aria-label="What is needed" className={field} value={form.type} onChange={set('type')}>
            {NEEDS.map((n) => <option key={n}>{n}</option>)}
          </select>
          <textarea aria-label="Details" rows={2} className={field} placeholder="Anything we should know (optional)" value={form.notes} onChange={set('notes')} />
          {msg && !msg.ok && <p role="alert" className="text-[13px] font-semibold text-red-600">{msg.text}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold px-4 py-2.5 disabled:opacity-60" data-testid="urgent-submit">{busy ? 'Sending…' : 'Send urgent request'}</button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-black/10 bg-white px-4 py-2.5 font-semibold">Cancel</button>
          </div>
          <p className="text-[12px] text-amber-900/70">For a medical emergency call 108 – Carevaa is not an emergency service.</p>
        </form>
      )}
    </div>
  );
}
