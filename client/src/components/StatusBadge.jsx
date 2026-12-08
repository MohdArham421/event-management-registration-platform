export default function StatusBadge({ status, isTakenDown }) {
  if (isTakenDown) {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200">
        Taken Down
      </span>
    );
  }

  const styles = {
    published: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    draft: 'bg-amber-100 text-amber-800 border-amber-200',
    closed: 'bg-slate-200 text-slate-700 border-slate-300',
    cancelled: 'bg-rose-100 text-rose-700 border-rose-200',
  };

  const labels = {
    published: 'Published',
    draft: 'Draft',
    closed: 'Closed',
    cancelled: 'Cancelled',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
        styles[status] || styles.draft
      }`}
    >
      {labels[status] || status}
    </span>
  );
}

