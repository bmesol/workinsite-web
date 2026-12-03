import { useAPIHelper } from '@/shared/helpers/ApiHelper';
import { buildQueryParams } from '@/shared/utils/buildQueryParams';
import { toInputDate } from '@/shared/utils/formatters';
import type {
  SupplierTransactionReportParams,
  SupplierTransactionReportResponse,
} from '../DTOs/SupplierTransactionReportProps';

const useSupplierTransactionReportService = () => {
  const baseUrl = import.meta.env.VITE_SITE_SERVICE_BASE_URL || '';
  const apiHelper = useAPIHelper(baseUrl, true);

  const getSupplierTransactionReport = async (
    params: SupplierTransactionReportParams,
  ): Promise<SupplierTransactionReportResponse> => {
    // This endpoint parses FromDate/ToDate as an ISO SQL date server-side,
    // unlike most other reports which accept dd-MM-yyyy — convert at the boundary
    // so the rest of the feature can keep using the app-wide dd-MM-yyyy convention.
    const { data } = await apiHelper.get<SupplierTransactionReportResponse>(
      `supplier-transaction-reports?${buildQueryParams({
        SupplierId: params.SupplierId,
        PaymentMethod: params.PaymentMethod,
        FromDate: toInputDate(params.FromDate),
        ToDate: toInputDate(params.ToDate),
        PageNumber: params.PageNumber,
        PageSize: params.PageSize,
      })}`,
    );
    return {
      items: Array.isArray(data.items) ? data.items : [],
      totalCount: data.totalCount ?? data.items?.length ?? 0,
      pageNumber: data.pageNumber ?? params.PageNumber ?? 1,
      pageSize: data.pageSize ?? params.PageSize ?? data.items?.length ?? 0,
      totalPages: data.totalPages ?? 1,
      totalPaid: data.totalPaid ?? 0,
      suppliersPaid: data.suppliersPaid ?? 0,
    };
  };

  return { getSupplierTransactionReport };
};

export { useSupplierTransactionReportService };
