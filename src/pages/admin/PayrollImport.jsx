import { useEffect, useRef, useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { Badge, Button, Field, Modal, Spinner } from '../../components/ui';
import MoneyInput from '../../components/MoneyInput';
import { fmtPay, fullName } from '../../lib/format';

// A blank box is "not given", never zero.
const amount = (v) => (v === '' || v == null ? null : Number(v));
const message = (e, fallback) => e?.response?.data?.message || e?.message || fallback;

// What Net Pay would be if the row added up. Only shown as a hint: the sheet's Net Pay is what gets saved.
const expected = (r) => Math.round(((r.basic || 0) + r.allowances.reduce((t, a) => t + (a.amount || 0), 0) - (r.loan || 0) - (r.paye || 0)) * 100) / 100;

const editable = (r) => ({ rowNo: r.rowNo, name: r.name, email: r.email, userId: r.userId, basic: r.basic, allowances: r.allowances, loan: r.loan, paye: r.paye, net: r.net, account: r.account });

function Money({ label, value, onChange }) {
  return <Field label={label}><MoneyInput className="input" value={value ?? ''} onChange={(e) => onChange(amount(e.target.value))} /></Field>;
}

function Row({ row, result, staff, onChange }) {
  const set = (patch) => onChange({ ...row, ...patch });
  const state = !result ? null : result.skipped ? <Badge color="slate">Skipped: {result.skipped.toLowerCase()}</Badge>
    : result.matched ? <Badge color="green">Will save to {result.matched.name}</Badge> : <Badge color="amber">No matching staff: choose one</Badge>;
  return (
    <li className={`rounded-2xl border p-3 ${result && !result.skipped && !result.matched ? 'border-amber-300 bg-amber-50/50' : 'border-slate-200'}`}>
      <div className="mb-2 flex flex-wrap items-center gap-2"><span className="text-sm font-semibold">Row {row.rowNo}</span>{state}</div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Field label="Name"><input className="input" value={row.name} onChange={(e) => set({ name: e.target.value })} /></Field>
        <Field label="Email"><input className="input" type="email" value={row.email} onChange={(e) => set({ email: e.target.value })} /></Field>
        <Field label="Staff member" className="col-span-2">
          <select className="input" value={row.userId} onChange={(e) => set({ userId: e.target.value })}>
            <option value="">Match by email or name</option>
            {staff.map((u) => <option key={u._id} value={u._id}>{fullName(u)}</option>)}
          </select>
        </Field>
        <Money label="Basic salary" value={row.basic} onChange={(basic) => set({ basic })} />
        {row.allowances.map((a, i) => <Money key={i} label={a.name || 'Allowance'} value={a.amount} onChange={(v) => set({ allowances: row.allowances.map((x, j) => (j === i ? { ...x, amount: v } : x)) })} />)}
        <Money label="Loan deduction" value={row.loan} onChange={(loan) => set({ loan })} />
        <Money label="PAYE tax" value={row.paye} onChange={(paye) => set({ paye })} />
        <Money label="Net pay" value={row.net} onChange={(net) => set({ net })} />
        <Field label="Account number"><input className="input font-mono" inputMode="numeric" value={row.account} onChange={(e) => set({ account: e.target.value })} /></Field>
      </div>
      {result?.differs && <p className="mt-2 text-sm text-amber-700">Doesn’t add up: income less PAYE and loan is {fmtPay(expected(row))}. Net pay is saved as written.</p>}
    </li>
  );
}

// Import pay packages from a payroll schedule (.xlsx): read it, correct anything, then save.
export default function PayrollImport({ staff, onClose, onApplied }) {
  const [file, setFile] = useState(null);
  const [rows, setRows] = useState(null);
  const [check, setCheck] = useState(null); // the server's verdict on the rows as they stand
  const [edited, setEdited] = useState(0);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const latest = useRef(0);

  const choose = async (f) => {
    setError(''); setRows(null); setCheck(null); setEdited(0); setFile(f);
    if (!f) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', f);
      const { data } = await api.post('/payroll/import-compensation', fd);
      setRows(data.results.map(editable)); setCheck(data);
    } catch (e) { setError(message(e, 'Could not read that file')); }
    finally { setBusy(false); }
  };

  // Re-check a moment after the last change, ignoring answers that arrive after a newer edit.
  useEffect(() => {
    if (!edited) return undefined;
    const mine = ++latest.current;
    setChecking(true);
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.post('/payroll/import-compensation/rows', { rows });
        if (mine === latest.current) { setCheck(data); setError(''); }
      } catch (e) { if (mine === latest.current) { setCheck(null); setError(message(e, 'Could not check the rows')); } }
      finally { if (mine === latest.current) setChecking(false); }
    }, 500);
    return () => clearTimeout(timer);
  }, [edited]); // eslint-disable-line react-hooks/exhaustive-deps

  const change = (next) => { setRows(next); setEdited((n) => n + 1); };
  const rename = (i, name) => change(rows.map((r) => ({ ...r, allowances: r.allowances.map((a, j) => (j === i ? { ...a, name } : a)) })));

  const save = async () => {
    setBusy(true); setError('');
    try {
      const { data } = await api.post('/payroll/import-compensation/rows', { rows, apply: true });
      toast.success(`Pay saved for ${data.applied} staff`);
      onApplied();
    } catch (e) { setError(message(e, 'Could not save')); }
    finally { setBusy(false); }
  };

  return (
    <Modal open onClose={onClose} title="Import pay from a schedule" size="xl"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button loading={busy} disabled={checking || !check?.matched} onClick={save}>{checking ? 'Checking…' : `Save pay for ${check?.matched || 0} staff`}</Button></>}>
      <div className="space-y-4">
        <p className="text-sm text-slate-600">Upload the payroll schedule (.xlsx), check every row, correct anything that’s wrong, then save. Staff see these figures exactly: no pension, NHF or PAYE is calculated on top.</p>
        <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-slate-300 p-4 hover:border-brand-500 hover:bg-brand-50/40">
          <FileSpreadsheet className="h-6 w-6 text-brand-700" />
          <span className="text-sm font-medium">{file ? file.name : 'Choose the payroll schedule (.xlsx)'}</span>
          <input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="sr-only" onChange={(e) => { choose(e.target.files?.[0] || null); e.target.value = ''; }} />
        </label>
        {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        {busy && !rows && <Spinner />}
        {rows && (
          <>
            {check && (
              <div className="flex flex-wrap gap-2 text-sm">
                <Badge color="green">{check.matched} ready to save</Badge>
                {check.unmatched > 0 && <Badge color="amber">{check.unmatched} unmatched</Badge>}
                {check.skipped > 0 && <Badge color="slate">{check.skipped} skipped</Badge>}
                <span className="text-slate-500">of {check.total} rows</span>
              </div>
            )}
            {check && check.matched === 0 && <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Nothing can be saved yet. A row needs a basic salary, Net Pay and a matching staff member. Type the missing figures below, or fill them in the spreadsheet, save it and upload it again.</p>}
            <p className="text-xs text-slate-500">Changes here affect what is saved, not the spreadsheet. Editing a name or email changes which staff member the row goes to; it doesn’t rename their HR record.</p>
            {rows[0].allowances.length > 0 && (
              <fieldset className="rounded-2xl bg-slate-50 p-3">
                <legend className="sr-only">Allowance names</legend>
                <p className="label">Allowance names, as staff will see them</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {rows[0].allowances.map((a, i) => <input key={i} className="input" aria-label={`Allowance ${i + 1} name`} value={a.name} onChange={(e) => rename(i, e.target.value)} />)}
                </div>
              </fieldset>
            )}
            <ul className="space-y-3">
              {rows.map((r, i) => <Row key={i} row={r} result={check?.results[i]} staff={staff} onChange={(next) => change(rows.map((x, j) => (j === i ? next : x)))} />)}
            </ul>
          </>
        )}
      </div>
    </Modal>
  );
}
