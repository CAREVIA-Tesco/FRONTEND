import React, { useState } from 'react';
import { CalendarDays, CalendarClock, Activity, CheckCircle2, XCircle, Wallet, Landmark, Hourglass, Star, Inbox, ArrowRight, Layers, Users } from 'lucide-react';
import api from '../../services/api';
import { card, Stat, Empty, Notice, inr, timeOf } from './ui';
import { BookingCard, useBookingActions, isActive, bucketOf } from './Bookings';
import { lookOf } from '../../data/partnerServices';

// Online / Offline switch (header + dashboard)
export function AvailabilityToggle({ value, onChange, disabled, compact }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const flip = async () => {
    setBusy(true); setErr('');
    try { const r = await api.setAvailability(!value); onChange?.(r.availability?.online); } catch (e) { setErr(e.message); setTimeout(() => setErr(''), 5000); } finally { setBusy(false); }
  };
  return (
    <span className="relative inline-flex">
      <button type="button" role="switch" aria-checked={!!value} aria-label={value ? 'You are online. Go offline' : 'You are offline. Go online'} disabled={busy || disabled} onClick={flip} data-testid="availability-toggle"
        className={`inline-flex items-center gap-2 h-9 ${compact ? 'px-2.5' : 'px-3'} rounded-full border text-[12.5px] font-semibold transition disabled:opacity-60 ${value ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-white border-line text-primary/60'}`}>
        <span className={`relative w-8 h-[18px] rounded-full transition ${value ? 'bg-emerald-500' : 'bg-gray-300'}`}><span className={`absolute top-[2px] w-[14px] h-[14px] rounded-full bg-white shadow transition-all ${value ? 'left-[16px]' : 'left-[2px]'}`} /></span>
        <span className={compact ? 'hidden sm:inline' : ''}>{value ? 'Online' : 'Offline'}</span>
      </button>
      {err && <span role="alert" className="absolute right-0 top-11 z-50 w-64 text-[12px] rounded-xl bg-red-50 text-red-700 border border-red-100 px-3 py-2 shadow-lg">{err}</span>}
    </span>
  );
}

// "Nurse Care | Baby Care" switcher for professionals registered for more than one service
export function ServiceSwitcher({ services = [], active, onChange, className = '' }) {
  if (services.length < 2) return null;
  return (
    <div className={`inline-flex max-w-full overflow-x-auto [scrollbar-width:none] p-1 rounded-2xl bg-white ring-1 ring-line-soft ${className}`} role="tablist" aria-label="Your services" data-testid="service-switcher">
      {services.map((s) => {
        const Icon = lookOf(s.key).icon;
        return (
          <button key={s.key} type="button" role="tab" aria-selected={active === s.key} onClick={() => onChange(s.key)}
            className={`h-9 px-3 rounded-xl inline-flex items-center gap-1.5 text-[13px] font-semibold whitespace-nowrap transition ${active === s.key ? 'bg-primary text-white' : 'text-primary/70 hover:bg-tint'}`}>
            <Icon className="w-4 h-4" /> {s.label}
          </button>
        );
      })}
    </div>
  );
}

// Dashboard overview for care services (nurse, caretaker, baby care, physio, lab)
export function PartnerOverview({ overview, appointments, service, profile, onOpen, onChanged, onAvailability }) {
  const actions = useBookingActions(onChanged);
  const look = lookOf(service?.key);
  const s = overview?.stats || {};
  const e = overview?.earnings || {};
  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Good Morning' : now.getHours() < 17 ? 'Good Afternoon' : 'Good Evening';
  const first = (profile?.name || '').split(' ')[0] || 'there';
  const focus = [
    ...appointments.filter((a) => a.attendance?.open),
    ...appointments.filter((a) => a.ongoing && !a.attendance?.open),
    ...appointments.filter((a) => isActive(a) && !a.ongoing).sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt)),
  ].slice(0, 4);
  const careTypes = service?.careTypes || [];
  const counts = overview?.careTypeCounts || {};

  return (
    <div className="space-y-6" data-testid="partner-overview">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-primary mb-1">{greeting}, {first}</h1>
          <p className="text-primary/60 font-medium">{look.tagline}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!overview?.availability?.online && overview?.profileStatus === 'ACTIVE' && <span className="text-[12px] text-primary/55">You are offline – switch on <b>Online</b> at the top when you can take bookings</span>}
          <span className={`text-[12px] font-semibold rounded-full px-3 py-1.5 ${overview?.profileStatus === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{overview?.profileStatus === 'ACTIVE' ? 'Verified professional' : 'Verification pending'}</span>
        </div>
      </div>

      <Notice msg={actions.msg} />
      {s.waiting > 0 && (
        <button type="button" onClick={() => onOpen('Bookings')} className="w-full flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-left text-amber-800 hover:bg-amber-100 transition">
          <Inbox className="w-5 h-5 shrink-0" /><span className="flex-1 font-semibold">{s.waiting} new {s.waiting === 1 ? 'booking needs' : 'bookings need'} your answer</span><span className="text-sm font-bold">View →</span>
        </button>
      )}
      {overview?.checkedIn && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-emerald-800 flex flex-wrap items-center gap-3" data-testid="on-duty-banner">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="flex-1 font-semibold">On duty for {overview.checkedIn.patient} ({overview.checkedIn.code}) since {timeOf(overview.checkedIn.since)}</span>
          <button type="button" onClick={() => onOpen(service?.attendance ? 'Shifts & Attendance' : 'Bookings')} className="text-sm font-bold">Check out →</button>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3" data-testid="booking-stats">
        <Stat icon={Layers} label={`Total ${look.bookings.toLowerCase()}`} value={s.total ?? '-'} hint={`${s.patients || 0} ${look.people.toLowerCase()}`} onClick={() => onOpen('Bookings')} />
        <Stat icon={CalendarDays} label="Upcoming" value={s.upcoming ?? '-'} hint={`${s.today || 0} today`} tone="blue" onClick={() => onOpen('Bookings')} />
        <Stat icon={Activity} label="Ongoing" value={s.ongoing ?? '-'} hint="On duty or running now" tone="green" onClick={() => onOpen('Bookings')} />
        <Stat icon={CheckCircle2} label="Completed" value={s.completed ?? '-'} tone="mint" onClick={() => onOpen('Bookings')} />
        <Stat icon={XCircle} label="Cancelled" value={s.cancelled ?? '-'} tone="red" onClick={() => onOpen('Bookings')} />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3" data-testid="earning-stats">
        <Stat icon={Wallet} label="Total earnings" value={inr(e.total)} hint={`${service?.label}: ${inr(e.service?.net)}`} tone="pink" onClick={() => onOpen('Earnings & Payouts')} />
        <Stat icon={Landmark} label="Available payout balance" value={inr(e.available)} hint="Ready to withdraw" tone="green" onClick={() => onOpen('Earnings & Payouts')} />
        <Stat icon={Hourglass} label="Pending payout" value={inr(e.pendingPayout)} hint="Requested, being transferred" tone="amber" onClick={() => onOpen('Earnings & Payouts')} />
        <Stat icon={Star} label="Rating" value={overview?.rating?.average || 'New'} hint={`${overview?.rating?.count || 0} reviews`} tone="pink" onClick={() => onOpen('Reviews')} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <section className="xl:col-span-2 space-y-3">
          <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-primary">{appointments.some((a) => a.attendance?.open || a.ongoing) ? 'On duty & next' : `Next ${look.bookings.toLowerCase()}`}</h2><button type="button" onClick={() => onOpen('Bookings')} className="text-sm font-bold text-secondary hover:underline inline-flex items-center gap-1">View all <ArrowRight className="w-4 h-4" /></button></div>
          {focus.length === 0 && <Empty>No upcoming {look.bookings.toLowerCase()}. New bookings from the Carevaa care team will appear here{overview?.availability?.online ? '' : ' – go online so the team knows you are available'}.</Empty>}
          {focus.map((a) => <BookingCard key={a.id} apt={a} service={service} actions={actions} compact />)}
        </section>
        <div className="space-y-4">
          {careTypes.length > 0 && (
            <div className={`${card} p-5`} data-testid="care-type-summary">
              <h3 className="font-semibold text-primary mb-3">{service?.label} services</h3>
              <ul className="space-y-2">
                {careTypes.map((t) => (
                  <li key={t} className="flex items-center justify-between gap-3 text-[13.5px]"><span className="text-primary/75">{t}</span><span className="min-w-[28px] text-center rounded-lg bg-tint px-2 py-0.5 font-semibold text-primary">{counts[t] || 0}</span></li>
                ))}
              </ul>
            </div>
          )}
          <div className={`${card} p-5`}>
            <h3 className="font-semibold text-primary mb-3">Quick links</h3>
            <div className="grid grid-cols-2 gap-2 text-[13px]">
              {service?.attendance && <button type="button" onClick={() => onOpen('Shifts & Attendance')} className="rounded-xl bg-tint hover:bg-mint px-3 py-2.5 font-semibold text-primary text-left inline-flex items-center gap-2"><CalendarClock className="w-4 h-4" /> Attendance</button>}
              <button type="button" onClick={() => onOpen('Customers')} className="rounded-xl bg-tint hover:bg-mint px-3 py-2.5 font-semibold text-primary text-left inline-flex items-center gap-2"><Users className="w-4 h-4" /> {look.people}</button>
              <button type="button" onClick={() => onOpen('Earnings & Payouts')} className="rounded-xl bg-tint hover:bg-mint px-3 py-2.5 font-semibold text-primary text-left inline-flex items-center gap-2"><Wallet className="w-4 h-4" /> Payouts</button>
              <button type="button" onClick={() => onOpen('Documents')} className="rounded-xl bg-tint hover:bg-mint px-3 py-2.5 font-semibold text-primary text-left inline-flex items-center gap-2"><CheckCircle2 className="w-4 h-4" /> Documents</button>
              <button type="button" onClick={() => onOpen('Help & Support')} className="rounded-xl bg-tint hover:bg-mint px-3 py-2.5 font-semibold text-primary text-left inline-flex items-center gap-2"><Inbox className="w-4 h-4" /> Support</button>
            </div>
          </div>
          <div className={`${card} p-5 text-[13px] text-primary/70`}>
            <h3 className="font-semibold text-primary mb-2">Recently completed</h3>
            {appointments.filter((a) => bucketOf(a) === 'Completed').slice(0, 3).map((a) => (
              <p key={a.id} className="flex justify-between gap-2 py-1.5 border-b last:border-0 border-line-soft"><span className="truncate">{a.patient}</span><span className="text-primary/50 whitespace-nowrap">{a.date}</span></p>
            ))}
            {!appointments.some((a) => a.status === 'Completed') && <p>Nothing yet.</p>}
          </div>
        </div>
      </div>
      {actions.dialogs}
    </div>
  );
}
