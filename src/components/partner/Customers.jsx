import React, { useEffect, useMemo, useState } from 'react';
import { Search, Phone, MapPin, ChevronDown, MessageCircle } from 'lucide-react';
import api from '../../services/api';
import { card, field, PageHead, Badge, Empty, Notice, inr, waLink } from './ui';
import { lookOf } from '../../data/partnerServices';

// Patient / customer history for one service, built from the professional's own bookings
export default function CustomersTab({ service }) {
  const look = lookOf(service?.key);
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  useEffect(() => { setList(null); api.partnerCustomers(service?.key).then((d) => setList(d.customers || [])).catch((e) => setErr(e.message)); }, [service?.key]);
  const shown = useMemo(() => (list || []).filter((c) => !q || [c.name, c.phone, c.location].join(' ').toLowerCase().includes(q.toLowerCase())), [list, q]);
  const isDoc = service?.key === 'doctor';

  return (
    <div className="space-y-5" data-testid="customers-tab">
      <PageHead title={look.history} sub={`Everyone you have cared for in ${service?.label || 'this service'}: visits, notes and what is coming up.`} />
      {err && <Notice msg={{ ok: false, text: err }} />}
      <div className="relative max-w-md"><Search className="w-4 h-4 absolute left-3.5 top-3.5 text-primary/40" /><input aria-label={`Search ${look.people.toLowerCase()}`} className={`${field} pl-10`} placeholder={`Search ${look.people.toLowerCase()} by name or phone`} value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {list === null && !err && <p className="text-sm text-primary/60">Loading…</p>}
      {list && shown.length === 0 && <Empty>No {look.people.toLowerCase()} yet.</Empty>}
      <div className="space-y-3">
        {shown.map((c) => (
          <div key={c.id} className={`${card} overflow-hidden`} data-testid="customer-row">
            <button type="button" onClick={() => setOpen(open === c.id ? null : c.id)} aria-expanded={open === c.id} className="w-full p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3 text-left">
              <span className="w-11 h-11 rounded-full bg-mint text-accent font-semibold flex items-center justify-center shrink-0">{(c.name || '?').charAt(0)}</span>
              <span className="flex-1 min-w-0">
                <span className="block font-semibold text-primary truncate">{c.name}</span>
                <span className="block text-[12.5px] text-primary/60">{c.visits} booking{c.visits === 1 ? '' : 's'} · {c.completed} completed{c.upcoming ? ` · ${c.upcoming} upcoming` : ''}{c.cancelled ? ` · ${c.cancelled} cancelled` : ''}</span>
              </span>
              <span className="grid grid-cols-3 gap-4 text-[12px] text-primary/60 sm:text-right">
                <span><span className="block font-semibold text-primary text-[13px]">{c.lastVisitLabel}</span>Last visit</span>
                <span><span className="block font-semibold text-primary text-[13px]">{c.nextVisitLabel}</span>Next</span>
                <span><span className="block font-semibold text-primary text-[13px]">{inr(c.spent)}</span>Paid</span>
              </span>
              <ChevronDown className={`hidden sm:block w-5 h-5 text-primary/40 transition ${open === c.id ? 'rotate-180' : ''}`} />
            </button>
            {open === c.id && (
              <div className="border-t border-line-soft bg-tint/40 p-4 sm:p-5 space-y-3 text-[13px]">
                <div className="flex flex-wrap gap-x-6 gap-y-1 text-primary/70">
                  <span className="inline-flex items-center gap-1.5"><Phone className="w-4 h-4" /> {c.phone ? <><a className="font-semibold text-primary" href={`tel:${c.phone}`}>{c.phone}</a> <a className="text-emerald-700 font-semibold inline-flex items-center gap-1" href={waLink(c.phone)} target="_blank" rel="noreferrer"><MessageCircle className="w-3.5 h-3.5" />WhatsApp</a></> : 'Shown after you accept a booking'}</span>
                  {c.location && <span className="inline-flex items-start gap-1.5"><MapPin className="w-4 h-4 mt-0.5" /> {c.location}</span>}
                </div>
                <ul className="divide-y divide-line-soft rounded-xl bg-white ring-1 ring-line-soft">
                  {c.bookings.map((b) => (
                    <li key={b.id} className="p-3 flex flex-col sm:flex-row sm:items-start gap-2">
                      <span className="sm:w-40 shrink-0"><span className="font-semibold text-primary">{b.code}</span><span className="block text-primary/55">{b.date} · {b.time}</span></span>
                      <span className="flex-1 text-primary/70">{b.careType || (b.type === 'home' ? 'Home visit' : b.type === 'clinic' ? 'Clinic visit' : 'Online consultation')} · {inr(b.fee)}
                        {b.notes?.symptoms && <span className="block mt-1 text-primary/80"><b>{isDoc ? 'Notes' : 'Summary'}:</b> {b.notes.symptoms}</span>}
                        {b.notes?.prescription && <span className="block text-primary/80"><b>Prescription:</b> {b.notes.prescription}</span>}
                        {(b.notes?.bloodPressure || b.notes?.weight) && <span className="block text-primary/60">{b.notes.bloodPressure ? `BP ${b.notes.bloodPressure}` : ''}{b.notes.weight ? ` · ${b.notes.weight} kg` : ''}</span>}
                      </span>
                      <Badge tone={b.status}>{b.status}</Badge>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
