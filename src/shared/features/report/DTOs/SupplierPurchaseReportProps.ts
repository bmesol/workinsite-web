// ── Actual API response types ─────────────────────────────────────────────────

// A single material line within a purchase/bill
export interface SupplierPurchaseMaterial {
  material: {
    id: number;
    name: string;
    hsnCode?: string;
    unit: {
      id: number;
      name: string;
      note?: string;
      isActive?: boolean;
    };
  };
  rate: string;
  receivedQuantity: string;
  materialAmount: string;
}

// A purchase/bill record nested under a site
export interface SupplierPurchaseRecord {
  billNumber: string;
  date: string;
  gst?: string;
  additionalCharges: number | string;
  discount: number | string;
  totalAmount: number | string;
  materials: SupplierPurchaseMaterial[];
}

// Site entry — includes purchases[] only when fetched with SiteId filter
export interface SupplierSiteInfo {
  id?: number;
  name?: string;
  // Legacy field names kept for any existing accessors
  siteId?: number;
  siteName?: string;
  billsCount?: number;
  totalAmount?: number | string;
  materialsCount?: number;
  purchases?: SupplierPurchaseRecord[];
}

export interface SupplierPurchaseReportItem {
  supplierId: number;
  supplierName: string;
  billsCount: number;
  sitesCount: number;
  totalAmount: string | number;
  sites: SupplierSiteInfo[];
  materials?: SupplierMaterialInfo[];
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

// ── Kept for export helpers / legacy code ─────────────────────────────────────

export interface SupplierBillInfo {
  billNumber: string;
  date: string;
  gst?: string;
}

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

// Row shape used by SupplierMaterialsTable (third screen)
export interface SupplierBillMaterialRow {
  key: string;
  billNumber: string;
  materialName: string;
  quantity: string | number;
  unit: string;
  rate: string | number;
  additionalCharges: string | number;
  discount: string | number;
  totalAmount: string | number;
}
