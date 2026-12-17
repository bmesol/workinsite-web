import { useState } from 'react';
import { Bell, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/shared/components/ui/sheet';
import { useNotifications } from '../hooks/useTaskNotifications';
import { TaskUrls } from '@/shared/features/task/utils/urls';
import { SitesUrls } from '@/shared/features/sites/utils/urls';
import { NotificationList } from '../pages/notification-list/NotificationList';
import type { PurchaseNotification } from '../DTOs/NotificationProps';

const NotificationBell = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { notifications, loading, error, loadingMore, hasMore, refresh, loadMore } =
    useNotifications(open);

  const handleRowClick = (n: PurchaseNotification) => {
    setOpen(false);
    if (n.taskId) navigate(TaskUrls.edit(n.taskId));
    else if (n.siteId) navigate(SitesUrls.edit(n.siteId));
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (!hasMore || loadingMore || loading) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight <= el.clientHeight * 0.4) loadMore();
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="relative p-2 rounded-full hover:bg-[var(--select-hover-bg)] transition-colors"
        aria-label="Notifications"
      >
        <Bell size={22} style={{ color: 'var(--gray-color)' }} />
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="right"
          className="w-full gap-0 p-0 flex flex-col [&>button]:hidden"
          style={{ backgroundColor: 'var(--background)', maxWidth: '420px' }}
        >
          <SheetHeader
            className="flex-row items-center justify-between px-6 py-5 gap-0"
            style={{ borderBottom: '1px solid var(--border)', backgroundColor: 'var(--card)' }}
          >
            <SheetTitle className="text-base font-semibold" style={{ color: 'var(--foreground)' }}>
              Notifications
            </SheetTitle>
            <button
              onClick={() => setOpen(false)}
              className="p-1 rounded-full hover:bg-[var(--select-hover-bg)] transition-colors"
            >
              <X size={20} style={{ color: 'var(--gray-color)' }} />
            </button>
          </SheetHeader>

          <div
            className="flex-1 overflow-y-auto px-4 py-4"
            onScroll={handleScroll}
          >
            <NotificationList
              notifications={notifications ?? []}
              loading={loading}
              error={error}
              loadingMore={loadingMore}
              onRowClick={handleRowClick}
              onRetry={refresh}
            />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};

export { NotificationBell };
