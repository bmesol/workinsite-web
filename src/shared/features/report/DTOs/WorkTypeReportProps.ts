export interface WorkTypeReportItem {
  workType: {
    id: number;
    name: string;
    unit: {
      id: number;
      name: string;
      isActive?: boolean;
      note?: string | null;
    };
  };
  totalQuantity: string | number;
  totalAmount: string | number;
  averageRate?: string | number;
}

export interface WorkTypeReportResponse {
  items: WorkTypeReportItem[];
  totalCount: number;
  pageNumber?: number;
  pageSize?: number;
  totalPages?: number;
}

export interface WorkTypeReportParams {
  SiteId?: number;
  WorkTypeId?: number;
  FromDate: string;
  ToDate: string;
}

// Processed row used for display and export
export interface WorkTypeReportRow {
  workTypeId: number;
  workTypeName: string;
  unit: string;
  totalQuantity: number;
  totalAmount: number;
  rate: number;
}
