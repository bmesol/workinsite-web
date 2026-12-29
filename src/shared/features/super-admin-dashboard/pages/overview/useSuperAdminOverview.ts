import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useSuperAdminDashboardService } from "../../services/SuperAdminDashboardService";
import type {
  DashboardOverview,
  CompanyListResponse,
  CompanyListItem,
} from "../../DTOs/SuperAdminDashboard";

type DateFilter = { year?: number; month?: number; fromDate?: string; toDate?: string };

const useSuperAdminOverview = () => {
  /*
   * useSuperAdminDashboardService() → useAPIHelper() → useLoading() returns
   * new arrow functions every render, so `service` is a new object every
   * render. Storing it in a ref breaks the dep-chain that would otherwise
   * cause fetchOverview/fetchCompanies to change every render, which would
   * make the mount-effect fire in an infinite loop.
   */
  const service = useSuperAdminDashboardService();
  const serviceRef = useRef(service);
  serviceRef.current = service;

  const [filterYear, setFilterYear] = useState<number | null>(null);
  const [filterMonth, setFilterMonth] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [companies, setCompanies] = useState<CompanyListResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [companiesLoading, setCompaniesLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [companiesError, setCompaniesError] = useState<string | null>(null);

  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<CompanyListItem | null>(null);

  const isMounted = useRef(true);

  // Track whether first successful fetch has completed so we only show
  // loading skeletons on initial load, not on every refetch.
  const overviewInitialized = useRef(false);
  const companiesInitialized = useRef(false);

  // Always-current filter values so doToggle/debounce never reads stale state.
  const filterRef = useRef<DateFilter>({});
  const searchRef = useRef(search);
  const statusFilterRef = useRef(statusFilter);
  searchRef.current = search;
  statusFilterRef.current = statusFilter;

  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    };
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fetchOverview = useCallback(async (params: DateFilter) => {
    // Show skeleton only on the very first load; keep existing data visible
    // while refetching (e.g. after a filter change or toggle).
    if (!overviewInitialized.current) setOverviewLoading(true);
    setOverviewError(null);
    try {
      const data = await serviceRef.current.getOverview(params);
      if (isMounted.current) {
        setOverview(data);
        overviewInitialized.current = true;
      }
    } catch (err: unknown) {
      if (isMounted.current) {
        const msg = (err as { response?: { data?: { message?: string }[] } })?.response?.data?.[0]?.message;
        setOverviewError(msg || "Failed to load overview. Please try again.");
      }
    } finally {
      if (isMounted.current) setOverviewLoading(false);
    }
  // serviceRef / isMounted / overviewInitialized are refs — intentionally
  // omitted from deps so this callback stays stable across renders.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fetchCompanies = useCallback(async (params: DateFilter & { search?: string; status?: string }) => {
    if (!companiesInitialized.current) setCompaniesLoading(true);
    setCompaniesError(null);
    try {
      const data = await serviceRef.current.getCompanies(params);
      if (isMounted.current) {
        setCompanies(data);
        companiesInitialized.current = true;
      }
    } catch (err: unknown) {
      if (isMounted.current) {
        const msg = (err as { response?: { data?: { message?: string }[] } })?.response?.data?.[0]?.message;
        setCompaniesError(msg || "Failed to load companies. Please try again.");
      }
    } finally {
      if (isMounted.current) setCompaniesLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Both callbacks are stable ([] deps), so this effect fires exactly once.
  useEffect(() => {
    fetchOverview({});
    fetchCompanies({});
  }, [fetchOverview, fetchCompanies]);

  const handleSetAllTime = useCallback(() => {
    setFilterYear(null);
    setFilterMonth(null);
    filterRef.current = {};
    fetchOverview({});
    fetchCompanies({ search: searchRef.current || undefined, status: statusFilterRef.current || undefined });
  }, [fetchOverview, fetchCompanies]);

  const handleSelectMonth = useCallback((year: number, month: number) => {
    setFilterYear(year);
    setFilterMonth(month);
    filterRef.current = { year, month };
    fetchOverview({ year, month });
    fetchCompanies({ year, month, search: searchRef.current || undefined, status: statusFilterRef.current || undefined });
  }, [fetchOverview, fetchCompanies]);

  const handleApplyDateRange = useCallback((fromDate: string, toDate: string) => {
    setFilterYear(null);
    setFilterMonth(null);
    filterRef.current = { fromDate, toDate };
    fetchOverview({ fromDate, toDate });
    fetchCompanies({ fromDate, toDate, search: searchRef.current || undefined, status: statusFilterRef.current || undefined });
  }, [fetchOverview, fetchCompanies]);

  const handleSearchChange = useCallback(
    (s: string) => {
      setSearch(s);
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
      searchDebounceRef.current = setTimeout(() => {
        fetchCompanies({ ...filterRef.current, search: s || undefined, status: statusFilterRef.current || undefined });
      }, 350);
    },
    [fetchCompanies],
  );

  const handleStatusChange = useCallback(
    (st: string) => {
      setStatusFilter(st);
      fetchCompanies({ ...filterRef.current, search: searchRef.current || undefined, status: st || undefined });
    },
    [fetchCompanies],
  );

  const doToggle = useCallback(
    async (tenantId: number, isActive: boolean) => {
      setTogglingId(tenantId);
      try {
        await serviceRef.current.toggleCompanyStatus(tenantId, isActive);
        await Promise.all([
          fetchOverview(filterRef.current),
          fetchCompanies({ ...filterRef.current, search: searchRef.current || undefined, status: statusFilterRef.current || undefined }),
        ]);
      } catch (err: unknown) {
        const msg = (
          err as { response?: { data?: { message?: string }[] } }
        )?.response?.data?.[0]?.message;
        toast.error(msg || "Failed to update company status.");
      } finally {
        if (isMounted.current) setTogglingId(null);
      }
    },
    [fetchOverview, fetchCompanies],
  );

  const handleToggle = useCallback(
    (company: CompanyListItem) => {
      if (company.isActive) {
        setConfirmTarget(company);
      } else {
        void doToggle(company.tenantId, true);
      }
    },
    [doToggle],
  );

  const handleConfirmInactive = useCallback(() => {
    if (!confirmTarget) return;
    const tenantId = confirmTarget.tenantId;
    setConfirmTarget(null);
    void doToggle(tenantId, false);
  }, [confirmTarget, doToggle]);

  const handleCancelConfirm = useCallback(() => {
    setConfirmTarget(null);
  }, []);

  return {
    filterYear,
    filterMonth,
    search,
    statusFilter,
    overview,
    companies,
    overviewLoading,
    companiesLoading,
    overviewError,
    companiesError,
    togglingId,
    confirmTarget,
    handleSetAllTime,
    handleSelectMonth,
    handleApplyDateRange,
    handleSearchChange,
    handleStatusChange,
    handleToggle,
    handleConfirmInactive,
    handleCancelConfirm,
    retryOverview: () => fetchOverview(filterRef.current),
    retryCompanies: () => fetchCompanies({ ...filterRef.current, search: searchRef.current || undefined, status: statusFilterRef.current || undefined }),
  };
};

export { useSuperAdminOverview };
