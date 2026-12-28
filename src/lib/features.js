import { ADMIN_NAV } from './navigation';

// Things an admin can search for that are inside a page rather than in the sidebar.
const DEEP = [
  { title: 'Add a staff member', to: '/admin/staff?new=1', keywords: 'new employee create account hire' },
  { title: 'Job roles', to: '/admin/staff?roles=1', keywords: 'multiple roles assign position designation' },
  { title: 'Message a staff member', to: '/admin/announcements?compose=individuals', keywords: 'direct individual send reply chat inbox' },
  { title: 'Documents to approve', to: '/admin/certificates?verification=pending', keywords: 'passport guarantor certificate license licence upload verify' },
  { title: 'Document requests', to: '/admin/certificates?view=requests', keywords: 'ask passport guarantor certificate license' },
  { title: 'Expiring licenses', to: '/admin/certificates?status=expiring_soon', keywords: 'licence renewal expired' },
  { title: 'Staff requests and leave', to: '/admin/requests', keywords: 'approve leave loan salary advance' },
  { title: 'Shift swaps', to: '/admin/requests?tab=swaps', keywords: 'exchange cover roster' },
  { title: 'Bank detail changes', to: '/admin/requests?tab=bank', keywords: 'account number', area: 'pay' },
  { title: 'Attendance records', to: '/admin/attendance?tab=records', keywords: 'clock in out history' },
  { title: 'Punctuality report', to: '/admin/attendance?tab=punctuality', keywords: 'late lateness' },
  { title: 'Payroll runs', to: '/admin/payroll?tab=runs', keywords: 'salary payslip pay', area: 'pay' },
  { title: 'Import payroll', to: '/admin/payroll?tab=compensation&import=1', keywords: 'excel schedule upload salary pay package', area: 'pay' },
  { title: 'Pay packages', to: '/admin/payroll?tab=compensation', keywords: 'compensation salary allowance', area: 'pay' },
  { title: 'Departments', to: '/admin/organisation?tab=departments', keywords: 'unit head' },
  { title: 'Positions', to: '/admin/organisation?tab=positions', keywords: 'headcount job' },
  { title: 'Org chart', to: '/admin/organisation?tab=chart', keywords: 'reporting line manager' },
  { title: 'Training courses', to: '/admin/training?tab=courses', keywords: 'learning class' },
  { title: 'Performance reviews', to: '/admin/performance?tab=reviews', keywords: 'appraisal rating' },
  { title: 'Staff leaving', to: '/admin/engagement?tab=exits', keywords: 'exit resignation disengage' },
  { title: 'Surveys', to: '/admin/engagement?tab=surveys', keywords: 'feedback poll' },
];

// Extra words for sidebar pages, so people can search by what they want to do.
const WORDS = {
  '/admin': 'home overview',
  '/admin/certificates': 'documents passport guarantor certificate license licence',
  '/admin/rosters': 'duty schedule shift import',
  '/admin/check-in-desk': 'qr code front desk kiosk',
  '/admin/staff-app': 'mobile apk download',
  '/admin/announcements': 'messages memo notice',
  '/admin/anonymous': 'whistleblow report',
  '/admin/relations': 'disciplinary grievance warning',
  '/admin/onboarding': 'new starter checklist probation staff photo',
  '/admin/access': 'permissions admin accounts front desk',
  '/admin/audit': 'log history activity',
};

const PAGES = ADMIN_NAV.flatMap((group) => group.items.map((i) => ({ title: i.label, to: i.to, area: i.area, icon: i.icon, group: group.title, keywords: WORDS[i.to] || '' })));
const iconFor = (to) => PAGES.find((p) => p.to.split('?')[0] === to.split('?')[0]);

export function searchFeatures(term, can, limit = 6) {
  const words = term.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const all = [...PAGES, ...DEEP.map((d) => ({ ...d, icon: iconFor(d.to)?.icon, area: d.area || iconFor(d.to)?.area, group: iconFor(d.to)?.title }))];
  return all
    .filter((f) => can(f.area || 'hr'))
    .map((f) => {
      const title = f.title.toLowerCase();
      const hay = `${title} ${f.keywords}`.toLowerCase();
      return { ...f, score: words.every((w) => hay.includes(w)) ? (words.every((w) => title.includes(w)) ? 2 : 1) : 0 };
    })
    .filter((f) => f.score)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
