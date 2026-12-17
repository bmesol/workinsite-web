import { useMemo } from 'react';
import { Bell, ClipboardCheck, Building2, Loader2 } from 'lucide-react';
import type { PurchaseNotification } from '../../DTOs/NotificationProps';

// ── Date parsing (mirrors mobile formatDates.toDate) ──────────────────────
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const toDate = (value: string | null | undefined): Date | null => {
  if (!value) return null;
  const parts = DATE_ONLY.exec(value);
  const date = parts
    ? new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]))
    : new Date(value.replace(/(\.\d{3})\d+/, '$1'));
  return Number.isNaN(date.getTime()) ? null : date;
};

// ── Relative time (mirrors mobile formatNotificationTime) ──────────────────
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const formatDate = (value: string | null | undefined): string | null => {
  const d = toDate(value);
  if (!d) return null;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const formatNotificationTime = (createdOn: string | null | undefined): string => {
  const date = toDate(createdOn);
  if (!date) return '';
  const diff = Date.now() - date.getTime();
  if (diff < MINUTE) return 'Just now';
  if (diff < HOUR) {
    const n = Math.floor(diff / MINUTE);
    return `${n} ${n === 1 ? 'min ago' : 'mins ago'}`;
  }
  if (diff < DAY) {
    const n = Math.floor(diff / HOUR);
    return `${n} ${n === 1 ? 'hour ago' : 'hours ago'}`;
  }
  if (diff < 7 * DAY) {
    const n = Math.floor(diff / DAY);
    return `${n} ${n === 1 ? 'day ago' : 'days ago'}`;
  }
  return formatDate(createdOn) ?? '';
};

// ── Date grouping (mirrors mobile groupNotificationsByDate) ────────────────
const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

type NotificationSection = { label: string; items: PurchaseNotification[] };

const groupNotificationsByDate = (notifications: PurchaseNotification[]): NotificationSection[] => {
  const today = startOfDay(new Date());
  const yesterday = today - DAY;
  const weekAgo = today - 7 * DAY;

  const todayItems: PurchaseNotification[] = [];
  const yesterdayItems: PurchaseNotification[] = [];
  const weekItems: PurchaseNotification[] = [];
  const earlierItems: PurchaseNotification[] = [];

  notifications.forEach(n => {
    const date = toDate(n.createdOn);
    const day = date ? startOfDay(date) : null;
    if (day === today) todayItems.push(n);
    else if (day === yesterday) yesterdayItems.push(n);
    else if (day !== null && day > weekAgo) weekItems.push(n);
    else earlierItems.push(n);
  });

  return [
    { label: 'Today', items: todayItems },
    { label: 'Yesterday', items: yesterdayItems },
    { label: 'This Week', items: weekItems },
    { label: 'Earlier', items: earlierItems },
  ].filter(s => s.items.length > 0);
};

// ── Icon (mirrors mobile notificationIcon) ─────────────────────────────────
const NotificationIcon = ({ n }: { n: PurchaseNotification }) => {
  if (n.taskId) return <ClipboardCheck size={20} style={{ color: 'var(--secondary)' }} />;
  if (n.siteId) return <Building2 size={20} style={{ color: 'var(--secondary)' }} />;
  return <Bell size={20} style={{ color: 'var(--secondary)' }} />;
};

// ── Component ──────────────────────────────────────────────────────────────
type Props = {
  notifications: PurchaseNotification[];
  loading: boolean;
  error: string | null;
  loadingMore: boolean;
  onRowClick: (n: PurchaseNotification) => void;
  onRetry: () => void;
};

const NotificationList = ({ notifications, loading, error, loadingMore, onRowClick, onRetry }: Props) => {
  const grouped = useMemo(() => groupNotificationsByDate(notifications), [notifications]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-16">
        <Loader2 size={32} className="animate-spin" style={{ color: 'var(--primary)' }} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-3">
        <p className="text-sm text-center px-4" style={{ color: 'var(--danger-color)' }}>{error}</p>
        <button
          onClick={onRetry}
          className="px-4 py-1.5 rounded-lg text-sm font-medium text-white"
          style={{ backgroundColor: 'var(--primary)' }}
        >
          Retry
        </button>
      </div>
    );
  }

  if (notifications.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-16">
        <Bell size={40} className="mb-3" style={{ color: 'var(--gray-color)', opacity: 0.3 }} />
        <p className="text-sm font-medium mb-1" style={{ color: 'var(--gray-color)' }}>No Notifications</p>
        <p className="text-xs" style={{ color: 'var(--gray-color)', opacity: 0.7 }}>You're all caught up</p>
      </div>
    );
  }

  return (
    <>
      {grouped.map(group => (
        <div key={group.label} className="mb-3 last:mb-0">
          <p className="text-xs font-semibold mb-1 px-1" style={{ color: 'var(--gray-color)' }}>
            {group.label}
          </p>
          <div className="space-y-3">
            {group.items.map(n => {
              const isActionable = !!(n.taskId || n.siteId);
              return (
                <button
                  key={n.id}
                  onClick={() => { if (isActionable) onRowClick(n); }}
                  disabled={!isActionable}
                  className="w-full text-left overflow-hidden transition-all hover:shadow-sm"
                  style={{
                    backgroundColor: 'var(--card)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-lg)',
                    cursor: isActionable ? 'pointer' : 'default',
                  }}
                >
                  <div className="flex items-center gap-4 px-3 py-4 min-h-[80px]">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: 'var(--primary-side)' }}
                    >
                      <NotificationIcon n={n} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className="text-sm font-medium leading-tight flex-1 min-w-0"
                          style={{ color: 'var(--foreground)' }}
                        >
                          {n.title ?? 'Notification'}
                        </p>
                        <span className="text-[10px] flex-shrink-0" style={{ color: 'var(--gray-color)' }}>
                          {formatNotificationTime(n.createdOn)}
                        </span>
                      </div>
                      {!!n.body && (
                        <p className="text-xs mt-1.5 line-clamp-2" style={{ color: 'var(--gray-color)' }}>
                          {n.body}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {loadingMore && (
        <div className="flex justify-center py-3">
          <Loader2 size={20} className="animate-spin" style={{ color: 'var(--primary)' }} />
        </div>
      )}
    </>
  );
};

export { NotificationList };
