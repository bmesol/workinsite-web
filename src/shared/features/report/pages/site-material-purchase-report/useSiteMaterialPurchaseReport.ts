import { useState, useCallback, useMemo } from 'react';
import { useSiteMaterialPurchaseReportService } from '../../service/SiteMaterialPurchaseReportService';
import { useSiteService } from '@/shared/features/sites/service/SiteService';
import { useMaterialService } from '@/shared/features/materials/service/MaterialService';
import { getWeekRangeHyphen as getWeekRange } from '@/shared/utils/formatters';
import type { DateRange, DateRangeOption, SelectOption } from '../../DTOs/WorkerreportProps';
import type {
  SiteMaterialPurchaseReportItem,
  SiteMaterialPurchaseReportResponse,
} from '../../DTOs/SiteMaterialPurchaseReportProps';

const PAGE_SIZE = 20;

interface ValidationError {
  fromDate: string;
  toDate: string;
}

export function useSiteMaterialPurchaseReport() {
  const service = useSiteMaterialPurchaseReportService();
  const siteService = useSiteService();
  const materialService = useMaterialService();

  const defaultRange = getWeekRange('currentWeek');

  const [items, setItems] = useState<SiteMaterialPurchaseReportItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalFilteredAmount, setTotalFilteredAmount] = useState<number | string>(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [site, setSite] = useState<SelectOption>({ label: '', value: '' });
  const [material, setMaterial] = useState<SelectOption>({ label: '', value: '' });
  const [dateRange, setDateRange] = useState<DateRange>(defaultRange);
  const [selectedOption, setSelectedOption] = useState<DateRangeOption>('currentWeek');
  const [appliedFilters, setAppliedFilters] = useState('');
  const [appliedDateRange, setAppliedDateRange] = useState<DateRange>(defaultRange);
  const [appliedSiteId, setAppliedSiteId] = useState<number | undefined>(undefined);
  const [appliedMaterialId, setAppliedMaterialId] = useState<number | undefined>(undefined);
  const [filterOpen, setFilterOpen] = useState(false);
  const [errors, setErrors] = useState<ValidationError>({ fromDate: '', toDate: '' });

  const [siteOptions, setSiteOptions] = useState<{ id: number; name: string }[]>([]);
  const [materialOptions, setMaterialOptions] = useState<{ id: number; name: string }[]>([]);

  const fetchReport = useCallback(async (params: {
    SiteId?: number;
    MaterialId?: number;
    FromDate: string;
    ToDate: string;
    PageNumber?: number;
  }) => {
    setLoading(true);
    setError(null);
    setAppliedDateRange({ from: params.FromDate, to: params.ToDate });
    setAppliedSiteId(params.SiteId);
    setAppliedMaterialId(params.MaterialId);
    const page = params.PageNumber ?? 1;
    setCurrentPage(page);

    try {
      const res: SiteMaterialPurchaseReportResponse = await service.getSiteMaterialPurchaseReport({
        SiteId: params.SiteId,
        MaterialId: params.MaterialId,
        FromDate: params.FromDate,
        ToDate: params.ToDate,
        PageNumber: page,
        PageSize: PAGE_SIZE,
      });
      setItems(Array.isArray(res.items) ? res.items : []);
      setTotalCount(res.totalCount ?? 0);
      setTotalPages(res.totalPages ?? 1);
      setTotalFilteredAmount(res.totalFilteredAmount ?? 0);
    } catch {
      setItems([]);
      setTotalCount(0);
      setTotalPages(1);
      setTotalFilteredAmount(0);
      setError('Failed to load report. Please try again.');
    } finally {
      setLoading(false);
      setHasSearched(true);
    }
  }, [service]);

  const fetchSites = async (text: string) => {
    try {
      const res = await siteService.getSites({ searchString: text });
      setSiteOptions((res ?? []).slice(0, 5));
    } catch {
      // silent
    }
  };

  const fetchMaterials = async (text: string) => {
    try {
      const res = await materialService.getMaterials(text);
      setMaterialOptions((res ?? []).slice(0, 5));
    } catch {
      // silent
    }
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
    if (material.value) parts.push(material.label);
    parts.push(`${dateRange.from} – ${dateRange.to}`);
    setAppliedFilters(parts.join(', '));
    setFilterOpen(false);

    void fetchReport({
      SiteId: site.value ? Number(site.value) : undefined,
      MaterialId: material.value ? Number(material.value) : undefined,
      FromDate: dateRange.from,
      ToDate: dateRange.to,
      PageNumber: 1,
    });
  };

  const handleClearFilters = () => {
    const week = getWeekRange('currentWeek');
    setSite({ label: '', value: '' });
    setMaterial({ label: '', value: '' });
    setDateRange(week);
    setSelectedOption('currentWeek');
    setAppliedFilters('');
    setErrors({ fromDate: '', toDate: '' });
    void fetchReport({ FromDate: week.from, ToDate: week.to, PageNumber: 1 });
  };

  const goToPage = (page: number) => {
    void fetchReport({
      SiteId: appliedSiteId,
      MaterialId: appliedMaterialId,
      FromDate: appliedDateRange.from,
      ToDate: appliedDateRange.to,
      PageNumber: page,
    });
  };

  const fetchAllForExport = useCallback(async (): Promise<SiteMaterialPurchaseReportItem[]> => {
    const res = await service.getSiteMaterialPurchaseReport({
      SiteId: appliedSiteId,
      MaterialId: appliedMaterialId,
      FromDate: appliedDateRange.from,
      ToDate: appliedDateRange.to,
      PageNumber: 1,
      PageSize: 10000,
    });
    return Array.isArray(res.items) ? res.items : [];
  }, [service, appliedSiteId, appliedMaterialId, appliedDateRange]);

  const uniqueSiteCount = useMemo(
    () => new Set(items.map((item) => item.siteId)).size,
    [items],
  );

  const siteSelectOptions = siteOptions.map((s) => ({ label: s.name, value: String(s.id) }));
  const materialSelectOptions = materialOptions.map((m) => ({ label: m.name, value: String(m.id) }));

  return {
    items,
    totalCount,
    totalPages,
    totalFilteredAmount,
    currentPage,
    pageSize: PAGE_SIZE,
    uniqueSiteCount,
    loading,
    hasSearched,
    error,
    site,
    setSite,
    material,
    setMaterial,
    dateRange,
    setDateRange,
    selectedOption,
    appliedFilters,
    appliedDateRange,
    filterOpen,
    setFilterOpen,
    errors,
    siteSelectOptions,
    materialSelectOptions,
    fetchReport,
    fetchAllForExport,
    fetchSites,
    fetchMaterials,
    handleDateOptionChange,
    handleSearch,
    handleClearFilters,
    goToPage,
  };
}
