import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Users } from 'lucide-react';
import api, { errMsg } from '../lib/api';
import { useLive } from '../context/LiveContext';
import { Avatar, Button, Modal } from './ui';

const name = (u) => `${u?.firstName || ''} ${u?.lastName || ''}`.trim() || 'Staff member';

// Pops up on any admin page when staff are waiting for a new group chat to be approved.
export default function GroupApprovals() {
  const [requests, setRequests] = useState([]);
  const [later, setLater] = useState([]); // put off for now; a new request pops up again
  const [busy, setBusy] = useState('');

  const load = () => api.get('/group-approvals').then((r) => setRequests(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);
  useLive(['group-approvals'], load);

  const review = async (group, action) => {
    setBusy(`${group._id}:${action}`);
    try {
      await api.post(`/group-approvals/${group._id}/${action}`);
      toast.success(action === 'approve' ? `“${group.title}” approved` : `“${group.title}” declined`);
    } catch (e) {
      toast.error(errMsg(e));
    }
    await load();
    setBusy('');
  };

  const open = requests.some((r) => !later.includes(r._id));
  const putOff = () => setLater(requests.map((r) => r._id));

  return (
    <>
      {!open && requests.length > 0 && (
        <button type="button" onClick={() => setLater([])}
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-brand-700 px-4 py-3 text-sm font-semibold text-white shadow-lg hover:bg-brand-800">
          <Users className="h-4 w-4" /> {requests.length} group{requests.length === 1 ? '' : 's'} to approve
        </button>
      )}
      <Modal open={open} onClose={putOff} guardChanges={false} title="New group requests"
        footer={<Button variant="secondary" onClick={putOff}>Decide later</Button>}>
        <ul className="divide-y divide-slate-100">
          {requests.map((group) => {
            const members = group.members.filter((m) => !m.leftAt && m.user);
            return (
              <li key={group._id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3">
                  <Avatar user={group.createdBy} />
                  <div className="min-w-0">
                    <p className="break-words font-semibold text-slate-900">{group.title}</p>
                    <p className="text-sm text-slate-500">Requested by {name(group.createdBy)}</p>
                  </div>
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  <span className="font-medium">{members.length} members:</span> {members.map((m) => name(m.user)).join(', ')}
                </p>
                <div className="mt-3 flex justify-end gap-2">
                  <Button size="sm" variant="secondary" disabled={!!busy} loading={busy === `${group._id}:reject`} onClick={() => review(group, 'reject')}>Decline</Button>
                  <Button size="sm" disabled={!!busy} loading={busy === `${group._id}:approve`} onClick={() => review(group, 'approve')}>Approve</Button>
                </div>
              </li>
            );
          })}
        </ul>
      </Modal>
    </>
  );
}
