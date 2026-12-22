export const USER_ROLES = ['user', 'admin', 'super_admin'];

export const ADMIN_PERMISSION_KEYS = [
  'manageReports',
  'manageSuggestions',
  'manageDepartments',
  'manageUsers',
  'manageAnnouncements',
  'viewAnalytics',
  'viewActivityLogs',
  'manageSettings',
];

export const DEFAULT_ADMIN_PERMISSIONS = {
  manageReports: true,
  manageSuggestions: true,
  manageDepartments: true,
  manageUsers: true,
  manageAnnouncements: true,
  viewAnalytics: true,
  viewActivityLogs: false,
  manageSettings: false,
};

export const ALL_ADMIN_PERMISSIONS = Object.fromEntries(
  ADMIN_PERMISSION_KEYS.map((key) => [key, true])
);

export const REPORT_TYPES = [
  'Department Problem',
  'Suggestion',
  'Personal Problem',
  'Maintenance',
  'Other',
];

export const REPORT_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

export const REPORT_STATUSES = [
  'Submitted',
  'Pending',
  'In Progress',
  'Resolved',
  'Rejected',
  'Reopened',
  'Archived',
];

export const REPORT_MODERATION_FLAGS = ['None', 'Duplicate', 'Inappropriate'];

export const SUGGESTION_STATUSES = [
  'Submitted',
  'Under Review',
  'Accepted',
  'Rejected',
  'Implemented',
];

export const ANNOUNCEMENT_CATEGORIES = [
  'General',
  'Department',
  'Maintenance',
  'Event',
  'Urgent',
];

export const ACTIVITY_ENTITY_TYPES = [
  'report',
  'suggestion',
  'department',
  'user',
  'announcement',
  'admin',
  'settings',
];

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_ATTACHMENTS_PER_REPORT = 3;

export const ALLOWED_ATTACHMENT_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'application/pdf',
]);

export const ALLOWED_ATTACHMENT_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'pdf',
]);

export const DEFAULT_DEPARTMENTS = [
  {
    name: 'Internal Management Seva (IMS)',
    description: 'Internal management coordination, administrative workflows, and seva governance',
    displayOrder: 1,
  },
  {
    name: 'Kitchen Management',
    description: 'Prasadam preparation, kitchen equipment, hygiene, and scheduling',
    displayOrder: 2,
  },
  {
    name: 'Cleanliness Management',
    description: 'Temple hall, ashram, and campus cleanliness and sanitation',
    displayOrder: 3,
  },
  {
    name: 'Deity Seva Management',
    description: 'Deity worship services, altar supplies, and puja scheduling',
    displayOrder: 4,
  },
  {
    name: 'Water Management',
    description: 'Drinking water supply, filtration systems, and plumbing availability',
    displayOrder: 5,
  },
  {
    name: 'Accounts & Morning Programme',
    description: 'Seva accounts, reimbursements, and Mangala Arati / Guru Puja / class arrangements',
    displayOrder: 6,
  },
  {
    name: 'EM & Arjuna Management',
    description: 'EM & Arjuna group coordination, study sessions, and member resources',
    displayOrder: 7,
  },
  {
    name: 'Sadhana Card Management',
    description: 'Sadhana tracking cards, mentoring submissions, and spiritual records',
    displayOrder: 8,
  },
  {
    name: 'Board Management',
    description: 'Community notice boards, official announcements, and bulletin communications',
    displayOrder: 9,
  },
  {
    name: 'Health Management',
    description: 'Medical care, first-aid supplies, wellness support, and hygiene',
    displayOrder: 10,
  },
  {
    name: 'Vehicle Management',
    description: 'Temple vehicles, transport scheduling, servicing, and parking',
    displayOrder: 11,
  },
  {
    name: 'Maintenance Management',
    description: 'Electrical, carpentry, civil repairs, and campus facility upkeep',
    displayOrder: 12,
  },
  {
    name: 'Guest Management',
    description: 'Guest hospitality, accommodation, reception, and visitor care',
    displayOrder: 13,
  },
  {
    name: 'Event Management',
    description: 'Festivals, Sunday feasts, yatras, and large community events',
    displayOrder: 14,
  },
];

// Maps previously seeded legacy department names onto the 14 official departments
export const LEGACY_DEPARTMENT_MIGRATION_MAP = {
  IMS: 'Internal Management Seva (IMS)',
  Kitchen: 'Kitchen Management',
  'Preaching Coordinator': 'Internal Management Seva (IMS)',
  Cleanliness: 'Cleanliness Management',
  Deity: 'Deity Seva Management',
  Water: 'Water Management',
  Accounts: 'Accounts & Morning Programme',
  Purchasing: 'Internal Management Seva (IMS)',
  'Notice Board': 'Board Management',
  'Morning Program': 'Accounts & Morning Programme',
  Guest: 'Guest Management',
  Maintenance: 'Maintenance Management',
  Drama: 'Event Management',
  Health: 'Health Management',
  Study: 'Sadhana Card Management',
  Security: 'Internal Management Seva (IMS)',
  'Book Reading – Nakula': 'EM & Arjuna Management',
  'Book Reading – Arjuna': 'EM & Arjuna Management',
  Vehicle: 'Vehicle Management',
  'Sadhana Card': 'Sadhana Card Management',
  Other: 'Internal Management Seva (IMS)',
};
