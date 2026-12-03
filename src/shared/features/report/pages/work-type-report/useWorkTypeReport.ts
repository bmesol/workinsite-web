import { useState, useCallback, useMemo } from 'react';
import { useWorkTypeReportService } from '../../service/WorkTypeReportService';
import { useSiteService } from '@/shared/features/sites/service/SiteService';
import { useWorkTypeService } from '@/shared/features/workers/service/WorkerTypeService';
import { getWeekRangeHyphen as getWeekRange } from '@/shared/utils/formatters';
import type { DateRange, DateRangeOption, SelectOption } from '../../DTOs/WorkerreportProps';
import type { WorkTypeReportItem, WorkTypeReportRow } from '../../DTOs/WorkTypeReportProps';

export type SortKey = 'workTypeName' | 'totalQuantity' | 'unit' | 'rate' | 'totalAmount';
export type SortDir = 'asc' | 'desc';

interface ValidationError {
  fromDate: string;
  toDate: string;
}

function toRow(item: WorkTypeReportItem): WorkTypeReportRow {
  const qty = Number(item.totalQuantity) || 0;
  const amount = Number(item.totalAmount) || 0;
  const rate = item.averageRate != null
    ? Number(item.averageRate)
    : qty > 0 ? amount / qty : 0;
  return {
    workTypeId: item.workType.id,
    workTypeName: item.workType.name,
    unit: item.workType.unit?.name ?? '',
    totalQuantity: qty,
    totalAmount: amount,
    rate,
  };
}

function sortRows(rows: WorkTypeReportRow[], key: SortKey, dir: SortDir): WorkTypeReportRow[] {
  return [...rows].sort((a, b) => {
    const av = a[key];
    const bv = b[key];
    const cmp = typeof av === 'string' ? av.localeCompare(bv as string) : (av as number) - (bv as number);
    return dir === 'asc' ? cmp : -cmp;
  });
}

export function useWorkTypeReport() {
  const service = useWorkTypeReportService();
  const siteService = useSiteService();
  const workTypeService = useWorkTypeService();

  const [rawItems, setRawItems] = useState<WorkTypeReportItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const [sortKey, setSortKey] = useState<SortKey>('workTypeName');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const [site, setSite] = useState<SelectOption>({ label: '', value: '' });
  const [workType, setWorkType] = useState<SelectOption>({ label: '', value: '' });
  const [dateRange, setDateRange] = useState<DateRange>(getWeekRange('currentWeek'));
  const [selectedOption, setSelectedOption] = useState<DateRangeOption>('currentWeek');
  const [appliedFilters, setAppliedFilters] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [errors, setErrors] = useState<ValidationError>({ fromDate: '', toDate: '' });

  const [siteOptions, setSiteOptions] = useState<{ id: number; name: string }[]>([]);
  const [workTypeOptions, setWorkTypeOptions] = useState<{ id: number; name: string }[]>([]);

  const fetchReport = useCallback(async (
    params: { SiteId?: number; WorkTypeId?: number; FromDate: string; ToDate: string },
  ) => {
    setLoading(true);
    try {
      const res = await service.getWorkTypeReport({
        SiteId: params.SiteId,
        WorkTypeId: params.WorkTypeId,
        FromDate: params.FromDate,
        ToDate: params.ToDate,
      });
      setRawItems(Array.isArray(res.items) ? res.items : []);
      setTotalCount(res.totalCount);
    } catch {
      setRawItems([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
      setHasSearched(true);
    }
  }, [service]);

  const fetchSites = async (text: string) => {
    try {
      const res = await siteService.getSites({ searchString: text });
      setSiteOptions((res ?? []).slice(0, 5));
    } catch { /* silent */ }
  };

  const fetchWorkTypes = async (text: string) => {
    try {
      const res = await workTypeService.getWorkTypes(text);
      setWorkTypeOptions((res ?? []).slice(0, 10));
    } catch { /* silent */ }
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
    const err: ValidationError = { fromDate: '', toDate: '' };
    if (!dateRange.from) err.fromDate = 'From Date is required';
    if (!dateRange.to) err.toDate = 'To Date is required';
    setErrors(err);
    if (err.fromDate || err.toDate) return;

    const parts: string[] = [];
    if (site.value) parts.push(site.label);
    if (workType.value) parts.push(workType.label);
    parts.push(`${dateRange.from} – ${dateRange.to}`);
    setAppliedFilters(parts.join(', '));
    setFilterOpen(false);

    void fetchReport({
      SiteId: site.value ? Number(site.value) : undefined,
      WorkTypeId: workType.value ? Number(workType.value) : undefined,
      FromDate: dateRange.from,
      ToDate: dateRange.to,
    });
  };

  const handleClearFilters = () => {
    const week = getWeekRange('currentWeek');
    setSite({ label: '', value: '' });
    setWorkType({ label: '', value: '' });
    setDateRange(week);
    setSelectedOption('currentWeek');
    setAppliedFilters('');
    setErrors({ fromDate: '', toDate: '' });
    setSortKey('workTypeName');
    setSortDir('asc');
    void fetchReport({ FromDate: week.from, ToDate: week.to });
  };

  const handleSort = (key: SortKey) => {
    setSortDir((prev) => (sortKey === key ? (prev === 'asc' ? 'desc' : 'asc') : 'asc'));
    setSortKey(key);
  };

  const rows = useMemo(() => sortRows(rawItems.map(toRow), sortKey, sortDir), [rawItems, sortKey, sortDir]);

  const grandTotal = useMemo(() => rows.reduce((sum, r) => sum + r.totalAmount, 0), [rows]);

  const siteSelectOptions = siteOptions.map((s) => ({ label: s.name, value: String(s.id) }));
  const workTypeSelectOptions = workTypeOptions.map((w) => ({ label: w.name, value: String(w.id) }));

  return {
    rows,
    grandTotal,
    totalCount,
    resultCount: rows.length,
    loading,
    hasSearched,
    sortKey,
    sortDir,
    handleSort,
    site,
    setSite,
    workType,
    setWorkType,
    dateRange,
    setDateRange,
    selectedOption,
    appliedFilters,
    filterOpen,
    setFilterOpen,
    errors,
    siteSelectOptions,
    workTypeSelectOptions,
    fetchReport,
    fetchSites,
    fetchWorkTypes,
    handleDateOptionChange,
    handleSearch,
    handleClearFilters,
  };
}
