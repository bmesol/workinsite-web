import { useState, useCallback, useMemo } from 'react';
import { useSupplierTransactionReportService } from '../../service/SupplierTransactionReportService';
import { useSupplierService } from '@/shared/features/suppliers/service/SupplierService';
import { getWeekRangeHyphen as getWeekRange } from '@/shared/utils/formatters';
import { parseApiError } from '@/shared/utils/parseApiError';
import { activeUsersOnly } from '@/shared/helpers/UserStatusHelper';
import type { DateRange, DateRangeOption, SelectOption } from '../../DTOs/WorkerreportProps';
import type {
  SupplierTransactionReportItem,
  SupplierTransactionReportRow,
} from '../../DTOs/SupplierTransactionReportProps';

export type SortKey = 'date' | 'supplierName' | 'paymentMethod' | 'amount';
export type SortDir = 'asc' | 'desc';

const PAGE_SIZE = 50;

interface ValidationError {
  fromDate: string;
  toDate: string;
}

interface ReportFilters {
  SupplierId?: number;
  PaymentMethod?: string;
  FromDate: string;
  ToDate: string;
}

function toRow(item: SupplierTransactionReportItem): SupplierTransactionReportRow {
  return {
    id: item.id,
    date: item.date,
    supplierName: item.supplierName,
    paymentMethod: item.paymentMethod,
    amount: Number(item.amount) || 0,
  };
}

function sortRows(rows: SupplierTransactionReportRow[], key: SortKey, dir: SortDir): SupplierTransactionReportRow[] {
  return [...rows].sort((a, b) => {
    const av = key === 'amount' ? a.amount : a[key];
    const bv = key === 'amount' ? b.amount : b[key];
    const cmp = typeof av === 'string' ? av.localeCompare(bv as string) : (av as number) - (bv as number);
    return dir === 'asc' ? cmp : -cmp;
  });
}

export function useSupplierTransactionReport() {
  const service = useSupplierTransactionReportService();
  const supplierService = useSupplierService();

  const [rawItems, setRawItems] = useState<SupplierTransactionReportItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPaid, setTotalPaid] = useState(0);
  const [suppliersPaid, setSuppliersPaid] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [sortKey, setSortKey] = useState<SortKey>('amount');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const [supplier, setSupplier] = useState<SelectOption>({ label: '', value: '' });
  const [paymentMethod, setPaymentMethod] = useState('');
  const [dateRange, setDateRange] = useState<DateRange>(getWeekRange('currentWeek'));
  const [selectedOption, setSelectedOption] = useState<DateRangeOption>('currentWeek');
  const [appliedFilters, setAppliedFilters] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [errors, setErrors] = useState<ValidationError>({ fromDate: '', toDate: '' });

  const [supplierOptions, setSupplierOptions] = useState<{ id: number; name: string }[]>([]);
  const [activeFilters, setActiveFilters] = useState<ReportFilters | null>(null);

  const fetchReport = useCallback(async (filters: ReportFilters) => {
    setActiveFilters(filters);
    setLoading(true);
    setError(null);
    try {
      // This endpoint's pagination is 1-indexed (confirmed live: PageNumber 0 → a
      // negative-OFFSET SQL error) — unlike client-transaction-reports, which is 0-indexed.
      const res = await service.getSupplierTransactionReport({ ...filters, PageNumber: 1, PageSize: PAGE_SIZE });
      setRawItems(res.items);
      setTotalCount(res.totalCount);
      setTotalPaid(res.totalPaid);
      setSuppliersPaid(res.suppliersPaid);
      setPageNumber(res.pageNumber);
      setHasMore(res.totalPages > res.pageNumber);
    } catch (err) {
      setRawItems([]);
      setTotalCount(0);
      setTotalPaid(0);
      setSuppliersPaid(0);
      setHasMore(false);
      setError(parseApiError(err, 'Failed to load supplier transaction report'));
    } finally {
      setLoading(false);
      setHasSearched(true);
    }
  }, [service]);

  const fetchMore = useCallback(async () => {
    if (!activeFilters || !hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await service.getSupplierTransactionReport({
        ...activeFilters,
        PageNumber: pageNumber + 1,
        PageSize: PAGE_SIZE,
      });
      setRawItems((prev) => [...prev, ...res.items]);
      setPageNumber(res.pageNumber);
      setHasMore(res.totalPages > res.pageNumber);
    } catch {
      // keep already-loaded rows; the user can retry via the button again
    } finally {
      setLoadingMore(false);
    }
  }, [service, activeFilters, hasMore, loadingMore, pageNumber]);

  const fetchSuppliers = async (text: string) => {
    try {
      const res = await supplierService.getSuppliers(text);
      setSupplierOptions(activeUsersOnly<{ id: number; name: string }>(res ?? []).slice(0, 5));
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
    if (supplier.value) parts.push(supplier.label);
    if (paymentMethod) parts.push(paymentMethod.replace('_', ' '));
    parts.push(`${dateRange.from} – ${dateRange.to}`);
    setAppliedFilters(parts.join(', '));
    setFilterOpen(false);

    void fetchReport({
      SupplierId: supplier.value ? Number(supplier.value) : undefined,
      PaymentMethod: paymentMethod || undefined,
      FromDate: dateRange.from,
      ToDate: dateRange.to,
    });
  };

  const handleClearFilters = () => {
    const week = getWeekRange('currentWeek');
    setSupplier({ label: '', value: '' });
    setPaymentMethod('');
    setDateRange(week);
    setSelectedOption('currentWeek');
    setAppliedFilters('');
    setErrors({ fromDate: '', toDate: '' });
    setSortKey('amount');
    setSortDir('desc');
    void fetchReport({ FromDate: week.from, ToDate: week.to });
  };

  const handleSort = (key: SortKey) => {
    setSortDir((prev) => (sortKey === key ? (prev === 'asc' ? 'desc' : 'asc') : 'desc'));
    setSortKey(key);
  };

  const rows = useMemo(() => sortRows(rawItems.map(toRow), sortKey, sortDir), [rawItems, sortKey, sortDir]);

  const supplierSelectOptions = supplierOptions.map((s) => ({ label: s.name, value: String(s.id) }));

  return {
    rows,
    totalAmount: totalPaid,
    suppliersPaidCount: suppliersPaid,
    totalCount,
    resultCount: rows.length,
    hasMore,
    loading,
    loadingMore,
    hasSearched,
    error,
    sortKey,
    sortDir,
    handleSort,
    supplier,
    setSupplier,
    paymentMethod,
    setPaymentMethod,
    dateRange,
    setDateRange,
    selectedOption,
    appliedFilters,
    filterOpen,
    setFilterOpen,
    errors,
    supplierSelectOptions,
    fetchReport,
    fetchMore,
    fetchSuppliers,
    handleDateOptionChange,
    handleSearch,
    handleClearFilters,
  };
}
