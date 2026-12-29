import { useAPIHelper } from "@/shared/helpers/ApiHelper";
import { buildQueryParams } from "@/shared/utils/buildQueryParams";
import type {
  DashboardOverview,
  CompanyListResponse,
  CompanyDetail,
  ToggleStatusResponse,
} from "../DTOs/SuperAdminDashboard";

// Backend rejects yyyy-MM format; it requires a full date — send the first of that month.
// Swagger incorrectly suggests yyyy-MM is accepted; use yyyy-MM-01 instead.
const toApiMonth = (month?: string) => (month ? `${month}-01` : undefined);

const useSuperAdminDashboardService = () => {
  const baseUrl = import.meta.env.VITE_SUPERADMIN_SERVICE_BASE_URL || "";
  const apiHelper = useAPIHelper(baseUrl, true);

  const getOverview = async (params: { month?: string; from?: string; to?: string } = {}) => {
    const { data } = await apiHelper.get<DashboardOverview>(
      `superadmin/v1/dashboard/overview?${buildQueryParams({ month: toApiMonth(params.month) })}`,
    );
    return data;
  };

  const getCompanies = async (
    params: { month?: string; search?: string; status?: string; from?: string; to?: string } = {},
  ) => {
    // status: "active" | "inactive" — confirm with backend team
    const { data } = await apiHelper.get<CompanyListResponse>(
      `superadmin/v1/dashboard/companies?${buildQueryParams({
        month: toApiMonth(params.month),
        search: params.search,
        status: params.status,
      })}`,
    );
    return data;
  };

  const getCompanyDetail = async (tenantId: number, params: { month?: string; from?: string; to?: string } = {}) => {
    const { data } = await apiHelper.get<CompanyDetail>(
      `superadmin/v1/dashboard/companies/${tenantId}?${buildQueryParams({ month: toApiMonth(params.month) })}`,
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
