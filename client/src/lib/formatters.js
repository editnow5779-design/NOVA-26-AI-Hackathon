export function formatRelativeTime(iso) {
  if (!iso) return '—';
  const diffSec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diffSec < 45) return 'just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function formatQueueTimestamp(iso) {
  if (!iso) return '';
  const diffSec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  return `${days}d`;
}

export function formatClockTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds || 0)));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export function getSlaMeta(slaDueIso, stage) {
  if (stage === 'enrolled') {
    return { label: 'Completed', urgent: false, breached: false, cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  }
  const diffMs = new Date(slaDueIso).getTime() - Date.now();
  const diffMins = Math.round(diffMs / 60000);
  if (diffMins < 0) {
    const overdueHrs = Math.max(1, Math.round(Math.abs(diffMins) / 60));
    return {
      label: `SLA +${Math.abs(diffMins) < 60 ? `${Math.abs(diffMins)}m` : `${overdueHrs}h`}`,
      urgent: true,
      breached: true,
      cls: 'bg-red-50 text-red-700 border-red-200',
    };
  }
  if (diffMins <= 90) {
    return {
      label: `Due ${diffMins}m`,
      urgent: true,
      breached: false,
      cls: 'bg-amber-50 text-amber-700 border-amber-200',
    };
  }
  const hrs = Math.round(diffMins / 60);
  return {
    label: `SLA ${hrs}h`,
    urgent: false,
    breached: false,
    cls: 'bg-slate-100 text-slate-600 border-slate-200',
  };
}

export function formatInr(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

export function formatLakhs(amount) {
  return `₹${(Number(amount || 0) / 100000).toFixed(2)}L`;
}

export function getInitials(name) {
  return String(name || 'S')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('');
}
