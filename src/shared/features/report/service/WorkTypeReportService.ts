import { useAPIHelper } from '@/shared/helpers/ApiHelper';
import { buildQueryParams } from '@/shared/utils/buildQueryParams';
import type { WorkTypeReportParams, WorkTypeReportResponse, WorkTypeReportItem } from '../DTOs/WorkTypeReportProps';

const useWorkTypeReportService = () => {
  const baseUrl = import.meta.env.VITE_WORKER_SERVICE_BASE_URL || '';
  const apiHelper = useAPIHelper(baseUrl, true);

  const getWorkTypeReport = async (
    params: WorkTypeReportParams,
  ): Promise<WorkTypeReportResponse> => {
    const { data } = await apiHelper.get<WorkTypeReportResponse | WorkTypeReportItem[]>(
      `work-type-reports?${buildQueryParams({
        SiteId: params.SiteId,
        WorkTypeId: params.WorkTypeId,
        FromDate: params.FromDate,
        ToDate: params.ToDate,
      })}`,
    );
    // Normalise: API may return a paged envelope or a plain array
    if (Array.isArray(data)) {
      return { items: data, totalCount: data.length };
    }
    const paged = data as WorkTypeReportResponse;
    return {
      items: Array.isArray(paged.items) ? paged.items : [],
      totalCount: paged.totalCount ?? paged.items?.length ?? 0,
    };
  };

  return { getWorkTypeReport };
};

export { useWorkTypeReportService };
