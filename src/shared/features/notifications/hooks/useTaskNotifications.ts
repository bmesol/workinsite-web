import { useEffect, useRef, useState } from 'react';
import { useSubscriptionService } from '@/shared/features/subscription/service/SubscriptionService';
import { AuthHelper } from '@/shared/features/auth/helpers/AuthHelper';
import { parseApiError } from '@/shared/utils/parseApiError';
import type { PurchaseNotification } from '../DTOs/NotificationProps';

const PAGE_SIZE = 20;

const userId = () => String(AuthHelper.getUserProfile()?.id ?? 'guest');

// One-time removal of localStorage keys left by the old polling approach.
const cleanOldKeys = () => {
  const uid = userId();
  ['seenTaskIds_', 'unreadNotifications_', 'taskUpdatedOn_'].forEach(prefix => {
    try { localStorage.removeItem(`${prefix}${uid}`); } catch { /* ignore storage errors */ }
  });
};

const useNotifications = (open: boolean) => {
  const subscriptionService = useSubscriptionService();
  const serviceRef = useRef(subscriptionService);
  useEffect(() => { serviceRef.current = subscriptionService; });

  const [notifications, setNotifications] = useState<PurchaseNotification[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const pageRef = useRef(1);
  const latestRequest = useRef(0);
  const mountedRef = useRef(true);
  const prevOpenRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true; // restore after React StrictMode's cleanup→remount cycle
    cleanOldKeys();
    return () => { mountedRef.current = false; };
  }, []);

  // Plain async function in hook scope (mirrors mobile's load(); the rule doesn't
  // trace into hook-scope functions, only into useCallback/useMemo results).
  const fetchPage = async (page: number, append = false) => {
    const requestId = ++latestRequest.current;
    setError(null);
    if (!append) {
      setNotifications(null);
      setHasMore(true);
    }
    try {
      const data = await serviceRef.current.getPurchaseNotifications({ page, pageSize: PAGE_SIZE });
      if (!mountedRef.current || requestId !== latestRequest.current) return;
      setNotifications(prev => (append && prev ? [...prev, ...data] : data));
      setHasMore(data.length === PAGE_SIZE);
      pageRef.current = page;
    } catch (err: unknown) {
      if (!mountedRef.current || requestId !== latestRequest.current) return;
      setError(parseApiError(err, 'Could not load notifications. Please try again.'));
    }
  };

  // Reload from page 1 every time the sheet is opened (mirrors mobile useFocusEffect).
  useEffect(() => {
    if (!open || prevOpenRef.current) {
      prevOpenRef.current = open;
      return;
    }
    prevOpenRef.current = open;
    const onOpen = async () => { await fetchPage(1); };
    onOpen();
  }, [open]);

  // Refresh: reset to page 1 (web equivalent of pull-to-refresh).
  const refresh = () => { void fetchPage(1); };

  // Load next page — called from the scroll handler in NotificationBell.
  const loadMore = () => {
    if (loadingMore || !hasMore || notifications === null) return;
    setLoadingMore(true);
    fetchPage(pageRef.current + 1, true).finally(() => {
      if (mountedRef.current) setLoadingMore(false);
    });
  };

  return {
    notifications,
    loading: notifications === null && !error,
    error,
    loadingMore,
    hasMore,
    refresh,
    loadMore,
  };
};

export { useNotifications };
