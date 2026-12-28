import { useState } from 'react';
import { Send } from 'lucide-react';
import api, { toastError } from '../lib/api';
import { Button } from './ui';
import { fmtDateTime, fullName } from '../lib/format';

// The replies under a message sent to one person, with a box to answer.
export default function Thread({ replies, meId, url, onSent, placeholder = 'Write a reply' }) {
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async (e) => {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    try {
      await api.post(url, { body });
      setBody('');
      await onSent?.();
    } catch (err) { toastError(err); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-3">
      {replies.map((r) => {
        const mine = String(r.from?._id || r.from) === String(meId);
        return (
          <div key={r._id} className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${mine ? 'ml-auto bg-brand-50' : 'bg-slate-100'}`}>
            <p className="text-xs text-slate-500">{mine ? 'You' : fullName(r.from)} · {fmtDateTime(r.createdAt)}</p>
            <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-slate-800">{r.body}</p>
          </div>
        );
      })}
      <form onSubmit={send} className="flex items-end gap-2">
        <textarea className="input flex-1" rows={2} maxLength={4000} aria-label={placeholder} placeholder={placeholder} value={body} onChange={(e) => setBody(e.target.value)} />
        <Button loading={busy} disabled={!body.trim()}><Send className="h-4 w-4" /> Reply</Button>
      </form>
    </div>
  );
}
