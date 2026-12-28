import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Mail } from 'lucide-react';
import api from '../../lib/api';
import useFetch from '../../lib/useFetch';
import { Badge, Card, Empty, PageHeader, Spinner } from '../../components/ui';
import { fmtDateTime, fullName } from '../../lib/format';
import Thread from '../../components/Thread';
import { useAuth } from '../../context/AuthContext';

export default function Inbox() {
  const { data: items, setData, loading, reload } = useFetch('/announcements/mine', { initial: [] });
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [selectedId, setSelectedId] = useState(null);
  const selected = items.find((x) => x._id === selectedId);

  const open = (a) => {
    setSelectedId(a._id);
    if (!a.read) {
      api.post(`/announcements/${a._id}/read`);
      setData(items.map((x) => (x._id === a._id ? { ...x, read: true } : x)));
    }
  };

  // A notification about a reply opens that message.
  const wanted = params.get('message');
  useEffect(() => {
    const match = items.find((x) => x._id === wanted);
    if (match) open(match);
  }, [wanted, items.length > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <PageHeader title="Inbox" subtitle="Announcements and messages from management" />
      {loading ? <Spinner /> : items.length === 0 ? <Card><Empty icon={Mail} title="No messages yet" /></Card> : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <Card bodyClass="p-0" className="lg:col-span-2">
            <ul className="stagger max-h-[70vh] divide-y divide-slate-100 overflow-y-auto">
              {items.map((a) => (
                <li key={a._id}>
                  <button onClick={() => open(a)} className={`block w-full px-4 py-3 text-left hover:bg-slate-50 ${selected?._id === a._id ? 'bg-brand-50' : ''}`}>
                    <div className="flex items-center gap-2">
                      {!a.read && <span className="h-2 w-2 shrink-0 rounded-full bg-brand-600" />}
                      <p className={`truncate ${a.read ? 'text-slate-700' : 'font-semibold'}`}>{a.title}</p>
                      {a.priority !== 'normal' && <Badge status={a.priority} />}
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-sm text-slate-500">{a.body}</p>
                    <p className="mt-1 text-xs text-slate-500">{fmtDateTime(a.createdAt)}{a.replies?.length > 0 && ` · ${a.replies.length} repl${a.replies.length === 1 ? 'y' : 'ies'}`}</p>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="lg:col-span-3">
            {selected ? (
              <article key={selected._id} className="animate-fade-up">
                <div className="flex items-center gap-2">{selected.priority !== 'normal' && <Badge status={selected.priority} />}</div>
                <h2 className="mt-2 text-xl font-bold">{selected.title}</h2>
                <p className="mt-1 text-sm text-slate-500">From {fullName(selected.createdBy)} · {fmtDateTime(selected.createdAt)}</p>
                <div className="mt-5 whitespace-pre-wrap leading-relaxed text-slate-700">{selected.body}</div>
                {selected.canReply && (
                  <div className="mt-6 border-t border-slate-100 pt-4">
                    <Thread key={selected._id} replies={selected.replies} meId={user._id} url={`/announcements/${selected._id}/replies`} onSent={reload} placeholder={`Reply to ${selected.createdBy?.firstName}`} />
                  </div>
                )}
              </article>
            ) : <Empty icon={Mail} title="Select a message to read" />}
          </Card>
        </div>
      )}
    </div>
  );
}
