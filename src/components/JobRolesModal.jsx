import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { toastError } from '../lib/api';
import useFetch from '../lib/useFetch';
import { Button, Field, Modal, TagInput } from './ui';
import { fullName } from '../lib/format';

// Give one person several job roles. Pass `userId` to skip choosing the person.
export default function JobRolesModal({ open, onClose, userId, onSaved }) {
  const { data: people } = useFetch('/users/directory', { initial: [] });
  const { data: meta } = useFetch('/users/meta', { initial: { jobTitles: [] } });
  const [picked, setPicked] = useState('');
  const [person, setPerson] = useState(null);
  const [roles, setRoles] = useState([]);
  const [busy, setBusy] = useState(false);
  const id = userId || picked;

  useEffect(() => {
    setPerson(null);
    setRoles([]);
    if (!open || !id) return undefined;
    let ignore = false;
    api.get(`/users/${id}`).then((r) => { if (!ignore) { setPerson(r.data); setRoles(r.data.jobRoles || []); } }).catch(toastError);
    return () => { ignore = true; };
  }, [open, id]);

  const close = () => { setPicked(''); onClose(); };
  const save = async () => {
    setBusy(true);
    try {
      await api.put(`/users/${id}`, { jobRoles: roles });
      toast.success(`Roles saved for ${person.firstName}`);
      onSaved?.();
      close();
    } catch (err) { toastError(err); } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={close} title={userId && person ? `Job roles · ${fullName(person)}` : 'Job roles'}
      footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button onClick={save} loading={busy} disabled={!person}>Save roles</Button></>}>
      <div className="space-y-4">
        {!userId && (
          <Field label="Staff member">
            <select className="input" value={picked} onChange={(e) => setPicked(e.target.value)}>
              <option value="">Choose a staff member</option>
              {people.map((p) => <option key={p._id} value={p._id}>{fullName(p)}{p.jobTitle ? ` · ${p.jobTitle}` : ''}</option>)}
            </select>
          </Field>
        )}
        {person && (
          <div>
            <p className="mb-2 text-sm text-slate-600">Main job title: <b>{person.jobTitle || 'not set'}</b>. Add every other role they perform and press Enter after each.</p>
            <TagInput label="Other job roles" value={roles} onChange={setRoles} suggestions={meta.jobTitles} placeholder="e.g. Front desk, Phlebotomist" />
          </div>
        )}
      </div>
    </Modal>
  );
}
