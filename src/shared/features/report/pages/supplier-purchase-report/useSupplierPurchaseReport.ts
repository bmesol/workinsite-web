import { useState, useCallback, useMemo } from 'react';
import { useSupplierPurchaseReportService } from '../../service/SupplierPurchaseReportService';
import { useSiteService } from '@/shared/features/sites/service/SiteService';
import { useSupplierService } from '@/shared/features/suppliers/service/SupplierService';
import { getWeekRangeHyphen as getWeekRange } from '@/shared/utils/formatters';
import { activeUsersOnly } from '@/shared/helpers/UserStatusHelper';
import type { DateRange, DateRangeOption, SelectOption } from '../../DTOs/WorkerreportProps';
import type {
  SupplierPurchaseReportItem,
  SupplierSiteInfo,
  SupplierBillMaterialRow,
} from '../../DTOs/SupplierPurchaseReportProps';

interface ValidationError {
  fromDate: string;
  toDate: string;
}

export type DrillView = 'suppliers' | 'bills' | 'materials';

function resolveSiteName(s: SupplierSiteInfo): string {
  return s.name ?? s.siteName ?? '—';
}

export function useSupplierPurchaseReport() {
  const service = useSupplierPurchaseReportService();
  const siteService = useSiteService();
  const supplierService = useSupplierService();

  const defaultRange = getWeekRange('currentWeek');

  const [allItems, setAllItems] = useState<SupplierPurchaseReportItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const [selectedSupplierId, setSelectedSupplierId] = useState<number | null>(null);
  const [selectedSiteIndex, setSelectedSiteIndex] = useState<number | null>(null);

  const [billDetailRows, setBillDetailRows] = useState<SupplierBillMaterialRow[]>([]);
  const [billDetailLoading, setBillDetailLoading] = useState(false);

  const [site, setSite] = useState<SelectOption>({ label: '', value: '' });
  const [supplier, setSupplier] = useState<SelectOption>({ label: '', value: '' });
  const [dateRange, setDateRange] = useState<DateRange>(defaultRange);
  const [selectedOption, setSelectedOption] = useState<DateRangeOption>('currentWeek');
  const [appliedFilters, setAppliedFilters] = useState('');
  const [appliedDateRange, setAppliedDateRange] = useState<DateRange>(defaultRange);
  const [filterOpen, setFilterOpen] = useState(false);
  const [errors, setErrors] = useState<ValidationError>({ fromDate: '', toDate: '' });

  const [siteOptions, setSiteOptions] = useState<{ id: number; name: string }[]>([]);
  const [supplierOptions, setSupplierOptions] = useState<{ id: number; name: string }[]>([]);

  const fetchReport = useCallback(async (
    params: { SiteId?: number; SupplierId?: number; FromDate: string; ToDate: string },
  ) => {
    setAppliedDateRange({ from: params.FromDate, to: params.ToDate });
    setLoading(true);
    setSelectedSupplierId(null);
    setSelectedSiteIndex(null);
    setBillDetailRows([]);
    try {
      const res = await service.getSupplierPurchaseReport({
        SiteId: params.SiteId,
        SupplierId: params.SupplierId,
        FromDate: params.FromDate,
        ToDate: params.ToDate,
      });
      setAllItems(Array.isArray(res.items) ? res.items : []);
    } catch {
      setAllItems([]);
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

  const fetchSuppliers = async (text: string) => {
    try {
      const res = await supplierService.getSuppliers(text);
      setSupplierOptions(activeUsersOnly<{ id: number; name: string }>(res ?? []).slice(0, 5));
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
    if (supplier.value) parts.push(supplier.label);
    parts.push(`${dateRange.from} – ${dateRange.to}`);
    setAppliedFilters(parts.join(', '));
    setFilterOpen(false);

    void fetchReport({
      SiteId: site.value ? Number(site.value) : undefined,
      SupplierId: supplier.value ? Number(supplier.value) : undefined,
      FromDate: dateRange.from,
      ToDate: dateRange.to,
    });
  };

  const handleClearFilters = () => {
    const week = getWeekRange('currentWeek');
    setSite({ label: '', value: '' });
    setSupplier({ label: '', value: '' });
    setDateRange(week);
    setSelectedOption('currentWeek');
    setAppliedFilters('');
    setErrors({ fromDate: '', toDate: '' });
    setSelectedSupplierId(null);
    setSelectedSiteIndex(null);
    setBillDetailRows([]);
    void fetchReport({ FromDate: week.from, ToDate: week.to });
  };

  const selectedSupplier = useMemo(
    () => selectedSupplierId == null
      ? null
      : allItems.find((s) => s.supplierId === selectedSupplierId) ?? null,
    [selectedSupplierId, allItems],
  );

  const selectedSite = useMemo(() => {
    if (selectedSupplier == null || selectedSiteIndex == null) return null;
    return selectedSupplier.sites?.[selectedSiteIndex] ?? null;
  }, [selectedSupplier, selectedSiteIndex]);

  const selectedSiteName = useMemo(
    () => selectedSite ? resolveSiteName(selectedSite) : '',
    [selectedSite],
  );

  const currentView: DrillView =
    selectedSiteIndex != null ? 'materials'
    : selectedSupplierId != null ? 'bills'
    : 'suppliers';

  const viewSupplier = (supplierId: number) => {
    setSelectedSupplierId(supplierId);
    setSelectedSiteIndex(null);
    setBillDetailRows([]);
  };

  const viewBill = useCallback(async (siteIndex: number) => {
    setSelectedSiteIndex(siteIndex);

    const supplier = allItems.find((s) => s.supplierId === selectedSupplierId);
    if (!supplier) return;

    const site = supplier.sites?.[siteIndex];
    // Fall back to 0 so the service omits SiteId rather than blocking the call entirely
    const siteId = site?.id ?? site?.siteId ?? 0;

    setBillDetailLoading(true);
    setBillDetailRows([]);
    try {
      const rows = await service.getSupplierBillDetail(
        supplier.supplierId,
        siteId,
        appliedDateRange.from,
        appliedDateRange.to,
      );
      setBillDetailRows(rows);
    } catch {
      setBillDetailRows([]);
    } finally {
      setBillDetailLoading(false);
    }
  }, [allItems, selectedSupplierId, service, appliedDateRange]);

  const backToSuppliers = () => {
    setSelectedSupplierId(null);
    setSelectedSiteIndex(null);
    setBillDetailRows([]);
  };

  const backToBills = () => {
    setSelectedSiteIndex(null);
    setBillDetailRows([]);
  };

  const siteSelectOptions = siteOptions.map((s) => ({ label: s.name, value: String(s.id) }));
  const supplierSelectOptions = supplierOptions.map((s) => ({ label: s.name, value: String(s.id) }));

  return {
    allItems,
    loading,
    hasSearched,
    currentView,
    selectedSupplier,
    selectedSite,
    selectedSiteName,
    billDetailRows,
    billDetailLoading,
    viewSupplier,
    viewBill,
    backToSuppliers,
    backToBills,
    site,
    setSite,
    supplier,
    setSupplier,
    dateRange,
    setDateRange,
    selectedOption,
    appliedFilters,
    appliedDateRange,
    filterOpen,
    setFilterOpen,
    errors,
    siteSelectOptions,
    supplierSelectOptions,
    fetchReport,
    fetchSites,
    fetchSuppliers,
    handleDateOptionChange,
    handleSearch,
    handleClearFilters,
  };
}
