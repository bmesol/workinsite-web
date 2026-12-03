export interface SupplierTransactionReportItem {
  id: number;
  date: string;
  supplierName: string;
  paymentMethod: string;
  amount: number;
}

export interface SupplierTransactionReportResponse {
  items: SupplierTransactionReportItem[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  totalPaid: number;
  suppliersPaid: number;
}

export interface SupplierTransactionReportParams {
  SupplierId?: number;
  PaymentMethod?: string;
  FromDate: string;
  ToDate: string;
  PageNumber?: number;
  PageSize?: number;
}

// Processed row used for display, sorting and export
export interface SupplierTransactionReportRow {
  id: number;
  date: string;
  supplierName: string;
  paymentMethod: string;
  amount: number;
}
