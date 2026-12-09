import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FileCheck2, Upload, Eye, Trash2, ShieldCheck, AlertTriangle } from 'lucide-react';
import api from '../../services/api';
import { card, field, btnPrimary, btnLine, PageHead, Badge, Notice } from './ui';

const toDataUrl = (file) => new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(file); });

// Document verification: what the Carevaa team has verified, and uploads for the rest
export default function DocumentsTab({ onNavigateProfile }) {
  const [data, setData] = useState(null);
  const [msg, setMsg] = useState(null);
  const [kind, setKind] = useState('');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const input = useRef(null);
  const load = useCallback(() => api.partnerDocuments().then((d) => { setData(d); setKind((k) => k || d.verification?.items?.find((i) => !i.fromProfile && i.status === 'Missing')?.kind || d.kinds?.[0] || ''); }).catch((e) => setMsg({ ok: false, text: e.message })), []);
  useEffect(() => { load(); }, [load]);

  const upload = async (e) => {
    e.preventDefault(); setMsg(null);
    if (!file) { setMsg({ ok: false, text: 'Choose a file to upload' }); return; }
    if (file.size > 2 * 1024 * 1024) { setMsg({ ok: false, text: 'The file is too large – please upload a file under 2 MB' }); return; }
    if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(file.type)) { setMsg({ ok: false, text: 'Please upload a JPG, PNG, WebP or PDF file' }); return; }
    setBusy(true);
    try { const r = await api.uploadDocument({ kind, fileName: file.name, file: await toDataUrl(file) }); setMsg({ ok: true, text: r.message }); setFile(null); if (input.current) input.current.value = ''; setKind(''); load(); } catch (er) { setMsg({ ok: false, text: er.message }); } finally { setBusy(false); }
  };
  const view = async (d) => {
    try {
      const r = await api.documentFile(d.id);
      const w = window.open('', '_blank');
      if (w) w.document.write(r.mime === 'application/pdf' ? `<iframe src="${r.file}" style="border:0;width:100%;height:100vh"></iframe>` : `<img src="${r.file}" style="max-width:100%">`);
    } catch (e) { setMsg({ ok: false, text: e.message }); }
  };
  const remove = async (d) => {
    if (window.confirm?.(`Remove ${d.kind}?`) === false) return;
    try { await api.deleteDocument(d.id); load(); } catch (e) { setMsg({ ok: false, text: e.message }); }
  };
  const v = data?.verification;

  return (
    <div className="space-y-6" data-testid="documents-tab">
      <PageHead title="Document Verification" sub="Upload your certificates. The Carevaa team checks them before you receive bookings." />
      <Notice msg={msg} />
      {v && (
        <div className={`rounded-2xl px-5 py-4 flex items-start gap-3 ${v.complete ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-amber-50 text-amber-900 border border-amber-200'}`}>
          {v.complete ? <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" /> : <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />}
          <p className="text-[14px]"><b>{v.complete ? 'All required documents are submitted.' : 'Some required documents are missing.'}</b> {v.profileStatus === 'ACTIVE' ? 'Your profile is verified and live.' : 'Your profile is waiting for verification.'}</p>
        </div>
      )}
      <div className="grid lg:grid-cols-2 gap-4 items-start">
        <div className={`${card} p-5 sm:p-6`}>
          <h2 className="font-semibold text-primary flex items-center gap-2 mb-3"><FileCheck2 className="w-5 h-5 text-accent" /> Verification checklist</h2>
          <ul className="divide-y divide-line-soft" data-testid="verification-list">
            {(v?.items || []).map((i) => (
              <li key={i.kind} className="py-2.5 flex items-start justify-between gap-3 text-[13.5px]">
                <span className="min-w-0"><span className="font-medium text-primary">{i.kind}</span>{!i.required && <span className="text-primary/45"> (optional)</span>}
                  {i.detail && <span className="block text-[12px] text-primary/55">{i.detail}</span>}
                  {i.note && <span className="block text-[12px] text-red-600">Not accepted: {i.note}</span>}
                  {i.fromProfile && i.status === 'Missing' && <button type="button" onClick={onNavigateProfile} className="block text-[12px] font-semibold text-secondary">Add in your profile →</button>}
                </span>
                <Badge tone={i.status}>{i.status}</Badge>
              </li>
            ))}
          </ul>
        </div>
        <form onSubmit={upload} className={`${card} p-5 sm:p-6 space-y-3`} data-testid="upload-form">
          <h2 className="font-semibold text-primary flex items-center gap-2"><Upload className="w-5 h-5 text-accent" /> Upload a document</h2>
          <label className="block"><span className="block text-[13px] font-semibold text-primary mb-1.5">Document type</span>
            <select className={field} value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Document type">{(data?.kinds || []).map((k) => <option key={k}>{k}</option>)}</select></label>
          <label className="block"><span className="block text-[13px] font-semibold text-primary mb-1.5">File (JPG, PNG, WebP or PDF, up to 2 MB)</span>
            <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} className="block w-full text-[13px] text-primary file:mr-3 file:h-10 file:px-4 file:rounded-xl file:border-0 file:bg-tint file:font-semibold file:text-primary" data-testid="doc-file" /></label>
          <button disabled={busy} className={btnPrimary} data-testid="upload-doc">{busy ? 'Uploading…' : 'Upload'}</button>
        </form>
      </div>
      <div className={`${card} overflow-hidden`}>
        <h2 className="font-semibold text-primary px-5 py-4 border-b border-line-soft">Uploaded documents</h2>
        {(data?.documents || []).length === 0 ? <p className="p-5 text-sm text-primary/60">Nothing uploaded yet.</p> : (
          <ul className="divide-y divide-line-soft" data-testid="doc-list">
            {data.documents.slice().reverse().map((d) => (
              <li key={d.id} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center gap-2 text-[13.5px]">
                <span className="flex-1 min-w-0"><span className="font-medium text-primary">{d.kind}</span><span className="block text-[12px] text-primary/55 truncate">{d.fileName} · uploaded {new Date(d.uploadedAt).toLocaleDateString('en-IN')}</span>{d.status === 'Rejected' && d.note && <span className="block text-[12px] text-red-600">Reason: {d.note}</span>}</span>
                <Badge tone={d.status === 'Pending' ? 'Submitted' : d.status}>{d.status === 'Pending' ? 'Under review' : d.status}</Badge>
                <span className="flex gap-2"><button type="button" onClick={() => view(d)} className={btnLine}><Eye className="w-4 h-4" /> View</button>{d.status !== 'Verified' && <button type="button" onClick={() => remove(d)} className={btnLine} aria-label={`Remove ${d.kind}`}><Trash2 className="w-4 h-4" /></button>}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
