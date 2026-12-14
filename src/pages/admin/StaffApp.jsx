import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Smartphone, UploadCloud, Send, Trash2, Download, CheckCircle2, AlertTriangle, X } from 'lucide-react';
import api, { toastError } from '../../lib/api';
import useFetch from '../../lib/useFetch';
import { Badge, Button, Card, Empty, Field, PageHeader, Spinner } from '../../components/ui';
import { useConfirm } from '../../components/Confirm';
import { fmtDate } from '../../lib/format';

const mb = (b) => (b ? `${(b / 1024 / 1024).toFixed(1)} MB` : '—');
const ERR_KEY = 'staffApp.lastUploadError'; // persisted so the error is still here if you navigate away

export default function StaffApp() {
  const { data: releases, loading, reload } = useFetch('/app-releases', { initial: [] });
  const ask = useConfirm();
  const fileRef = useRef(null);
  const [form, setForm] = useState({ name: 'Solucio Check-in', version: '', notes: '' });
  const [mode, setMode] = useState('file'); // 'file' | 'link'
  const [file, setFile] = useState(null);
  const [linkUrl, setLinkUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null); // 0–100 while uploading
  const [uploadError, setUploadError] = useState(null); // { message, at }
  const [publishing, setPublishing] = useState('');

  // Show the last upload error on return, even if the page was left during the upload.
  useEffect(() => {
    try { const saved = localStorage.getItem(ERR_KEY); if (saved) setUploadError(JSON.parse(saved)); } catch { /* ignore */ }
  }, []);

  const clearError = () => { setUploadError(null); try { localStorage.removeItem(ERR_KEY); } catch { /* ignore */ } };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const upload = async (e) => {
    e.preventDefault();
    if (mode === 'file' && !file) { toast.error('Choose an .apk file first'); return; }
    if (mode === 'link' && !/^https?:\/\/.+/i.test(linkUrl.trim())) { toast.error('Paste a valid download link'); return; }
    clearError();
    setBusy(true);
    setProgress(mode === 'file' ? 0 : null);
    try {
      const fd = new FormData();
      if (mode === 'file') fd.append('apk', file);
      else fd.append('externalUrl', linkUrl.trim());
      fd.append('name', form.name);
      fd.append('version', form.version);
      fd.append('notes', form.notes);
      await api.post('/app-releases', fd, {
        onUploadProgress: (ev) => { if (mode === 'file' && ev.total) setProgress(Math.round((ev.loaded * 100) / ev.total)); },
      });
      toast.success(mode === 'file' ? 'App uploaded. Publish it to notify staff.' : 'Link saved. Publish it to notify staff.');
      setForm({ name: 'Solucio Check-in', version: '', notes: '' });
      setFile(null);
      setLinkUrl('');
      if (fileRef.current) fileRef.current.value = '';
      reload();
    } catch (err) {
      // Keep the error on screen (and in storage) so it survives leaving the page.
      const message = err?.response?.data?.message || err?.message || 'Upload failed. Please try again.';
      const rec = { message, at: Date.now() };
      setUploadError(rec);
      try { localStorage.setItem(ERR_KEY, JSON.stringify(rec)); } catch { /* ignore */ }
      toastError(err);
    } finally { setBusy(false); setProgress(null); }
  };

  const publish = async (r) => {
    if (!(await ask({
      title: `Publish ${r.name}${r.version ? ` v${r.version}` : ''}?`,
      message: 'Every active staff member will get a notification (and an email) with the download link.',
      confirmLabel: 'Publish & notify',
    }))) return;
    setPublishing(r._id);
    try {
      const { data } = await api.post(`/app-releases/${r._id}/publish`);
      toast.success(`Published. ${data.notified} staff notified.`);
      reload();
    } catch (err) { toastError(err); } finally { setPublishing(''); }
  };

  const remove = async (r) => {
    if (!(await ask({ title: 'Delete this app version?', message: 'The APK file and its record are removed. The download link stops working.', confirmLabel: 'Delete', tone: 'danger' }))) return;
    try { await api.delete(`/app-releases/${r._id}`); toast.success('Deleted'); reload(); }
    catch (err) { toastError(err); }
  };

  const copyLink = async (r) => {
    try { await navigator.clipboard.writeText(r.downloadUrl); toast.success('Download link copied'); }
    catch { toast(r.downloadUrl); }
  };

  return (
    <div>
      <PageHeader title={<span className="flex items-center gap-3"><Smartphone className="h-6 w-6 text-brand-700" /> Staff app</span>}
        subtitle="Upload the staff mobile app (.apk), publish it, and every staff member gets a notification with the download link." />

      {uploadError && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Last upload failed</p>
            <p className="mt-0.5 break-words">{uploadError.message}</p>
            {uploadError.at ? <p className="mt-1 text-xs text-rose-500">{new Date(uploadError.at).toLocaleString()}</p> : null}
          </div>
          <button type="button" onClick={clearError} aria-label="Dismiss" className="rounded-full p-1 text-rose-500 hover:bg-rose-100"><X className="h-4 w-4" /></button>
        </div>
      )}

      <Card title="Upload a new version" className="mb-5">
        <form onSubmit={upload} className="grid gap-4 sm:grid-cols-2">
          <Field label="App name"><input className="input" value={form.name} onChange={set('name')} /></Field>
          <Field label="Version" hint="e.g. 1.0.0"><input className="input" value={form.version} onChange={set('version')} placeholder="1.0.0" /></Field>
          <Field label="Release notes (optional)" className="sm:col-span-2"><input className="input" value={form.notes} onChange={set('notes')} placeholder="What's new in this version" /></Field>
          <div className="sm:col-span-2">
            <div className="mb-2 inline-flex rounded-xl border border-slate-200 p-1 text-sm">
              <button type="button" onClick={() => setMode('file')} className={`rounded-lg px-3 py-1.5 ${mode === 'file' ? 'bg-brand-600 text-white' : 'text-slate-600'}`}>Upload file</button>
              <button type="button" onClick={() => setMode('link')} className={`rounded-lg px-3 py-1.5 ${mode === 'link' ? 'bg-brand-600 text-white' : 'text-slate-600'}`}>Paste a link</button>
            </div>
            {mode === 'file' ? (
              <Field label="APK file" hint="Android .apk, up to 200MB">
                <input ref={fileRef} type="file" accept=".apk,application/vnd.android.package-archive" className="input" onChange={(e) => setFile(e.target.files?.[0] || null)} />
                {file ? <p className="mt-1 text-xs text-slate-500">{file.name} · {mb(file.size)}</p> : null}
              </Field>
            ) : (
              <Field label="Download link" hint="Paste a Google Drive (or other) link to the .apk. Make sure the link is set so anyone with it can download.">
                <input className="input" type="url" inputMode="url" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://drive.google.com/file/d/…/view?usp=sharing" />
              </Field>
            )}
          </div>
          {busy && progress != null ? (
            <div className="sm:col-span-2">
              <div className="mb-1 flex justify-between text-xs text-slate-500">
                <span>{progress < 100 ? 'Uploading… keep this page open' : 'Finishing up…'}</span>
                <span className="tabular-nums font-medium text-slate-700">{progress}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-brand-600 transition-[width] duration-200" style={{ width: `${progress}%` }} />
              </div>
            </div>
          ) : null}
          <div className="sm:col-span-2">
            <Button loading={busy} disabled={mode === 'file' ? !file : !linkUrl.trim()}><UploadCloud className="h-4 w-4" /> {busy ? 'Saving…' : mode === 'file' ? 'Upload' : 'Save link'}</Button>
          </div>
        </form>
      </Card>

      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Versions</h2>
      {loading && !releases.length ? <Spinner /> : !releases.length ? (
        <Empty title="No app uploaded yet" icon={Smartphone}>Upload an .apk above, then publish it to notify staff.</Empty>
      ) : (
        <div className="space-y-3">
          {releases.map((r) => (
            <Card key={r._id} bodyClass="p-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Smartphone className="h-5 w-5" /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-slate-800">{r.name}{r.version ? ` · v${r.version}` : ''}</p>
                    {r.published ? <Badge color="green">Published</Badge> : <Badge color="amber">Draft</Badge>}
                    {r.externalUrl ? <Badge color="blue">Link</Badge> : null}
                  </div>
                  <p className="text-xs text-slate-500">
                    {r.externalUrl ? 'External link' : mb(r.size)} · added {fmtDate(r.createdAt)}{r.uploadedBy ? ` by ${r.uploadedBy.firstName} ${r.uploadedBy.lastName}` : ''}
                    {r.published ? ` · ${r.downloads || 0} download${r.downloads === 1 ? '' : 's'}` : ''}
                  </p>
                  {r.notes ? <p className="mt-1 text-sm text-slate-600">{r.notes}</p> : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="secondary" onClick={() => copyLink(r)}><Download className="h-4 w-4" /> Copy link</Button>
                  <Button loading={publishing === r._id} onClick={() => publish(r)}>
                    {r.published ? <><Send className="h-4 w-4" /> Notify again</> : <><CheckCircle2 className="h-4 w-4" /> Publish & notify</>}
                  </Button>
                  <Button variant="secondary" onClick={() => remove(r)}><Trash2 className="h-4 w-4 text-rose-600" /></Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
