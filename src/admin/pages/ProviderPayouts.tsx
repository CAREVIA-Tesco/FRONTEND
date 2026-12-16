import { Button } from "../components/ui/Button"
import { Badge } from "../components/ui/Badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/Table"
import { Search, HandCoins, CheckCircle2, Users, CalendarCheck } from "lucide-react"
import { useState } from "react"
import { Modal } from "../components/ui/Modal"
import api from "../../services/api"
import { useApi, inr } from "../lib/useApi"

export function ProviderPayouts() {
  const { data, error: loadError, reload } = useApi(() => api.getPayouts())
  const [search, setSearch] = useState("")
  const [statusSel, setStatusSel] = useState("")
  const [notice, setNotice] = useState("")
  const [actionError, setActionError] = useState("")
  const error = loadError || actionError
  const summary = (data as any)?.summary || {}
  const payouts = ((data as any)?.payouts || []).filter((p: any) => !statusSel || p.status === statusSel).filter((p: any) => !search || (p.provider || "").toLowerCase().includes(search.toLowerCase()))
  const nextPayout = (() => {
    const d = new Date()
    d.setDate(d.getDate() + ((7 - d.getDay()) % 7 || 7)) // next Sunday
    return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
  })()
  // pay = transfer to the professional; commission = they paid Carevaa its share of cash visits
  const [dialog, setDialog] = useState<{ kind: "pay" | "commission"; p: any } | null>(null)
  const [reference, setReference] = useState("")
  const [amount, setAmount] = useState("")
  const [busy, setBusy] = useState(false)
  const [dialogError, setDialogError] = useState("")
  const open = (kind: "pay" | "commission", p: any) => { setDialog({ kind, p }); setReference(""); setAmount(kind === "commission" ? String(p.commissionDue) : ""); setDialogError(""); setNotice(""); setActionError("") }
  const submit = async () => {
    if (!dialog) return
    setBusy(true); setDialogError("")
    try {
      if (dialog.kind === "pay") {
        await api.processPayout(dialog.p.providerId, reference.trim())
        setNotice(`Payout of ${inr(dialog.p.pending)} recorded for ${dialog.p.provider} (ref ${reference.trim()}).`)
      } else {
        await api.recordCommission(dialog.p.providerId, { amount: Number(amount), reference: reference.trim() })
        setNotice(`Commission of ${inr(Number(amount))} received from ${dialog.p.provider}.`)
      }
      setDialog(null)
      reload()
    } catch (err: any) {
      setDialogError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-charcoal">Provider Payouts</h1>
        <p className="text-muted mt-1">Manage and process provider earnings and commission payouts.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: "Pending Payouts", value: inr(summary.pending), icon: HandCoins, color: "text-warning", bg: "bg-amber-50" },
          { label: "Processed This Month", value: inr(summary.processedThisMonth), icon: CheckCircle2, color: "text-success", bg: "bg-green-50" },
          { label: "Commission Due (cash visits)", value: inr(summary.commissionDue), icon: Users, color: "text-brand-600", bg: "bg-brand-50" },
          { label: "Next Payout", value: nextPayout, icon: CalendarCheck, color: "text-info", bg: "bg-blue-50" }
        ].map(stat => (
          <div key={stat.label} className="bg-surface border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted">{stat.label}</p>
              <p className="text-2xl font-bold text-charcoal mt-1">{stat.value}</p>
            </div>
            <div className={`h-12 w-12 rounded-full ${stat.bg} flex items-center justify-center ${stat.color}`}>
              <stat.icon className="h-6 w-6" />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-surface p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)} 
            type="text" 
            placeholder="Search provider..." 
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <select aria-label="Status filter" value={statusSel} onChange={(e) => setStatusSel(e.target.value)} className="h-10 w-full sm:w-auto rounded-lg border border-slate-200 bg-surface px-3 text-sm">
            <option value="">All providers</option>
            <option value="Pending">Payout pending</option>
            <option value="Due">Commission due</option>
            <option value="Paid">Paid up</option>
          </select>
        </div>
      </div>

      {error && <p className="text-sm font-medium text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-3">{error}</p>}
      {notice && <p className="text-sm font-medium text-green-700 bg-green-50 border border-green-100 rounded-lg px-4 py-3">{notice}</p>}
      <p className="text-xs text-muted">Cash collected at the visit stays with the professional, so only fees paid to Carevaa are paid out. The 10% commission on cash visits is deducted from payouts, or shown as due when there is nothing to pay out.</p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Provider</TableHead>
            <TableHead>Completed Appointments</TableHead>
            <TableHead>Gross Earnings</TableHead>
            <TableHead>Cash Collected</TableHead>
            <TableHead>Commission</TableHead>
            <TableHead>Refunds</TableHead>
            <TableHead>To Pay</TableHead>
            <TableHead>Commission Due</TableHead>
            <TableHead>Payout Date</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {payouts.length === 0 && (
            <TableRow><TableCell colSpan={11} className="text-center text-muted py-8">No provider earnings yet.</TableCell></TableRow>
          )}
          {payouts.map((p: any) => (
          <TableRow key={p.providerId}>
            <TableCell className="font-medium">{p.provider}{p.requested > 0 && <span className="block text-xs font-semibold text-amber-700">Payout requested: {inr(p.requested)}</span>}<span className={`block text-xs ${p.bank ? "text-muted" : "text-red-600 font-semibold"}`}>{p.bank || "No bank account added"}</span></TableCell>
            <TableCell>{p.appointments}</TableCell>
            <TableCell>{inr(p.gross)}</TableCell>
            <TableCell>{inr(p.cashCollected)}</TableCell>
            <TableCell className="text-error">-{inr(p.commission)}</TableCell>
            <TableCell className="text-error">{inr(p.refunds)}</TableCell>
            <TableCell className="font-bold text-charcoal">{inr(p.pending)}</TableCell>
            <TableCell className={p.commissionDue > 0 ? "font-bold text-amber-700" : ""}>{inr(p.commissionDue)}</TableCell>
            <TableCell>{p.payoutDate}</TableCell>
            <TableCell>{p.status === "Pending" ? <Badge variant="warning">Payout pending</Badge> : p.status === "Due" ? <Badge variant="warning">Commission due</Badge> : <Badge variant="success">Paid</Badge>}</TableCell>
            <TableCell className="text-right whitespace-nowrap">
              {p.commissionDue > 0
                ? <Button variant="ghost" size="sm" className="h-8 text-brand-600" onClick={() => open("commission", p)}>Record Commission</Button>
                : <Button variant="ghost" size="sm" className="h-8 text-brand-600" disabled={p.pending <= 0 || !p.bank} title={!p.bank ? "The professional has not added a bank account" : undefined} onClick={() => open("pay", p)}>Process Payout</Button>}
            </TableCell>
          </TableRow>
          ))}
        </TableBody>
      </Table>

      <Modal isOpen={!!dialog} onClose={() => setDialog(null)} title={dialog?.kind === "pay" ? `Pay ${dialog?.p.provider}` : `Commission from ${dialog?.p.provider}`}>
        {dialog && (
          <div className="space-y-3 text-sm">
            {dialog.kind === "pay" ? (
              <p className="text-slate-600">Transfer <b>{inr(dialog.p.pending)}</b> to <b>{dialog.p.bank}</b> from the bank, then enter the UTR / transaction number of that transfer here.</p>
            ) : (
              <>
                <p className="text-slate-600">{dialog.p.provider} owes <b>{inr(dialog.p.commissionDue)}</b> commission on visits paid in cash. Record the amount you received.</p>
                <label className="block font-medium text-charcoal" htmlFor="cm-amount">Amount received (₹)</label>
                <input id="cm-amount" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} className="w-full h-10 rounded-lg border border-slate-200 px-3" />
              </>
            )}
            <label className="block font-medium text-charcoal" htmlFor="po-ref">{dialog.kind === "pay" ? "Bank UTR / transaction number" : "UPI / bank reference"}</label>
            <input id="po-ref" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="e.g. 412345678901" className="w-full h-10 rounded-lg border border-slate-200 px-3" />
            {dialogError && <p className="text-sm font-medium text-red-600">{dialogError}</p>}
            <div className="flex gap-2 pt-1">
              <Button disabled={busy || reference.trim().length < 4} onClick={submit}>{busy ? "Saving…" : dialog.kind === "pay" ? "Mark as paid" : "Record payment"}</Button>
              <Button variant="ghost" onClick={() => setDialog(null)}>Cancel</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
