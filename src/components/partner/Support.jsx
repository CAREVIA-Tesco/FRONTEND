import React, { useCallback, useEffect, useState } from 'react';
import { LifeBuoy, Phone, Mail, MessageCircle, ChevronDown, Ticket, Bell, CheckCheck, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useContact } from '../../services/useSiteContent';
import { useNotifications } from '../../services/useNotifications';
import { useNavigate } from 'react-router-dom';
import { card, field, area, btnPrimary, btnLine, PageHead, Badge, Notice, Empty } from './ui';
import { lookOf } from '../../data/partnerServices';

const FAQ = (look) => [
  ['How do I receive bookings?', `The Carevaa care team assigns ${look.bookings.toLowerCase()} to you, and open requests appear in Care Requests. Keep yourself Online so the team knows you are available.`],
  ['When can I see the phone number?', 'The contact number is shown as soon as you accept a booking.'],
  ['How do check-in and check-out work?', 'Tap Check in when you reach and start the shift, and Check out when you finish. Add a short handover so the next shift and the family know what was done.'],
  ['When are payouts made?', 'Your balance (after the 10% platform fee) can be requested any time from Earnings & Payouts. The team transfers it to your bank, usually within 2 working days.'],
  ['How do I update documents or bank details?', 'Upload certificates in Documents and change your bank account in Earnings & Payouts. Profile details are edited from My Profile.'],
];

// Help & Support: contact details, FAQs and support tickets
export default function SupportTab({ service, appointments = [] }) {
  const look = lookOf(service?.key);
  const contact = useContact() || {};
  const [data, setData] = useState({ tickets: [], categories: [] });
  const [form, setForm] = useState({ subject: '', category: '', booking: '', message: '' });
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(null);
  const load = useCallback(() => api.partnerTickets().then((d) => setData(d)).catch((e) => setMsg({ ok: false, text: e.message })), []);
  useEffect(() => { load(); }, [load]);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    try { const r = await api.createTicket(form); setMsg({ ok: true, text: r.message }); setForm({ subject: '', category: '', booking: '', message: '' }); load(); } catch (er) { setMsg({ ok: false, text: er.message }); } finally { setBusy(false); }
  };
  const phone = contact.phone || '';
  const email = contact.email || '';

  return (
    <div className="space-y-6" data-testid="support-tab">
      <PageHead title="Help & Support" sub="Talk to the Carevaa partner team, or raise a ticket and track the reply here." />
      <div className="grid sm:grid-cols-3 gap-3">
        {phone && <a href={contact.phoneHref || `tel:${phone}`} className={`${card} p-4 flex items-center gap-3 hover:ring-secondary/40`}><Phone className="w-5 h-5 text-accent" /><span><span className="block text-[12px] text-primary/55">Call us</span><span className="font-semibold text-primary">{phone}</span></span></a>}
        {(contact.whatsappHref || phone) && <a href={contact.whatsappHref || `https://wa.me/91${phone.replace(/\D/g, '').slice(-10)}`} target="_blank" rel="noreferrer" className={`${card} p-4 flex items-center gap-3 hover:ring-secondary/40`}><MessageCircle className="w-5 h-5 text-emerald-600" /><span><span className="block text-[12px] text-primary/55">WhatsApp</span><span className="font-semibold text-primary">Chat with us</span></span></a>}
        {email && <a href={`mailto:${email}`} className={`${card} p-4 flex items-center gap-3 hover:ring-secondary/40`}><Mail className="w-5 h-5 text-accent" /><span className="min-w-0"><span className="block text-[12px] text-primary/55">Email</span><span className="font-semibold text-primary truncate block">{email}</span></span></a>}
      </div>

      <div className="grid lg:grid-cols-2 gap-4 items-start">
        <form onSubmit={submit} className={`${card} p-5 sm:p-6 space-y-3`} data-testid="ticket-form">
          <h2 className="font-semibold text-primary flex items-center gap-2"><Ticket className="w-5 h-5 text-accent" /> Raise a ticket</h2>
          <Notice msg={msg} />
          <input className={field} aria-label="Subject" placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} maxLength={120} />
          <div className="grid sm:grid-cols-2 gap-3">
            <select className={field} aria-label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option value="">Category</option>{data.categories.map((c) => <option key={c}>{c}</option>)}</select>
            <select className={field} aria-label="Related booking" value={form.booking} onChange={(e) => setForm({ ...form, booking: e.target.value })}><option value="">Related booking (optional)</option>{appointments.slice(0, 50).map((a) => <option key={a.id} value={a.code}>{a.code} – {a.patient}</option>)}</select>
          </div>
          <textarea className={area} rows={4} aria-label="Describe the problem" placeholder="Describe the problem" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} maxLength={2000} />
          <button disabled={busy} className={btnPrimary} data-testid="submit-ticket">{busy ? 'Sending…' : 'Submit ticket'}</button>
        </form>

        <div className={`${card} p-5 sm:p-6`}>
          <h2 className="font-semibold text-primary flex items-center gap-2 mb-2"><LifeBuoy className="w-5 h-5 text-accent" /> Common questions</h2>
          {FAQ(look).map(([qq, a], i) => (
            <details key={qq} className="border-b last:border-0 border-line-soft py-2.5 group" open={i === 0}>
              <summary className="cursor-pointer list-none flex items-center justify-between gap-3 font-medium text-primary text-[14px]">{qq}<ChevronDown className="w-4 h-4 text-primary/40 group-open:rotate-180 transition" /></summary>
              <p className="text-[13px] text-primary/65 mt-1.5">{a}</p>
            </details>
          ))}
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="font-semibold text-primary">My tickets</h2>
        {data.tickets.length === 0 && <Empty>No tickets yet.</Empty>}
        {data.tickets.map((t) => (
          <div key={t.id} className={`${card} overflow-hidden`} data-testid="ticket-row">
            <button type="button" onClick={() => setOpen(open === t.id ? null : t.id)} className="w-full p-4 flex flex-wrap items-center gap-3 text-left" aria-expanded={open === t.id}>
              <span className="text-[12px] font-semibold text-secondary">{t.code}</span>
              <span className="flex-1 min-w-[160px] font-semibold text-primary">{t.subject}</span>
              <span className="text-[12px] text-primary/55">{t.category}{t.booking ? ` · ${t.booking}` : ''} · {t.created}</span>
              <Badge tone={t.status}>{t.status === 'New' ? 'Open' : t.status === 'Contacted' ? 'Replied' : t.status}</Badge>
            </button>
            {open === t.id && (
              <div className="border-t border-line-soft bg-tint/40 p-4 text-[13px] space-y-2">
                <p className="text-primary/75 whitespace-pre-line">{t.message}</p>
                {t.replies.length === 0 ? <p className="text-primary/55">No reply yet – the team usually replies within a working day.</p> : t.replies.map((r, i) => (
                  <p key={i} className="rounded-xl bg-white ring-1 ring-line-soft px-3 py-2"><b className="text-primary">Carevaa team</b> <span className="text-primary/45">· {new Date(r.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span><br />{r.note}</p>
                ))}
              </div>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}

// Full notification list (the bell shows the latest few)
export function NotificationsTab() {
  const { items, unread, loading, markRead, markAllRead, clearAll } = useNotifications();
  const navigate = useNavigate();
  return (
    <div className="space-y-5" data-testid="notifications-tab">
      <PageHead title="Notifications" sub={`${unread} unread`} action={<span className="flex gap-2"><button type="button" onClick={markAllRead} className={btnLine}><CheckCheck className="w-4 h-4" /> Mark all read</button><button type="button" onClick={clearAll} className={btnLine}><Trash2 className="w-4 h-4" /> Clear</button></span>} />
      {loading && <p className="text-sm text-primary/60">Loading…</p>}
      {!loading && items.length === 0 && <Empty>You are all caught up.</Empty>}
      <ul className={`${card} divide-y divide-line-soft overflow-hidden`}>
        {items.map((n) => (
          <li key={n.id}>
            <button type="button" onClick={() => { markRead(n.id); if (n.link) navigate(n.link); }} className={`w-full text-left px-5 py-3.5 flex gap-3 hover:bg-tint/50 ${n.read ? '' : 'bg-mint/40'}`}>
              <Bell className={`w-4 h-4 mt-1 shrink-0 ${n.read ? 'text-primary/35' : 'text-secondary'}`} />
              <span className="flex-1 min-w-0"><span className="block font-semibold text-primary text-[14px]">{n.title}</span>{n.body && <span className="block text-[13px] text-primary/65">{n.body}</span>}<span className="block text-[11.5px] text-primary/45 mt-0.5">{n.timeAgo || (n.createdAt ? new Date(n.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '')}</span></span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
