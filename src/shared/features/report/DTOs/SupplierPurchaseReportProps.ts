export interface SupplierBillInfo {
  billNumber: string;
  date: string;
  gst?: string;
}

// Material entry matching actual backend response
export interface SupplierMaterialInfo {
  material: {
    id: number;
    name: string;
    hsnCode?: string | null;
    unit: {
      id: number;
      name: string;
      isActive?: boolean;
      note?: string | null;
    };
  };
  totalQuantity: string | number;
  totalAmount: string | number;
  bills: SupplierBillInfo[];
}

// Site entry matching actual backend response
export interface SupplierSiteInfo {
  id?: number;
  name?: string;
  // Legacy field names kept for any existing accessors
  siteId?: number;
  siteName?: string;
  totalAmount?: number | string;
  materialsCount?: number;
}

export interface SupplierPurchaseReportItem {
  supplierId: number;
  supplierName: string;
  billsCount: number;
  sitesCount: number;
  totalAmount: string | number;
  sites: SupplierSiteInfo[];
  materials: SupplierMaterialInfo[];
}

export interface SupplierPurchaseReportResponse {
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  items: SupplierPurchaseReportItem[];
}

export interface SupplierPurchaseReportParams {
  SiteId?: number;
  SupplierId?: number;
  FromDate: string;
  ToDate: string;
}

// ── Legacy interfaces kept for the unused export helpers ─────────────────────

export interface SupplierBillMaterialItem {
  material: {
    id: number;
    name: string;
    unit: { id: number; name: string };
    hsnCode: string;
  };
  quantity: string | number;
  totalAmount: string | number;
}

export interface SupplierBillItem {
  id: number;
  billNumber: string | number;
  date: string;
  site: { id: number; name: string };
  totalAmount: string | number;
  purchaseMaterials: SupplierBillMaterialItem[];
}
