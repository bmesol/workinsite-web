// GET /purchase/notifications — mirrors mobile DTOs/NotificationProps.ts exactly.
interface PurchaseNotification {
  id: number;
  createdOn: string;
  notificationType: string | null;
  title: string | null;
  body: string | null;
  siteId: number | null;
  taskId: number | null;
  recipientCount: number;
}

interface GetNotificationsParams {
  type?: string;
  taskId?: number;
  siteId?: number;
  from?: string;
  to?: string;
  pageSize?: number;
  page?: number;
}

export type { PurchaseNotification, GetNotificationsParams };
