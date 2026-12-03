// Comes back from the API as the raw PaymentMethodTypes enum integer (1-4),
// not a string — unlike supplier-transaction-reports, where this field is a
// genuine string server-side. Map it to the app's PaymentMethodEnum string
// values before display (see paymentMethodFromApi in useClientTransactionReport.ts).
export interface ClientTransactionReportItem {
  transactionId: number;
  transactionDate: string;
  clientName: string;
  siteName: string;
  paymentMethod: number;
  amount: number;
}

export interface ClientTransactionReportSummary {
  totalTransactions: number;
  totalAmount: number;
  siteAllocations: number;
}

export interface ClientTransactionReportResponse {
  items: ClientTransactionReportItem[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  summary: ClientTransactionReportSummary;
}

export interface ClientTransactionReportParams {
  ClientId?: number;
  SiteId?: number;
  PaymentMethod?: string;
  FromDate: string;
  ToDate: string;
  PageNumber?: number;
  PageSize?: number;
}

// One allocation row (a transaction split across several sites produces
// several rows sharing the same transactionId).
export interface ClientTransactionReportRow {
  transactionId: number;
  date: string;
  clientName: string;
  siteName: string;
  paymentMethod: string;
  amount: number;
}

// Rows grouped back into one entry per transaction, for the HTML's
// rowspan-style display (client/date/method shown once per transaction,
// one line per site allocation under it).
export interface ClientTransactionGroup {
  transactionId: number;
  date: string;
  clientName: string;
  paymentMethod: string;
  allocations: { siteName: string; amount: number }[];
}
