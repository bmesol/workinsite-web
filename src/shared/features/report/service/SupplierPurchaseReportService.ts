import { useAPIHelper } from '@/shared/helpers/ApiHelper';
import { buildQueryParams } from '@/shared/utils/buildQueryParams';
import type { SupplierPurchaseReportParams, SupplierPurchaseReportResponse } from '../DTOs/SupplierPurchaseReportProps';

const useSupplierPurchaseReportService = () => {
  const baseUrl = import.meta.env.VITE_SITE_SERVICE_BASE_URL || '';
  const apiHelper = useAPIHelper(baseUrl, true);

  const getSupplierPurchaseReport = async (
    params: SupplierPurchaseReportParams,
  ): Promise<SupplierPurchaseReportResponse> => {
    const { data } = await apiHelper.get<SupplierPurchaseReportResponse>(`purchase-reports/suppliers?${buildQueryParams({
      SiteId: params.SiteId,
      SupplierId: params.SupplierId,
      FromDate: params.FromDate,
      ToDate: params.ToDate,
    })}`);
    return data;
  };

  return { getSupplierPurchaseReport };
};

export { useSupplierPurchaseReportService };
