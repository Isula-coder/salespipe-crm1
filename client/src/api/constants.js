export const STATUSES = ['New', 'Contacted', 'Qualified', 'Proposal Sent', 'Won', 'Lost'];

export const SOURCES = ['Website', 'LinkedIn', 'Referral', 'Cold Email', 'Event', 'Other'];

export const STATUS_STYLES = {
  New:             'bg-blue-100 text-blue-700 border-blue-200',
  Contacted:       'bg-amber-100 text-amber-700 border-amber-200',
  Qualified:       'bg-purple-100 text-purple-700 border-purple-200',
  'Proposal Sent': 'bg-orange-100 text-orange-700 border-orange-200',
  Won:             'bg-emerald-100 text-emerald-700 border-emerald-200',
  Lost:            'bg-red-100 text-red-700 border-red-200',
};

export const STATUS_DOT = {
  New:             'bg-blue-500',
  Contacted:       'bg-amber-500',
  Qualified:       'bg-purple-500',
  'Proposal Sent': 'bg-orange-500',
  Won:             'bg-emerald-500',
  Lost:            'bg-red-500',
};

export function formatCurrency(value) {
  if (value == null) return '$0';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(dateStr);
}
