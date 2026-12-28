import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { LATEST_RELEASE, RELEASES } from '../lib/releases';
import { Button, Modal } from './ui';

// Shown once per person after an update. Tapping a change goes to it.
export default function WhatsNew({ onOpenChange }) {
  const { user, setUser, isAdmin, can } = useAuth();
  const navigate = useNavigate();
  const [dismissed, setDismissed] = useState(false);
  const items = RELEASES[0].items.filter((i) => (i.audience === 'admin' ? isAdmin && can(i.area || 'hr') : !(isAdmin && i.adminHasOwn)));
  const open = !dismissed && !!user && user.seenRelease !== LATEST_RELEASE && items.length > 0;
  useEffect(() => { onOpenChange?.(open); }, [open, onOpenChange]);

  const done = () => {
    setDismissed(true);
    api.put('/users/me/seen-release', { release: LATEST_RELEASE }).then(() => setUser((u) => ({ ...u, seenRelease: LATEST_RELEASE }))).catch(() => {});
  };

  return (
    <Modal open={open} onClose={done} guardChanges={false} title="What’s new" footer={<Button onClick={done}>Got it</Button>}>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={`${item.audience}:${item.title}`}>
            <button type="button" onClick={() => { done(); navigate(item.to); }}
              className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 p-3 text-left transition hover:border-brand-300 hover:bg-brand-50">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-slate-900">{item.title}</span>
                <span className="block text-sm text-slate-500">{item.text}</span>
                {isAdmin && item.audience === 'staff' && <span className="block text-xs text-slate-400">In your staff portal</span>}
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
