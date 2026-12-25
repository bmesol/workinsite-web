import { useState, useMemo, useCallback } from 'react';
import { SITE_STATUS } from '@/shared/constants/appEnums';
import { getWeekRangeHyphen as getWeekRange, validateDates } from '@/shared/utils/formatters';
import { useWorkerReportService } from '../../service/WorkerReportService';
import { useSiteService } from '@/shared/features/sites/service/SiteService';
import { useWorkerService } from '@/shared/features/workers/service/WorkerService';
import { activeUsersOnly } from '@/shared/helpers/UserStatusHelper';
import type {
  WorkerReportSummaryItem,
  DateRange,
  DateRangeOption,
  SiteOption,
  WorkerOption,
  SelectOption,
} from '../../DTOs/WorkerreportProps';


const PAGE_SIZE = 10;

interface ValidationError {
  fromDate: string;
  toDate: string;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useWorkerReport() {
  const workerReportService = useWorkerReportService();
  const siteService         = useSiteService();
  const workerService       = useWorkerService();

  // list state
  const [reports, setReports]             = useState<WorkerReportSummaryItem[]>([]);
  const [totalAmount, setTotalAmount]     = useState(0);
  const [loading, setLoading]             = useState(false);
  const [pageNumber, setPageNumber]       = useState(1);
  const [hasMore, setHasMore]             = useState(false);
  const [paginationLoading, setPaginationLoading] = useState(false);

  // filter state
  const [site, setSite]     = useState<SelectOption>({ label: '', value: '' });
  const [worker, setWorker] = useState<SelectOption>({ label: '', value: '' });
  const [selectedOption, setSelectedOption] = useState<DateRangeOption>('currentWeek');
  const [dateRange, setDateRange]           = useState<DateRange>(getWeekRange('currentWeek'));
  const [appliedFilters, setAppliedFilters] = useState('');
  const [filterOpen, setFilterOpen]         = useState(false);

  // validation
  const [errors, setErrors] = useState<ValidationError>({ fromDate: '', toDate: '' });

  // dropdown options
  const [allSites, setAllSites]           = useState<SiteOption[]>([]);
  const [siteOptions, setSiteOptions]     = useState<SiteOption[]>([]);
  const [workerOptions, setWorkerOptions] = useState<WorkerOption[]>([]);


  const fetchReports = useCallback(async (reset = false, override?: Partial<{
    SiteId: number | undefined;
    WorkerId: number | undefined;
    FromDate: string;
    ToDate: string;
  }>) => {
    if (!reset && !hasMore) return;
    reset ? setLoading(true) : setPaginationLoading(true);

    try {
      const currentPage = reset ? 1 : pageNumber;
      const res = await workerReportService.getAttendanceReportSummary({
        SiteId:     override?.SiteId     ?? (site.value   ? Number(site.value)   : undefined),
        WorkerId:   override?.WorkerId   ?? (worker.value ? Number(worker.value) : undefined),
        FromDate:   override?.FromDate   ?? dateRange.from,
        ToDate:     override?.ToDate     ?? dateRange.to,
        PageNumber: currentPage,
        PageSize:   PAGE_SIZE,
      });

      const items = res.items ?? [];
      if (reset) {
        setReports(items);
        setPageNumber(2);
      } else {
        setReports(prev => [...prev, ...items]);
        setPageNumber(n => n + 1);
      }
      setTotalAmount(res.totalAmount ?? 0);
      setHasMore(res.totalPages > res.pageNumber);
    } catch {
    } finally {
      setLoading(false);
      setPaginationLoading(false);
    }
  }, [hasMore, pageNumber, site, worker, dateRange, workerReportService]);


  const fetchSites = async (text: string) => {
    let source = allSites;
    if (!source.length) {
      const sites = await siteService.getSites({ status: SITE_STATUS.WORKING });
      if (!sites) return;
      setAllSites(sites);
      source = sites;
    }
    const lower = text.toLowerCase();
    setSiteOptions(
      text ? source.filter(s => s.name.toLowerCase().includes(lower)) : source,
    );
  };

  const fetchWorkers = async (text: string) => {
    const res = await workerService.getWorkers(text ? { WorkerName: text } : {});
    setWorkerOptions(activeUsersOnly<WorkerOption>(res ?? []).slice(0, 5));
  };


  const handleDateOptionChange = (option: DateRangeOption) => {
    setSelectedOption(option);
    if (option !== 'custom') {
      setDateRange(getWeekRange(option));
    } else {
      setDateRange({ from: '', to: '' });
    }
  };

  const handleSearch = () => {
    const err = validateDates(dateRange.from, dateRange.to);
    setErrors(err);
    if (err.fromDate || err.toDate) return;

    const filterText = [site.label, worker.label, dateRange.from, dateRange.to]
      .filter(Boolean).join(', ');
    setAppliedFilters(filterText);
    setFilterOpen(false);
    fetchReports(true);
  };

  const handleClearFilters = () => {
    const week = getWeekRange('currentWeek');
    setSite({ label: '', value: '' });
    setWorker({ label: '', value: '' });
    setDateRange(week);
    setSelectedOption('currentWeek');
    setAppliedFilters('');
    setErrors({ fromDate: '', toDate: '' });
    fetchReports(true, {
      SiteId: undefined, WorkerId: undefined,
      FromDate: week.from, ToDate: week.to,
    });
  };

  const restoreView = useCallback(async (params: {
    fromDate: string;
    toDate: string;
    siteId?: string;
    siteLabel?: string;
    workerId?: string;
    workerLabel?: string;
    appliedFilters?: string;
  }) => {
    const restoredSite   = { label: params.siteLabel   ?? '', value: params.siteId   ?? '' };
    const restoredWorker = { label: params.workerLabel ?? '', value: params.workerId ?? '' };
    setSite(restoredSite);
    setWorker(restoredWorker);
    setDateRange({ from: params.fromDate, to: params.toDate });
    setAppliedFilters(params.appliedFilters ?? '');

    setLoading(true);
    try {
      const res = await workerReportService.getAttendanceReportSummary({
        SiteId:     params.siteId   ? Number(params.siteId)   : undefined,
        WorkerId:   params.workerId ? Number(params.workerId) : undefined,
        FromDate:   params.fromDate,
        ToDate:     params.toDate,
        PageNumber: 1,
        PageSize:   PAGE_SIZE,
      });
      const items = res.items ?? [];
      setReports(items);
      setPageNumber(2);
      setTotalAmount(res.totalAmount ?? 0);
      setHasMore(res.totalPages > res.pageNumber);
    } catch {
    } finally {
      setLoading(false);
    }
  }, [workerReportService]);

  // computed
  const totalWorkers = reports.length;

  const siteSelectOptions   = useMemo(() =>
    siteOptions.map(s => ({ label: s.name, value: String(s.id) })), [siteOptions]);

  const workerSelectOptions = useMemo(() =>
    workerOptions.map(w => ({
      label: `${w.name} [${w.workerCategory.name}]`,
      value: String(w.id),
    })), [workerOptions]);

  return {
    // data
    reports, totalAmount, totalWorkers, loading, paginationLoading, hasMore,
    // filters
    site, setSite,
    worker, setWorker,
    dateRange, setDateRange,
    selectedOption,
    appliedFilters,
    filterOpen, setFilterOpen,
    errors,
    siteSelectOptions,
    workerSelectOptions,
    // handlers
    fetchReports,
    fetchSites,
    fetchWorkers,
    handleDateOptionChange,
    handleSearch,
    handleClearFilters,
    restoreView,
  };
}