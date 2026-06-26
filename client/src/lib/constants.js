export const ROLES = { ADMIN: 'admin', MANAGER: 'manager', DEVELOPER: 'developer' };

export const TASK_STATUS = { BACKLOG: 'backlog', IN_PROGRESS: 'in_progress', COMPLETED: 'completed' };

export const TASK_STATUS_LABELS = {
  backlog: 'Backlog',
  in_progress: 'In Progress',
  completed: 'Completed',
};

export const TASK_STATUS_COLUMNS = [
  { key: 'backlog', label: 'Backlog', accent: 'bg-slate-400' },
  { key: 'in_progress', label: 'In Progress', accent: 'bg-blue-500' },
  { key: 'completed', label: 'Completed', accent: 'bg-emerald-500' },
];

export const PRIORITY_STYLES = {
  low: 'bg-slate-100 text-slate-600',
  medium: 'bg-amber-100 text-amber-700',
  high: 'bg-orange-100 text-orange-700',
  urgent: 'bg-red-100 text-red-700',
};

export const PROJECT_STATUS_STYLES = {
  planning: 'bg-slate-100 text-slate-700',
  active: 'bg-emerald-100 text-emerald-700',
  on_hold: 'bg-amber-100 text-amber-700',
  completed: 'bg-blue-100 text-blue-700',
};

export const CLIENT_STATUS = { LEAD: 'lead', PROSPECT: 'prospect', CUSTOMER: 'customer' };

export const CLIENT_STATUS_STYLES = {
  lead: 'bg-slate-100 text-slate-700',
  prospect: 'bg-amber-100 text-amber-700',
  customer: 'bg-emerald-100 text-emerald-700',
};

export const INTERACTION_TYPES = [
  { value: 'call', label: 'Call' },
  { value: 'email', label: 'Email' },
  { value: 'meeting', label: 'Meeting' },
  { value: 'note', label: 'Note' },
];

export const ROLE_STYLES = {
  admin: 'bg-purple-100 text-purple-700',
  manager: 'bg-blue-100 text-blue-700',
  developer: 'bg-slate-100 text-slate-700',
};
