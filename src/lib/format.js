export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const fmtTime = (d) => (d ? new Date(d).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '—');
export const fmtDateTime = (d) => (d ? `${fmtDate(d)}, ${fmtTime(d)}` : '—');
export const fmtMoney = (n) => (n == null ? '—' : new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(n));
// Pay lines show the exact amount, kobo included, so they match the payroll schedule.
export const fmtPay = (n) => (n == null || Number.isInteger(n) ? fmtMoney(n) : new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', minimumFractionDigits: 2 }).format(n));
export const fmtMinutes = (m) => (m ? `${Math.floor(m / 60)}h ${m % 60}m` : '0h');
export const titleCase = (s = '') => s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
export const fullName = (u) => (u ? `${u.firstName} ${u.lastName}` : 'Unknown');

export function ymd(d = new Date()) {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}

export function timeAgo(d) {
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return fmtDate(d);
}

export const periodLabel = (p) => { const [y, m] = p.split('-'); return new Date(y, m - 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }); };

// How an arrival (and departure) was verified, for attendance tables and exports.
export function checkInVerification(r) {
  const by = r.confirmedBy ? `${r.confirmedBy.firstName} ${r.confirmedBy.lastName}` : '';
  let text = by || '—';
  if (r.checkInMethod === 'manual') text = by ? `${by} (manual)` : 'Manual';
  else if (r.checkInMethod === 'face') text = r.faceReview === 'pending' ? 'Face · HR to review' : by ? `Face · approved by ${by}` : 'Face match';
  if (r.clockOutReview === 'pending') text += ' · check-out to review';
  return text;
}
