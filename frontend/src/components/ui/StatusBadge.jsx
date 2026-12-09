import React from 'react';

const STATUS_STYLES = {
  published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  closed: 'bg-amber-50 text-amber-700 border-amber-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
  taken_down: 'bg-red-100 text-red-800 border-red-300',
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  inactive: 'bg-rose-50 text-rose-700 border-rose-200',
};

const LABELS = {
  published: 'Published',
  draft: 'Draft',
  closed: 'Registrations Closed',
  cancelled: 'Cancelled',
  taken_down: 'Taken Down',
  confirmed: 'Confirmed',
  active: 'Active',
  inactive: 'Inactive',
};

export default function StatusBadge({ status }) {
  const key = String(status || 'draft').toLowerCase();
  const style = STATUS_STYLES[key] || STATUS_STYLES.draft;
  const label = LABELS[key] || status;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style}`}
    >
      {label}
    </span>
  );
}
