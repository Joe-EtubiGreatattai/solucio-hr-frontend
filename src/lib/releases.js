// What's new. Add a release at the TOP with a new id and everyone sees it once at their next sign-in.
// `audience`: 'admin' or 'staff'. `area` limits an admin item to access levels that can open it.
// `adminHasOwn`: a staff item that admins don't need, because there is an admin version.
export const RELEASES = [
  {
    id: '2026-12-31',
    items: [
      { audience: 'admin', title: 'Word rosters typed your way now import', text: 'Keys like A-ROSE and headings with their hours are read. Open the roster, then Import.', to: '/admin/rosters' },
    ],
  },
  {
    id: '2026-12-29c',
    items: [
      { audience: 'admin', area: 'pay', title: 'Check the payroll before saving', text: 'After uploading, edit any name or figure, choose the staff member, then save.', to: '/admin/payroll?tab=compensation&import=1' },
      { audience: 'staff', title: 'Each allowance on its own line', text: 'Your pay lists every allowance with the name and amount on the payroll schedule.', to: '/pay' },
    ],
  },
  {
    id: '2026-12-29b',
    items: [
      { audience: 'admin', area: 'pay', title: 'Pay now matches your schedule', text: 'Imported staff are paid the sheet\u2019s PAYE, loan and Net Pay. Import the file again to apply it.', to: '/admin/payroll?tab=compensation&import=1' },
    ],
  },
  {
    id: '2026-12-29',
    items: [
      { audience: 'admin', area: 'pay', title: 'Payroll import reads your schedule', text: 'Import from Excel now accepts the December payroll file. Blank cells keep what is already there.', to: '/admin/payroll?tab=compensation&import=1' },
      { audience: 'staff', title: 'Your pay, line by line', text: 'Basic, each allowance, total income, tax, loan and other deductions, then net pay.', to: '/pay' },
    ],
  },
  {
    id: '2026-12-28',
    items: [
      { audience: 'staff', adminHasOwn: true, title: 'Reply to messages from admin', text: 'When an admin messages you, you can now answer from your Inbox.', to: '/inbox' },
      { audience: 'admin', title: 'Staff can reply to your messages', text: 'Replies to messages you send one person show under that message.', to: '/admin/announcements' },
      { audience: 'staff', title: 'Add your staff photo', text: 'Upload your official photo once. You can still change your display picture any time.', to: '/onboarding' },
      { audience: 'staff', adminHasOwn: true, title: 'Certificates are now Documents', text: 'Upload your passport, guarantor form, certificates and licenses.', to: '/certificates' },
      { audience: 'admin', title: 'Certificates are now Documents', text: 'Four types: Passport, Guarantor, Certificate and License.', to: '/admin/certificates' },
      { audience: 'admin', title: 'Several roles for one person', text: 'Pick a staff member and give them every role they cover.', to: '/admin/staff?roles=1' },
      { audience: 'admin', title: 'Search for any feature', text: 'Type in the top search box and tap the card to go straight there.', to: '/admin?search=1' },
    ],
  },
];
export const LATEST_RELEASE = RELEASES[0].id;

// Everything released since the person last looked. Ids are dates, newest first.
export const unseenItems = (releases, seen) => releases.filter((r) => r.id > (seen || '')).flatMap((r) => r.items);
