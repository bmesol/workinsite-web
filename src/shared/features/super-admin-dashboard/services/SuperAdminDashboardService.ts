import { useAPIHelper } from "@/shared/helpers/ApiHelper";
import { buildQueryParams } from "@/shared/utils/buildQueryParams";
import type {
  DashboardOverview,
  CompanyListResponse,
  CompanyDetail,
  ToggleStatusResponse,
} from "../DTOs/SuperAdminDashboard";

type DateFilter = { year?: number; month?: number; fromDate?: string; toDate?: string };


const useSuperAdminDashboardService = () => {
  const baseUrl = import.meta.env.VITE_SUPERADMIN_SERVICE_BASE_URL || "";
  const apiHelper = useAPIHelper(baseUrl, true);

  const getOverview = async (params: DateFilter = {}) => {
    const { data } = await apiHelper.get<DashboardOverview>(
      `superadmin/v1/dashboard/overview?${buildQueryParams({
        Year: params.year,
        Month: params.month,
        FromDate: params.fromDate,
        ToDate: params.toDate,
      })}`,
    );
    return data;
  };

  const getCompanies = async (
    params: DateFilter & { search?: string; status?: string } = {},
  ) => {
    const { data } = await apiHelper.get<CompanyListResponse>(
      `superadmin/v1/dashboard/companies?${buildQueryParams({
        Search: params.search || undefined,
        Status: params.status || undefined,
        Year: params.year,
        Month: params.month,
        FromDate: params.fromDate,
        ToDate: params.toDate,
      })}`,
    );
    return data;
  };

  const getCompanyDetail = async (tenantId: number) => {
    const { data } = await apiHelper.get<CompanyDetail>(
      `superadmin/v1/dashboard/companies/${tenantId}`,
    );
    return data;
  };

  const toggleCompanyStatus = async (tenantId: number, isActive: boolean) => {
    const { data } = await apiHelper.patch<ToggleStatusResponse>(
      `superadmin/v1/dashboard/companies/${tenantId}/status`,
      { isActive },
    );
    return data;
  };

  return { getOverview, getCompanies, getCompanyDetail, toggleCompanyStatus };
};

export { useSuperAdminDashboardService };
