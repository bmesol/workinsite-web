import { useAPIHelper } from '@/shared/helpers/ApiHelper';
import { buildQueryParams } from '@/shared/utils/buildQueryParams';
import type {
  ClientTransactionReportParams,
  ClientTransactionReportResponse,
} from '../DTOs/ClientTransactionReportProps';

const useClientTransactionReportService = () => {
  const baseUrl = import.meta.env.VITE_SITE_SERVICE_BASE_URL || '';
  const apiHelper = useAPIHelper(baseUrl, true);

  const getClientTransactionReport = async (
    params: ClientTransactionReportParams,
  ): Promise<ClientTransactionReportResponse> => {
    // Unlike supplier-transaction-reports (which needs an ISO date), this endpoint
    // rejects ISO input ("2026-11-30" → Postgres 22008, a date that's clearly valid)
    // and accepts the app-wide dd-MM-yyyy format as-is.
    const { data } = await apiHelper.get<ClientTransactionReportResponse>(
      `client-transaction-reports?${buildQueryParams({
        ClientId: params.ClientId,
        SiteId: params.SiteId,
        PaymentMethod: params.PaymentMethod,
        FromDate: params.FromDate,
        ToDate: params.ToDate,
        PageNumber: params.PageNumber,
        PageSize: params.PageSize,
      })}`,
    );
    return {
      items: Array.isArray(data.items) ? data.items : [],
      totalCount: data.totalCount ?? data.items?.length ?? 0,
      pageNumber: data.pageNumber ?? params.PageNumber ?? 0,
      pageSize: data.pageSize ?? params.PageSize ?? data.items?.length ?? 0,
      totalPages: data.totalPages ?? 1,
      summary: data.summary ?? { totalTransactions: 0, totalAmount: 0, siteAllocations: 0 },
    };
  };

  return { getClientTransactionReport };
};

export { useClientTransactionReportService };
