import React, { useMemo, useState } from 'react';
import { MapPin, Phone, User, Clock, CalendarDays, LogIn, LogOut, CheckCircle2, MessageCircle, Timer, IndianRupee, Repeat, ClipboardCheck, Video, UserX } from 'lucide-react';
import api from '../../services/api';
import { card, area, btnPrimary, btnLine, btnDark, Badge, Empty, Modal, Notice, Tabs, PageHead, Stat, inr, hm, timeOf, dayOf, istToday, waLink } from './ui';
import { lookOf, usesAttendance } from '../../data/partnerServices';

export const isActive = (a) => a.status === 'Waiting' || a.status === 'Confirmed';
export const bucketOf = (a) => (a.status === 'Completed' ? 'Completed' : a.status === 'Cancelled' ? 'Cancelled' : a.ongoing ? 'Ongoing' : 'Upcoming');

// a chip like "Night Shift Nursing" also matches 12-hour bookings that run at night
export function matchesCareType(a, chip) {
  if (!chip || chip === 'All') return true;
  const p = a.carePlan || {};
  if (p.careType === chip) return true;
  if (/Day Shift/.test(chip)) return p.shift === 'Day';
  if (/Night Shift/.test(chip)) return p.shift === 'Night';
  return false;
}

// Accept / decline, check-in / check-out and complete – used on the dashboard and the bookings list
export function useBookingActions(onChanged) {
  const [dialog, setDialog] = useState(null); // { kind, apt }
  const [form, setForm] = useState({ note: '', handover: '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const run = async (fn, okText) => {
    setBusy(true); setMsg(null);
    try { const r = await fn(); setMsg({ ok: true, text: r?.message || okText }); setDialog(null); onChanged?.(); return true; } catch (e) { setMsg({ ok: false, text: e.message }); return false; } finally { setBusy(false); }
  };
  const open = (kind, apt) => { setForm({ note: '', handover: '', link: apt?.ownVideoLink ? apt.videoLink || '' : '' }); setMsg(null); setDialog({ kind, apt }); };
  const accept = (apt) => run(() => api.setAppointmentStatus(apt.id, 'Confirmed'), `${apt.code} accepted`);
  const decline = (apt) => { if (window.confirm?.(`Decline booking ${apt.code}? The care team will arrange someone else.`) === false) return null; return run(() => api.cancelAppointment(apt.id), `${apt.code} declined`); };

  const dialogs = (
    <>
      <Modal open={dialog?.kind === 'checkin'} title={`Check in – ${dialog?.apt?.code || ''}`} onClose={() => setDialog(null)}>
        <p className="text-sm text-primary/70 mb-3">{dialog?.apt?.carePlan?.hoursPerDay ? <>You are starting the duty for <b>{dialog?.apt?.patient}</b></> : <>You have reached <b>{dialog?.apt?.patient}</b>'s home</>} now ({timeOf(new Date())}). The {lookOf(dialog?.apt?.serviceType).person.toLowerCase()} is told that you have arrived.</p>
        <label className="block text-[13px] font-semibold text-primary mb-1.5" htmlFor="ci-note">Note (optional)</label>
        <textarea id="ci-note" rows={3} className={area} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="e.g. Reached home, patient resting" />
        {msg && !msg.ok && <div className="mt-3"><Notice msg={msg} /></div>}
        <div className="flex gap-2 mt-4"><button type="button" disabled={busy} data-testid="confirm-checkin" onClick={() => run(() => api.checkIn(dialog.apt.id, form.note), 'Checked in')} className={btnPrimary}><LogIn className="w-4 h-4" /> {busy ? 'Saving…' : 'Check in now'}</button><button type="button" onClick={() => setDialog(null)} className={btnLine}>Cancel</button></div>
      </Modal>
      <Modal open={dialog?.kind === 'checkout'} title={`Check out – ${dialog?.apt?.code || ''}`} onClose={() => setDialog(null)}>
        <p className="text-sm text-primary/70 mb-3">Checked in at {timeOf(dialog?.apt?.attendance?.open?.checkInAt)}. {dialog?.apt?.carePlan?.hoursPerDay ? 'Add what was done and a handover for the next shift.' : 'Add what was done during this visit.'}</p>
        <label className="block text-[13px] font-semibold text-primary mb-1.5" htmlFor="co-note">{dialog?.apt?.carePlan?.hoursPerDay ? 'Work done this shift' : 'Work done this visit'}</label>
        <textarea id="co-note" rows={3} className={area} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="e.g. Medicines given at 8 AM & 2 PM, dressing changed" />
        <label className="block text-[13px] font-semibold text-primary mb-1.5 mt-3" htmlFor="co-handover">{dialog?.apt?.carePlan?.hoursPerDay ? 'Shift handover' : 'Notes for the next visit (optional)'}</label>
        <textarea id="co-handover" rows={3} className={area} value={form.handover} onChange={(e) => setForm({ ...form, handover: e.target.value })} placeholder="e.g. BP 130/85 at 6 PM. Next dose due 8 PM. Patient to be turned every 2 hours." />
        {msg && !msg.ok && <div className="mt-3"><Notice msg={msg} /></div>}
        <div className="flex gap-2 mt-4"><button type="button" disabled={busy} data-testid="confirm-checkout" onClick={() => run(() => api.checkOut(dialog.apt.id, form), 'Checked out')} className={btnDark}><LogOut className="w-4 h-4" /> {busy ? 'Saving…' : 'Check out'}</button><button type="button" onClick={() => setDialog(null)} className={btnLine}>Cancel</button></div>
      </Modal>
      <Modal open={dialog?.kind === 'noshow'} title={`Patient not available – ${dialog?.apt?.code || ''}`} onClose={() => setDialog(null)}>
        <p className="text-sm text-primary/70 mb-3">Use this when you reached / waited at the visit time but <b>{dialog?.apt?.patient}</b> was not available. The booking is closed as missed, nothing is charged, and the patient and the Carevaa team are told.</p>
        {msg && !msg.ok && <div className="mt-3"><Notice msg={msg} /></div>}
        <div className="flex gap-2 mt-4"><button type="button" disabled={busy} data-testid="confirm-noshow" onClick={() => run(() => api.markNoShow(dialog.apt.id), 'Marked as missed')} className={btnDark}><UserX className="w-4 h-4" /> {busy ? 'Saving…' : 'Mark as missed'}</button><button type="button" onClick={() => setDialog(null)} className={btnLine}>Cancel</button></div>
      </Modal>
      <Modal open={dialog?.kind === 'videolink'} title={`Video call link – ${dialog?.apt?.code || ''}`} onClose={() => setDialog(null)}>
        <p className="text-sm text-primary/70 mb-3">The patient joins the Carevaa video room by default. To use your own Google Meet / Zoom link instead, paste it here – leave it empty to go back to the Carevaa room.</p>
        <label className="block text-[13px] font-semibold text-primary mb-1.5" htmlFor="vl-link">Your meeting link (optional)</label>
        <input id="vl-link" className={area} value={form.link || ''} onChange={(e) => setForm({ ...form, link: e.target.value })} placeholder="https://meet.google.com/…" />
        {msg && !msg.ok && <div className="mt-3"><Notice msg={msg} /></div>}
        <div className="flex gap-2 mt-4"><button type="button" disabled={busy} data-testid="save-videolink" onClick={() => run(() => api.setVideoLink(dialog.apt.id, (form.link || '').trim()), 'Video link saved')} className={btnPrimary}><Video className="w-4 h-4" /> {busy ? 'Saving…' : 'Save link'}</button><button type="button" onClick={() => setDialog(null)} className={btnLine}>Cancel</button></div>
      </Modal>
      <Modal open={dialog?.kind === 'complete'} title={`Complete service – ${dialog?.apt?.code || ''}`} onClose={() => setDialog(null)}>
        <p className="text-sm text-primary/70 mb-3">Mark the whole booking as finished. {dialog?.apt?.attendance?.open ? 'Your open check-in will be closed now. ' : ''}A payment due at the visit is recorded as collected.</p>
        <label className="block text-[13px] font-semibold text-primary mb-1.5" htmlFor="cp-note">Service summary</label>
        <textarea id="cp-note" rows={4} className={area} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Care given, condition at the end, advice for the family" />
        {msg && !msg.ok && <div className="mt-3"><Notice msg={msg} /></div>}
        <div className="flex gap-2 mt-4"><button type="button" disabled={busy} data-testid="confirm-complete" onClick={() => run(() => api.completeAppointment(dialog.apt.id, { symptoms: form.note }), 'Service completed')} className={btnPrimary}><CheckCircle2 className="w-4 h-4" /> {busy ? 'Saving…' : 'Mark completed'}</button><button type="button" onClick={() => setDialog(null)} className={btnLine}>Cancel</button></div>
      </Modal>
    </>
  );
  return { open, accept, decline, dialogs, msg, setMsg, busy };
}

export function BookingCard({ apt, service, actions, compact }) {
  const plan = apt.carePlan || {};
  const att = apt.attendance || {};
  const look = lookOf(service?.key);
  const bucket = bucketOf(apt);
  const today = istToday();
  const startDay = plan.startDate ? new Date(plan.startDate).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) : '';
  const endDay = plan.endDate ? new Date(plan.endDate).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) : startDay;
  const attOn = usesAttendance(service, apt);
  const canCheckIn = attOn && apt.status === 'Confirmed' && !att.open && today >= startDay && today <= (plan.hoursPerDay >= 24 ? new Date(new Date(endDay).getTime() + 864e5).toISOString().slice(0, 10) : endDay);
  const checkedToday = (att.entries || []).some((e) => e.date === today && e.checkOutAt);

  return (
    <div data-testid="booking-card" data-code={apt.code} className={`${card} p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span className="text-[12px] font-semibold text-secondary">{apt.code}</span>
        <Badge tone={apt.status === 'Waiting' ? 'Waiting' : bucket}>{apt.status === 'Waiting' ? 'Needs your answer' : bucket}</Badge>
        {apt.status === 'Waiting' && apt.rescheduled && <span className="text-[11.5px] font-semibold rounded-md bg-amber-50 text-amber-700 px-2 py-0.5">New time requested by the patient</span>}
        {apt.noShow && <span className="text-[11.5px] font-semibold rounded-md bg-gray-100 text-gray-600 px-2 py-0.5">Patient not available</span>}
        {apt.status === 'Cancelled' && apt.cancelledBy === 'system' && <span className="text-[11.5px] font-semibold rounded-md bg-gray-100 text-gray-600 px-2 py-0.5">Expired – not accepted in time</span>}
        {plan.careType && <span className="text-[11.5px] font-semibold rounded-md bg-mint text-accent px-2 py-0.5">{plan.careType}</span>}
        {plan.shift && service?.key !== 'doctor' && <span className="text-[11.5px] font-medium rounded-md bg-tint text-primary/70 px-2 py-0.5">{plan.shift === '24 Hours' ? '24-hour duty' : `${plan.shift} shift`}</span>}
        {isActive(apt) && !apt.ongoing && endDay && endDay < today && <span className="text-[11.5px] font-semibold rounded-md bg-red-50 text-red-600 px-2 py-0.5">Date passed – update or complete</span>}
        {apt.followUp && <span className="text-[11.5px] font-semibold rounded-md bg-blue-50 text-blue-700 px-2 py-0.5 inline-flex items-center gap-1"><Repeat className="w-3 h-3" /> Follow-up</span>}
        {att.open && <span className="text-[11.5px] font-semibold rounded-md bg-emerald-50 text-emerald-700 px-2 py-0.5 inline-flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> On duty since {timeOf(att.open.checkInAt)}</span>}
      </div>
      <div className="flex flex-col lg:flex-row lg:items-start gap-3 lg:gap-6">
        <div className="flex-1 min-w-0 space-y-1.5 text-[13.5px] text-primary/75">
          <p className="flex items-center gap-2 text-[15px] font-semibold text-primary"><User className="w-4 h-4 text-primary/50 shrink-0" /> <span className="truncate">{apt.patient}</span></p>
          <p className="flex items-center gap-2"><CalendarDays className="w-4 h-4 text-primary/50 shrink-0" /> {plan.days > 1 ? `${dayOf(plan.startDate)} → ${dayOf(plan.endDate)} (${plan.days} days)` : apt.date} · {apt.timeSlot}</p>
          {plan.hoursPerDay && <p className="flex items-center gap-2"><Clock className="w-4 h-4 text-primary/50 shrink-0" /> {plan.hoursPerDay} hours{plan.days > 1 ? ' a day' : ''} · working hours from {apt.timeSlot}</p>}
          {!compact && <p className="flex items-start gap-2"><MapPin className="w-4 h-4 text-primary/50 shrink-0 mt-0.5" /> <span className="min-w-0 break-words">{apt.location || '-'}</span></p>}
          <p className="flex items-center gap-2 flex-wrap"><Phone className="w-4 h-4 text-primary/50 shrink-0" />
            {apt.phoneHidden ? <span>Shown after you accept</span> : apt.phone && apt.phone !== '-' ? (<><a href={`tel:${apt.phone}`} className="hover:text-primary font-medium">{apt.phone}</a><a href={waLink(apt.phone)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-emerald-700 text-[12.5px] font-semibold"><MessageCircle className="w-3.5 h-3.5" /> WhatsApp</a></>) : '-'}
          </p>
          <p className="flex items-center gap-2 flex-wrap"><IndianRupee className="w-4 h-4 text-primary/50 shrink-0" /> {inr(apt.fee)} · {apt.paymentStatus === 'Paid' ? 'Paid' : apt.status === 'Cancelled' ? 'Not charged' : 'Collect at visit'}{plan.hourlyRate ? <span className="text-primary/55"> · {inr(plan.hourlyRate)}/hour</span> : null}</p>
          {!compact && apt.reason && <p className="text-[12.5px] text-primary/60">Need: {apt.reason}</p>}
          {!compact && attOn && (att.entries || []).length > 0 && (
            <p className="flex items-center gap-2 text-[12.5px]"><Timer className="w-4 h-4 text-primary/50 shrink-0" /> {att.daysPresent} day{att.daysPresent === 1 ? '' : 's'} attended · {hm(att.workedMinutes)} worked{att.extraMinutes ? <span className="text-amber-700 font-semibold"> · {hm(att.extraMinutes)} extra ({inr(att.extraCharge)})</span> : null}</p>
          )}
          {!compact && att.lastHandover && <p className="text-[12.5px] bg-tint rounded-xl px-3 py-2 text-primary/75"><b className="text-primary">Last handover:</b> {att.lastHandover}</p>}
          {!compact && apt.status === 'Completed' && apt.visitNotes?.symptoms && <p className="text-[12.5px] bg-emerald-50 rounded-xl px-3 py-2 text-emerald-800"><b>Summary:</b> {apt.visitNotes.symptoms}</p>}
        </div>
        {actions && (
          <div className="flex flex-wrap lg:flex-col gap-2 lg:w-44 shrink-0">
            {apt.status === 'Waiting' && (<>
              <button type="button" data-testid="accept-booking" onClick={() => actions.accept(apt)} className={`${btnPrimary} flex-1 lg:flex-none`}>Accept</button>
              <button type="button" onClick={() => actions.decline(apt)} className={`${btnLine} flex-1 lg:flex-none`}>Decline</button>
            </>)}
            {attOn && att.open && <button type="button" data-testid="checkout-btn" onClick={() => actions.open('checkout', apt)} className={`${btnDark} flex-1 lg:flex-none`}><LogOut className="w-4 h-4" /> Check out</button>}
            {canCheckIn && <button type="button" data-testid="checkin-btn" onClick={() => actions.open('checkin', apt)} className={`${btnPrimary} flex-1 lg:flex-none`}><LogIn className="w-4 h-4" /> {checkedToday ? 'Check in again' : 'Check in'}</button>}
            {apt.videoLink && <a href={apt.videoLink} target="_blank" rel="noreferrer" data-testid="join-video" className={`${btnPrimary} flex-1 lg:flex-none`}><Video className="w-4 h-4" /> Join video call</a>}
            {apt.consultationType === 'online' && isActive(apt) && <button type="button" onClick={() => actions.open('videolink', apt)} className={`${btnLine} flex-1 lg:flex-none`}>{apt.ownVideoLink ? 'Change video link' : 'Use my own link'}</button>}
            {apt.status === 'Confirmed' && !att.open && new Date(apt.scheduledAt).getTime() <= Date.now() && <button type="button" data-testid="noshow-btn" onClick={() => actions.open('noshow', apt)} className={`${btnLine} flex-1 lg:flex-none`}><UserX className="w-4 h-4" /> Patient not available</button>}
            {apt.status === 'Confirmed' && <button type="button" data-testid="complete-btn" onClick={() => actions.open('complete', apt)} className={`${btnLine} flex-1 lg:flex-none`}><ClipboardCheck className="w-4 h-4" /> Complete {look.bookings === 'Sessions' ? 'session' : 'service'}</button>}
          </div>
        )}
      </div>
    </div>
  );
}

// Bookings tab: Upcoming / Ongoing / Completed / Cancelled, with the service's care-type filter
export function PartnerBookings({ appointments, service, onChanged, search = '' }) {
  const [tab, setTab] = useState('Upcoming');
  const [chip, setChip] = useState('All');
  const actions = useBookingActions(onChanged);
  const look = lookOf(service?.key);
  const q = search.trim().toLowerCase();
  const list = useMemo(() => appointments
    .filter((a) => matchesCareType(a, chip))
    .filter((a) => !q || [a.code, a.patient, a.phone, a.location, a.carePlan?.careType].join(' ').toLowerCase().includes(q)), [appointments, chip, q]);
  const count = (b) => list.filter((a) => bucketOf(a) === b).length;
  const shown = list.filter((a) => bucketOf(a) === tab).sort((a, b) => (tab === 'Upcoming' || tab === 'Ongoing' ? new Date(a.scheduledAt) - new Date(b.scheduledAt) : new Date(b.scheduledAt) - new Date(a.scheduledAt)));
  const chips = ['All', ...(service?.careTypes || [])];

  return (
    <div className="space-y-5" data-testid="partner-bookings">
      <PageHead title={look.bookings} sub={`All your ${service?.label || ''} ${look.bookings.toLowerCase()}. Accept new ones, check in and out of each shift, and complete them.`} />
      <Notice msg={actions.msg} />
      {chips.length > 1 && (
        <div className="flex flex-wrap gap-2" data-testid="caretype-chips">
          {chips.map((c) => (
            <button key={c} type="button" onClick={() => setChip(c)} aria-pressed={chip === c} className={`h-8 px-3 rounded-full text-[12.5px] font-semibold border transition ${chip === c ? 'bg-accent text-white border-accent' : 'bg-white text-primary/75 border-line hover:border-accent'}`}>
              {c}{c !== 'All' && <span className="ml-1 opacity-70">{appointments.filter((a) => a.status !== 'Cancelled' && matchesCareType(a, c)).length}</span>}
            </button>
          ))}
        </div>
      )}
      <Tabs testid="booking-tabs" active={tab} onChange={setTab} tabs={['Upcoming', 'Ongoing', 'Completed', 'Cancelled'].map((k) => ({ key: k, label: k, count: count(k) }))} />
      <div className="space-y-3">
        {shown.length === 0 && <Empty>No {tab.toLowerCase()} {look.bookings.toLowerCase()}{chip !== 'All' ? ` for ${chip}` : ''}.</Empty>}
        {shown.map((a) => <BookingCard key={a.id} apt={a} service={service} actions={isActive(a) ? actions : null} />)}
      </div>
      {actions.dialogs}
    </div>
  );
}

// Shifts & Attendance: today's duty, check-in / check-out and the attendance register
export function AttendanceTab({ appointments, service, onChanged }) {
  const actions = useBookingActions(onChanged);
  const today = istToday();
  const [range, setRange] = useState('30');
  const onDuty = appointments.filter((a) => a.attendance?.open);
  const dueToday = appointments.filter((a) => usesAttendance(service, a) && a.status === 'Confirmed' && !a.attendance?.open && (() => {
    const p = a.carePlan || {};
    const s = p.startDate ? new Date(p.startDate).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) : '';
    const e = p.endDate ? new Date(p.endDate).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) : s;
    return s <= today && today <= e;
  })());
  const from = new Date(Date.now() - Number(range) * 864e5).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const rows = appointments.flatMap((a) => (a.attendance?.entries || []).map((e) => ({ ...e, apt: a })))
    .filter((r) => range === 'all' || r.date >= from)
    .sort((x, y) => new Date(y.checkInAt) - new Date(x.checkInAt));
  const worked = rows.reduce((t, r) => t + (r.minutes || 0), 0);
  const extra = rows.reduce((t, r) => t + (r.extraMinutes || 0), 0);
  const extraPay = rows.reduce((t, r) => t + (r.apt.carePlan?.hourlyRate ? (r.extraMinutes / 60) * r.apt.carePlan.hourlyRate : 0), 0);

  return (
    <div className="space-y-6" data-testid="attendance-tab">
      <PageHead title="Shifts & Attendance" sub="Check in when you start a shift and check out when you finish. Your attendance, hours and handovers are saved here." />
      <Notice msg={actions.msg} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat icon={Timer} label="On duty now" value={onDuty.length ? 'Yes' : 'No'} hint={onDuty[0] ? `${onDuty[0].code} since ${timeOf(onDuty[0].attendance.open.checkInAt)}` : 'Not checked in'} tone={onDuty.length ? 'green' : 'mint'} />
        <Stat icon={CalendarDays} label="Shifts due today" value={dueToday.length + onDuty.length} />
        <Stat icon={Clock} label={`Hours worked (${range === 'all' ? 'all time' : `last ${range} days`})`} value={hm(worked)} hint={`${new Set(rows.map((r) => r.date)).size} days present`} tone="blue" />
        <Stat icon={IndianRupee} label="Additional hours" value={hm(extra)} hint={extraPay ? `${inr(extraPay)} extra (confirmed by Carevaa)` : 'Beyond the booked hours'} tone="amber" />
      </div>

      <section className="space-y-3">
        <h2 className="font-semibold text-primary">Today</h2>
        {onDuty.length + dueToday.length === 0 && <Empty>No shift is due today.</Empty>}
        {[...onDuty, ...dueToday.filter((a) => !onDuty.includes(a))].map((a) => <BookingCard key={a.id} apt={a} service={service} actions={actions} />)}
      </section>

      <section className={`${card} overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-line-soft">
          <h2 className="font-semibold text-primary">Attendance register</h2>
          <select aria-label="Attendance period" value={range} onChange={(e) => setRange(e.target.value)} className="h-9 rounded-xl border border-line bg-white px-3 text-[13px] font-semibold text-primary">
            <option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="all">All time</option>
          </select>
        </div>
        {rows.length === 0 ? <p className="p-5 text-sm text-primary/60">No attendance yet. Check in from a confirmed booking to start.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px] min-w-[720px]" data-testid="attendance-table">
              <thead className="bg-tint/60 text-primary/60 text-left"><tr><th className="px-4 py-2.5 font-semibold">Date</th><th className="px-4 py-2.5 font-semibold">Booking</th><th className="px-4 py-2.5 font-semibold">In</th><th className="px-4 py-2.5 font-semibold">Out</th><th className="px-4 py-2.5 font-semibold">Hours</th><th className="px-4 py-2.5 font-semibold">Extra</th><th className="px-4 py-2.5 font-semibold">Handover</th></tr></thead>
              <tbody className="divide-y divide-line-soft">
                {rows.map((r) => (
                  <tr key={r.id} className="align-top">
                    <td className="px-4 py-3 whitespace-nowrap">{dayOf(r.checkInAt)}</td>
                    <td className="px-4 py-3"><span className="font-semibold text-primary">{r.apt.code}</span><span className="block text-primary/55">{r.apt.patient}</span></td>
                    <td className="px-4 py-3 whitespace-nowrap">{timeOf(r.checkInAt)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{r.checkOutAt ? timeOf(r.checkOutAt) : <Badge tone="Ongoing">On duty</Badge>}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{hm(r.minutes)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{r.extraMinutes ? <span className="text-amber-700 font-semibold">{hm(r.extraMinutes)}</span> : '-'}</td>
                    <td className="px-4 py-3 text-primary/70 max-w-[280px]">{r.handover || r.note || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {actions.dialogs}
    </div>
  );
}
