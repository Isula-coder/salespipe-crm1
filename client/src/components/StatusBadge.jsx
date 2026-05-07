import { STATUS_STYLES, STATUS_DOT } from '../api/constants';

export default function StatusBadge({ status, size = 'md' }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-600 border-slate-200';
  const dot   = STATUS_DOT[status]   || 'bg-slate-400';

  const sizeClass = size === 'sm'
    ? 'text-xs px-2 py-0.5'
    : 'text-xs px-2.5 py-1';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${style} ${sizeClass}`}>
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${dot}`} />
      {status}
    </span>
  );
}
