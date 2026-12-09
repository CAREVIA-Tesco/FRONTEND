import React, { useEffect } from 'react';
import { X } from 'lucide-react';

// Small building blocks shared by the partner dashboard sections (same look as the doctor tabs)
export const card = 'bg-white rounded-3xl ring-1 ring-line-soft shadow-[0_24px_60px_-34px_color-mix(in_srgb,var(--color-primary)_35%,transparent)]';
export const field = 'w-full h-11 px-4 rounded-xl border border-line bg-white text-[14px] text-primary placeholder:text-placeholder focus:border-secondary focus:ring-4 focus:ring-secondary/15 outline-none transition';
export const area = 'w-full px-4 py-3 rounded-xl border border-line bg-white text-[14px] text-primary placeholder:text-placeholder focus:border-secondary focus:ring-4 focus:ring-secondary/15 outline-none transition';
export const btnPrimary = 'h-10 px-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-secondary text-white text-[13px] font-semibold hover:brightness-95 disabled:opacity-60 transition';
export const btnDark = 'h-10 px-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary text-white text-[13px] font-semibold hover:opacity-90 disabled:opacity-60 transition';
export const btnLine = 'h-10 px-4 inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-white text-primary text-[13px] font-semibold hover:bg-tint disabled:opacity-60 transition';

export const inr = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;
export const hm = (min) => {
  if (min == null) return '-';
  const h = Math.floor(min / 60); const m = min % 60;
  return h ? `${h}h${m ? ` ${m}m` : ''}` : `${m}m`;
};
export const timeOf = (d) => (d ? new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '-');
export const dayOf = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '-');
export const istToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
export const waLink = (phone) => `https://wa.me/91${String(phone || '').replace(/\D/g, '').slice(-10)}`;

export function PageHead({ title, sub, action }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-serif text-[26px] sm:text-[28px] font-semibold text-primary leading-tight">{title}</h1>
        {sub && <p className="text-sm text-primary/60 mt-1">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Stat({ icon: Icon, label, value, hint, tone = 'mint', onClick, testid }) {
  const tones = { mint: 'bg-mint text-accent', green: 'bg-emerald-50 text-emerald-600', amber: 'bg-amber-50 text-amber-600', blue: 'bg-blue-50 text-blue-600', red: 'bg-red-50 text-red-500', pink: 'bg-pink-50 text-secondary' };
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} onClick={onClick} data-testid={testid} className={`${card} p-4 sm:p-5 text-left w-full ${onClick ? 'hover:ring-secondary/40 transition' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12.5px] font-medium text-primary/60 leading-snug">{label}</p>
        {Icon && <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${tones[tone] || tones.mint}`}><Icon className="w-[18px] h-[18px]" /></span>}
      </div>
      <p className="text-[22px] sm:text-[26px] font-semibold text-primary leading-none mt-2 break-words">{value}</p>
      {hint && <p className="text-[11.5px] text-primary/50 mt-2">{hint}</p>}
    </Tag>
  );
}

const BADGE = {
  Waiting: 'bg-amber-100 text-amber-800', Confirmed: 'bg-blue-100 text-blue-700', Completed: 'bg-emerald-100 text-emerald-700', Cancelled: 'bg-gray-200 text-gray-700',
  Ongoing: 'bg-violet-100 text-violet-700', Verified: 'bg-emerald-100 text-emerald-700', Submitted: 'bg-blue-100 text-blue-700', Missing: 'bg-red-50 text-red-600', Rejected: 'bg-red-100 text-red-700',
  Paid: 'bg-emerald-100 text-emerald-700', Requested: 'bg-amber-100 text-amber-800', New: 'bg-amber-100 text-amber-800', Contacted: 'bg-blue-100 text-blue-700', Closed: 'bg-gray-200 text-gray-700', Scheduled: 'bg-blue-100 text-blue-700', Converted: 'bg-emerald-100 text-emerald-700', Success: 'bg-emerald-100 text-emerald-700', Pending: 'bg-amber-100 text-amber-800', Refunded: 'bg-gray-200 text-gray-700', Failed: 'bg-red-100 text-red-700',
};
export function Badge({ children, tone }) {
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-bold uppercase tracking-wider whitespace-nowrap ${BADGE[tone || children] || 'bg-tint text-primary/70'}`}>{children}</span>;
}

export function Notice({ msg }) {
  if (!msg?.text) return null;
  return <p role="status" className={`text-[13px] rounded-xl px-3 py-2 ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>;
}

export function Empty({ children }) {
  return <p className={`${card} p-6 text-sm text-primary/60`}>{children}</p>;
}

export function Modal({ open, title, onClose, children, wide }) {
  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-deep/50 p-0 sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className={`bg-white w-full ${wide ? 'sm:max-w-2xl' : 'sm:max-w-md'} rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto shadow-2xl`}>
        <div className="sticky top-0 bg-white flex items-center justify-between gap-3 px-5 py-4 border-b border-line-soft">
          <h2 className="font-semibold text-primary text-[16px]">{title}</h2>
          <button type="button" onClick={onClose} className="p-2 -mr-2 rounded-lg text-primary/60 hover:bg-tint" aria-label="Close"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

// Segmented tabs that scroll sideways on small phones
export function Tabs({ tabs, active, onChange, testid }) {
  return (
    <div className="-mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto [scrollbar-width:none]" data-testid={testid}>
      <div className="inline-flex gap-1 p-1 rounded-2xl bg-white ring-1 ring-line-soft">
        {tabs.map((t) => (
          <button key={t.key} type="button" onClick={() => onChange(t.key)} aria-pressed={active === t.key}
            className={`h-9 px-3.5 rounded-xl text-[13px] font-semibold whitespace-nowrap transition ${active === t.key ? 'bg-primary text-white' : 'text-primary/70 hover:bg-tint'}`}>
            {t.label}{t.count != null && <span className={`ml-1.5 text-[11px] ${active === t.key ? 'text-white/80' : 'text-primary/45'}`}>{t.count}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
