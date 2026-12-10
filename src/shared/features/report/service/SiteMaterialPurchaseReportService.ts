import { useAPIHelper } from '@/shared/helpers/ApiHelper';
import { buildQueryParams } from '@/shared/utils/buildQueryParams';
import type {
  SiteMaterialPurchaseReportParams,
  SiteMaterialPurchaseReportResponse,
} from '../DTOs/SiteMaterialPurchaseReportProps';

const useSiteMaterialPurchaseReportService = () => {
  const baseUrl = import.meta.env.VITE_SITE_SERVICE_BASE_URL || '';
  const apiHelper = useAPIHelper(baseUrl, true);

  const getSiteMaterialPurchaseReport = async (
    params: SiteMaterialPurchaseReportParams,
  ): Promise<SiteMaterialPurchaseReportResponse> => {
    const { data } = await apiHelper.get<SiteMaterialPurchaseReportResponse>(
      `purchase-reports/sites?${buildQueryParams({
        SiteId: params.SiteId,
        MaterialId: params.MaterialId,
        FromDate: params.FromDate,
        ToDate: params.ToDate,
        PageNumber: params.PageNumber,
        PageSize: params.PageSize,
      })}`,
    );
    return data;
  };

  return { getSiteMaterialPurchaseReport };
};

export { useSiteMaterialPurchaseReportService };
