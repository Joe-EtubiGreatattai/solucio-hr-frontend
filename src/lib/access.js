// Access levels, mirroring backend/src/utils/access.js (the server enforces them; this decides
// which menus and buttons to show).
export const ACCESS_OPTIONS = [
  { value: 'staff', label: 'Staff', hint: 'Their own staff portal' },
  { value: 'front_desk', label: 'Front desk (check-in kiosk)', hint: 'A shared kiosk login that opens straight to the check-in QR code and shows only that — no staff portal. Use it on the screen at reception.' },
  { value: 'hr_officer', label: 'HR officer', hint: 'Day-to-day HR: staff, rosters, attendance, leave, recruitment, training. Cannot disengage staff, and no pay, cases, reports or audit trail' },
  { value: 'hr_manager', label: 'HR manager', hint: 'Applications, rosters, recruitment, onboarding, training, staff, attendance and leave, and can disengage staff. No payroll, cases, audit trail, system settings or admin management' },
  { value: 'super_admin', label: 'Super admin', hint: 'Everything, including creating admins and changing system settings' },
];
export const ACCESS_LABEL = Object.fromEntries(ACCESS_OPTIONS.map((o) => [o.value, o.label]));
export const ADMIN_LEVELS = ['hr_officer', 'hr_manager', 'super_admin'];

const ALL_ADMINS = ['hr_officer', 'hr_manager', 'super_admin'];
const AREAS = {
  hr: ALL_ADMINS,
  checkin: ['front_desk', ...ALL_ADMINS],
  disengage: ['hr_manager', 'super_admin'], // off-board a staff member (with a reason)
  pay: ['super_admin'],
  cases: ['super_admin'],
  audit: ['super_admin'],
  settings: ['super_admin'],
  admins: ['super_admin'],
};

export function accessOf(user) {
  if (!user) return null;
  if (user.access) return user.access;
  if (user.role === 'admin') return ADMIN_LEVELS.includes(user.adminLevel) ? user.adminLevel : 'super_admin';
  return user.frontDesk ? 'front_desk' : 'staff';
}

export const canAccess = (user, area = 'hr') => !!AREAS[area]?.includes(accessOf(user));
