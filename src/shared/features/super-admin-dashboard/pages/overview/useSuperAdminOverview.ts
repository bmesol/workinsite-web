import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useSuperAdminDashboardService } from "../../services/SuperAdminDashboardService";
import type {
  DashboardOverview,
  CompanyListResponse,
  CompanyListItem,
} from "../../DTOs/SuperAdminDashboard";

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

  const [month, setMonth] = useState("");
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

  // Always-current filter values so doToggle never reads stale state.
  const monthRef = useRef(month);
  const searchRef = useRef(search);
  const statusFilterRef = useRef(statusFilter);
  monthRef.current = month;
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
  const fetchOverview = useCallback(async (m: string) => {
    // Show skeleton only on the very first load; keep existing data visible
    // while refetching (e.g. after a month change or toggle).
    if (!overviewInitialized.current) setOverviewLoading(true);
    setOverviewError(null);
    try {
      const data = await serviceRef.current.getOverview({ month: m || undefined });
      if (isMounted.current) {
        setOverview(data);
        overviewInitialized.current = true;
      }
    } catch {
      if (isMounted.current)
        setOverviewError("Failed to load overview. Please try again.");
    } finally {
      if (isMounted.current) setOverviewLoading(false);
    }
  // serviceRef / isMounted / overviewInitialized are refs — intentionally
  // omitted from deps so this callback stays stable across renders.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fetchCompanies = useCallback(async (m: string, s: string, st: string) => {
    if (!companiesInitialized.current) setCompaniesLoading(true);
    setCompaniesError(null);
    try {
      const data = await serviceRef.current.getCompanies({
        month: m || undefined,
        search: s || undefined,
        status: st || undefined,
      });
      if (isMounted.current) {
        setCompanies(data);
        companiesInitialized.current = true;
      }
    } catch {
      if (isMounted.current)
        setCompaniesError("Failed to load companies. Please try again.");
    } finally {
      if (isMounted.current) setCompaniesLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Both callbacks are stable ([] deps), so this effect fires exactly once.
  useEffect(() => {
    fetchOverview("");
    fetchCompanies("", "", "");
  }, [fetchOverview, fetchCompanies]);

  const handleMonthChange = useCallback(
    (m: string) => {
      setMonth(m);
      fetchOverview(m);
      fetchCompanies(m, searchRef.current, statusFilterRef.current);
    },
    [fetchOverview, fetchCompanies],
  );

  const handleSearchChange = useCallback(
    (s: string) => {
      setSearch(s);
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
      searchDebounceRef.current = setTimeout(() => {
        fetchCompanies(monthRef.current, s, statusFilterRef.current);
      }, 350);
    },
    [fetchCompanies],
  );

  const handleStatusChange = useCallback(
    (st: string) => {
      setStatusFilter(st);
      fetchCompanies(monthRef.current, searchRef.current, st);
    },
    [fetchCompanies],
  );

  const doToggle = useCallback(
    async (tenantId: number, isActive: boolean) => {
      setTogglingId(tenantId);
      try {
        await serviceRef.current.toggleCompanyStatus(tenantId, isActive);
        await Promise.all([
          fetchOverview(monthRef.current),
          fetchCompanies(monthRef.current, searchRef.current, statusFilterRef.current),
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
    month,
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
    handleMonthChange,
    handleSearchChange,
    handleStatusChange,
    handleToggle,
    handleConfirmInactive,
    handleCancelConfirm,
    retryOverview: () => fetchOverview(monthRef.current),
    retryCompanies: () => fetchCompanies(monthRef.current, searchRef.current, statusFilterRef.current),
  };
};

export { useSuperAdminOverview };
