import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Smartphone, UploadCloud, Send, Trash2, Download, CheckCircle2 } from 'lucide-react';
import api, { toastError } from '../../lib/api';
import useFetch from '../../lib/useFetch';
import { Badge, Button, Card, Empty, Field, PageHeader, Spinner } from '../../components/ui';
import { useConfirm } from '../../components/Confirm';
import { fmtDate } from '../../lib/format';

const mb = (b) => (b ? `${(b / 1024 / 1024).toFixed(1)} MB` : '—');

export default function StaffApp() {
  const { data: releases, loading, reload } = useFetch('/app-releases', { initial: [] });
  const ask = useConfirm();
  const fileRef = useRef(null);
  const [form, setForm] = useState({ name: 'Solucio Check-in', version: '', notes: '' });
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [publishing, setPublishing] = useState('');

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const upload = async (e) => {
    e.preventDefault();
    if (!file) { toast.error('Choose an .apk file first'); return; }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('apk', file);
      fd.append('name', form.name);
      fd.append('version', form.version);
      fd.append('notes', form.notes);
      await api.post('/app-releases', fd);
      toast.success('App uploaded. Publish it to notify staff.');
      setForm({ name: 'Solucio Check-in', version: '', notes: '' });
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      reload();
    } catch (err) { toastError(err); } finally { setBusy(false); }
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

      <Card title="Upload a new version" className="mb-5">
        <form onSubmit={upload} className="grid gap-4 sm:grid-cols-2">
          <Field label="App name"><input className="input" value={form.name} onChange={set('name')} /></Field>
          <Field label="Version" hint="e.g. 1.0.0"><input className="input" value={form.version} onChange={set('version')} placeholder="1.0.0" /></Field>
          <Field label="Release notes (optional)" className="sm:col-span-2"><input className="input" value={form.notes} onChange={set('notes')} placeholder="What's new in this version" /></Field>
          <Field label="APK file" className="sm:col-span-2" hint="Android .apk, up to 200MB">
            <input ref={fileRef} type="file" accept=".apk,application/vnd.android.package-archive" className="input" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            {file ? <p className="mt-1 text-xs text-slate-500">{file.name} · {mb(file.size)}</p> : null}
          </Field>
          <div className="sm:col-span-2">
            <Button loading={busy} disabled={!file}><UploadCloud className="h-4 w-4" /> Upload</Button>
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
                  </div>
                  <p className="text-xs text-slate-500">
                    {mb(r.size)} · uploaded {fmtDate(r.createdAt)}{r.uploadedBy ? ` by ${r.uploadedBy.firstName} ${r.uploadedBy.lastName}` : ''}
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
