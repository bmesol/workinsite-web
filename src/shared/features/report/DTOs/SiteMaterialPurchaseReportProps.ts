export interface SiteMaterialPurchaseReportItem {
  date: string;
  siteId: number;
  siteName: string;
  materialId: number;
  materialName: string;
  quantity: string | number;
  unit: string;
  totalAmount: string | number;
}

export interface SiteMaterialPurchaseReportResponse {
  totalFilteredAmount: number | string;
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  items: SiteMaterialPurchaseReportItem[];
}

export interface SiteMaterialPurchaseReportParams {
  SiteId?: number;
  MaterialId?: number;
  FromDate: string;
  ToDate: string;
  PageNumber?: number;
  PageSize?: number;
}
