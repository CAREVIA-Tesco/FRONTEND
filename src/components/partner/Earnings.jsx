import React, { useCallback, useEffect, useState } from 'react';
import { Wallet, Landmark, Hourglass, TrendingUp, Percent, Banknote, Pencil } from 'lucide-react';
import api from '../../services/api';
import { card, field, btnPrimary, btnLine, PageHead, Stat, Badge, Notice, Tabs, inr } from './ui';

// Earnings, payout balance, payout requests and bank account
export default function EarningsTab({ onChanged }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState(null);
  const [tab, setTab] = useState('Earnings');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState('');
  const [editBank, setEditBank] = useState(false);
  const [bank, setBank] = useState({ holderName: '', bankName: '', accountNumber: '', confirmAccountNumber: '', ifsc: '' });

  const load = useCallback(() => api.partnerEarnings().then((d) => { setData(d); setErr(''); }).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const s = data?.summary || {};
  const payout = async (e) => {
    e.preventDefault(); setBusy('payout'); setMsg(null);
    try { const r = await api.requestPayout(amount ? Number(amount) : undefined); setMsg({ ok: true, text: r.message }); setAmount(''); load(); onChanged?.(); } catch (er) { setMsg({ ok: false, text: er.message }); } finally { setBusy(''); }
  };
  const saveBank = async (e) => {
    e.preventDefault(); setBusy('bank'); setMsg(null);
    try { const r = await api.updateBank(bank); setMsg({ ok: true, text: r.message }); setEditBank(false); setBank({ holderName: '', bankName: '', accountNumber: '', confirmAccountNumber: '', ifsc: '' }); load(); } catch (er) { setMsg({ ok: false, text: er.message }); } finally { setBusy(''); }
  };
  const startEdit = () => { setBank({ holderName: data?.bank?.holderName || '', bankName: data?.bank?.bankName || '', accountNumber: '', confirmAccountNumber: '', ifsc: data?.bank?.ifsc || '' }); setEditBank(true); };

  return (
    <div className="space-y-6" data-testid="earnings-tab">
      <PageHead title="Earnings & Payouts" sub={`Your earnings after the ${s.commissionRate ?? 10}% Carevaa platform fee, payouts to your bank and your bank account.`} />
      {err && <Notice msg={{ ok: false, text: err }} />}
      <Notice msg={msg} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat icon={Wallet} label="Total earnings" value={inr(s.net)} hint={`${inr(s.gross)} collected · ${inr(s.commission)} platform fee`} tone="pink" />
        <Stat icon={TrendingUp} label="This month" value={inr(s.thisMonth)} hint="After platform fee" tone="blue" />
        <Stat icon={Landmark} label="Available payout balance" value={inr(s.available)} hint={`${inr(s.paidOut)} already paid to you`} tone="green" testid="available-balance" />
        <Stat icon={Hourglass} label="Pending payout" value={inr(s.pendingPayout)} hint={s.pendingPayout ? 'Requested – being transferred' : 'No request in progress'} tone="amber" testid="pending-payout" />
      </div>
      {(s.cashCollected > 0 || s.commissionDue > 0) && (
        <div className={`${card} p-4 sm:p-5 text-[13.5px] text-primary/75`} data-testid="cash-settlement">
          <p><b className="text-primary">{inr(s.cashCollected)}</b> was paid to you in cash at visits – that money is already with you, so it is not paid out again. The Carevaa platform fee on it is settled against your payouts.</p>
          {s.commissionDue > 0 && <p className="mt-2 font-semibold text-amber-700">Platform fee due to Carevaa: {inr(s.commissionDue)}. Please pay it to the Carevaa team (UPI / bank transfer) – it is also deducted from your next online-payment payout.</p>}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-4 items-start">
        <form onSubmit={payout} className={`${card} p-5 sm:p-6 space-y-3`} data-testid="payout-form">
          <h2 className="font-semibold text-primary flex items-center gap-2"><Banknote className="w-5 h-5 text-accent" /> Request a payout</h2>
          <p className="text-[13px] text-primary/65">The Carevaa team transfers it to your bank account{data?.bank?.accountLast4 ? ` ending ${data.bank.accountLast4}` : ''}, usually within 2 working days.</p>
          <label className="block"><span className="block text-[13px] font-semibold text-primary mb-1.5">Amount (leave empty for the full {inr(s.available)})</span>
            <input type="number" min="1" max={s.available || undefined} inputMode="numeric" className={field} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={String(s.available || 0)} /></label>
          {s.unpaidBookings > 0 && <p className="text-[12.5px] text-primary/55">{inr(s.unpaidBookings)} from bookings still to be paid at the visit is added once collected.</p>}
          <button disabled={busy === 'payout' || !s.available || s.pendingPayout > 0} className={btnPrimary} data-testid="request-payout">{busy === 'payout' ? 'Sending…' : s.pendingPayout > 0 ? 'Payout already requested' : 'Request payout'}</button>
        </form>

        <div className={`${card} p-5 sm:p-6`} data-testid="bank-card">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="font-semibold text-primary flex items-center gap-2"><Landmark className="w-5 h-5 text-accent" /> Bank account</h2>
            {!editBank && <button type="button" onClick={startEdit} className={btnLine} data-testid="edit-bank"><Pencil className="w-4 h-4" /> {data?.bank?.accountLast4 ? 'Change' : 'Add'}</button>}
          </div>
          {!editBank ? (
            data?.bank?.accountLast4 ? (
              <dl className="grid grid-cols-2 gap-y-2 text-[13.5px]">
                <dt className="text-primary/55">Account holder</dt><dd className="font-semibold text-primary text-right">{data.bank.holderName || '-'}</dd>
                <dt className="text-primary/55">Bank</dt><dd className="font-semibold text-primary text-right">{data.bank.bankName || '-'}</dd>
                <dt className="text-primary/55">Account no.</dt><dd className="font-semibold text-primary text-right">••••••{data.bank.accountLast4}</dd>
                <dt className="text-primary/55">IFSC</dt><dd className="font-semibold text-primary text-right uppercase">{data.bank.ifsc || '-'}</dd>
              </dl>
            ) : <p className="text-[13px] text-primary/60">Add your bank account to receive payouts.</p>
          ) : (
            <form onSubmit={saveBank} className="space-y-3">
              <input className={field} aria-label="Account holder name" placeholder="Account holder name" value={bank.holderName} onChange={(e) => setBank({ ...bank, holderName: e.target.value })} />
              <input className={field} aria-label="Bank name" placeholder="Bank name" value={bank.bankName} onChange={(e) => setBank({ ...bank, bankName: e.target.value })} />
              <input className={field} aria-label="Account number" inputMode="numeric" autoComplete="off" placeholder={data?.bank?.accountLast4 ? `Account number (leave empty to keep ••••${data.bank.accountLast4})` : 'Account number'} value={bank.accountNumber} onChange={(e) => setBank({ ...bank, accountNumber: e.target.value.replace(/\D/g, '') })} />
              {bank.accountNumber && <input className={field} aria-label="Confirm account number" inputMode="numeric" autoComplete="off" placeholder="Re-enter account number" value={bank.confirmAccountNumber} onChange={(e) => setBank({ ...bank, confirmAccountNumber: e.target.value.replace(/\D/g, '') })} />}
              <input className={`${field} uppercase`} aria-label="IFSC code" placeholder="IFSC code (e.g. SBIN0001234)" value={bank.ifsc} onChange={(e) => setBank({ ...bank, ifsc: e.target.value.toUpperCase() })} />
              <div className="flex gap-2"><button disabled={busy === 'bank'} className={btnPrimary} data-testid="save-bank">{busy === 'bank' ? 'Saving…' : 'Save bank account'}</button><button type="button" onClick={() => setEditBank(false)} className={btnLine}>Cancel</button></div>
            </form>
          )}
        </div>
      </div>

      <Tabs active={tab} onChange={setTab} tabs={[{ key: 'Earnings', label: 'Earnings', count: data?.ledger?.length }, { key: 'Payouts', label: 'Payout history', count: data?.payouts?.length }]} />
      <div className={`${card} overflow-hidden`}>
        <div className="overflow-x-auto">
          {tab === 'Earnings' ? (
            <table className="w-full text-[13px] min-w-[640px]" data-testid="ledger-table">
              <thead className="bg-tint/60 text-primary/60 text-left"><tr><th className="px-4 py-2.5 font-semibold">Date</th><th className="px-4 py-2.5 font-semibold">Booking</th><th className="px-4 py-2.5 font-semibold">Service</th><th className="px-4 py-2.5 font-semibold text-right">Amount</th><th className="px-4 py-2.5 font-semibold text-right">You earn</th><th className="px-4 py-2.5 font-semibold">Status</th></tr></thead>
              <tbody className="divide-y divide-line-soft">
                {(data?.ledger || []).length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-primary/60">No earnings yet.</td></tr>}
                {(data?.ledger || []).map((l) => (
                  <tr key={l.id}><td className="px-4 py-3 whitespace-nowrap">{l.date}</td><td className="px-4 py-3"><span className="font-semibold text-primary">{l.code || '-'}</span><span className="block text-primary/55">{l.patient}</span></td><td className="px-4 py-3">{l.service}{l.careType ? <span className="block text-primary/55">{l.careType}</span> : null}</td><td className="px-4 py-3 text-right whitespace-nowrap">{l.type === 'Refund' ? '−' : ''}{inr(l.amount)}</td><td className="px-4 py-3 text-right font-semibold text-primary whitespace-nowrap">{l.net ? inr(l.net) : '-'}</td><td className="px-4 py-3"><Badge tone={l.status}>{l.type === 'Refund' ? 'Refund' : l.type === 'Commission' ? 'Fee paid' : l.status === 'Pending' ? 'Due at visit' : l.collectedBy === 'you' ? 'Cash – with you' : l.status}</Badge></td></tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-[13px] min-w-[520px]" data-testid="payout-table">
              <thead className="bg-tint/60 text-primary/60 text-left"><tr><th className="px-4 py-2.5 font-semibold">Date</th><th className="px-4 py-2.5 font-semibold">Reference</th><th className="px-4 py-2.5 font-semibold text-right">Amount</th><th className="px-4 py-2.5 font-semibold">Status</th><th className="px-4 py-2.5 font-semibold">Details</th></tr></thead>
              <tbody className="divide-y divide-line-soft">
                {(data?.payouts || []).length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-primary/60">No payouts yet.</td></tr>}
                {(data?.payouts || []).map((p) => (
                  <tr key={p.id}><td className="px-4 py-3 whitespace-nowrap">{p.date}</td><td className="px-4 py-3 font-mono text-[12px]">{p.txnId}</td><td className="px-4 py-3 text-right font-semibold whitespace-nowrap">{inr(p.amount)}</td><td className="px-4 py-3"><Badge tone={p.status}>{p.status}</Badge></td><td className="px-4 py-3 text-primary/65">{p.note}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      <p className="text-[12px] text-primary/50 flex items-center gap-1.5"><Percent className="w-3.5 h-3.5" /> Earnings are counted when a payment is received (online, or collected at the visit when you complete it).</p>
    </div>
  );
}
