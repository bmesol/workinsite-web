import { useState, useCallback, useMemo } from 'react';
import { useClientTransactionReportService } from '../../service/ClientTransactionReportService';
import { useClientService } from '@/shared/features/clients/service/ClientService';
import { useSiteService } from '@/shared/features/sites/service/SiteService';
import { getWeekRangeHyphen as getWeekRange } from '@/shared/utils/formatters';
import { parseApiError } from '@/shared/utils/parseApiError';
import { PaymentMethodEnum } from '@/shared/features/transaction/DTOs/ClientTransaction';
import type { DateRange, DateRangeOption, SelectOption } from '../../DTOs/WorkerreportProps';
import type {
  ClientTransactionReportItem,
  ClientTransactionGroup,
} from '../../DTOs/ClientTransactionReportProps';

export type SortKey = 'clientName' | 'paymentMethod';
export type SortDir = 'asc' | 'desc';

const PAGE_SIZE = 50;

// Maps the API's raw PaymentMethodTypes enum integer to the app's string enum,
// using the same declaration order as PaymentMethodEnum / PaymentMethodSelector
// everywhere else (Cash, Cheque, Bank_Transfer, UPI → 1, 2, 3, 4).
const PAYMENT_METHOD_BY_CODE: Record<number, string> = {
  1: PaymentMethodEnum.CASH,
  2: PaymentMethodEnum.CHEQUE,
  3: PaymentMethodEnum.BANK_TRANSFER,
  4: PaymentMethodEnum.UPI,
};

function paymentMethodFromApi(code: number): string {
  return PAYMENT_METHOD_BY_CODE[code] ?? String(code);
}

interface ValidationError {
  fromDate: string;
  toDate: string;
}

interface ReportFilters {
  ClientId?: number;
  SiteId?: number;
  PaymentMethod?: string;
  FromDate: string;
  ToDate: string;
}

// Groups flat allocation rows back into one entry per transaction, preserving
// first-seen order, so a transaction split across sites renders as one row
// group (rowspan) instead of several unrelated-looking rows.
function groupByTransaction(items: ClientTransactionReportItem[]): ClientTransactionGroup[] {
  const order: number[] = [];
  const map = new Map<number, ClientTransactionGroup>();
  items.forEach((item) => {
    let group = map.get(item.transactionId);
    if (!group) {
      group = {
        transactionId: item.transactionId,
        date: item.transactionDate,
        clientName: item.clientName,
        paymentMethod: paymentMethodFromApi(item.paymentMethod),
        allocations: [],
      };
      map.set(item.transactionId, group);
      order.push(item.transactionId);
    }
    group.allocations.push({ siteName: item.siteName, amount: Number(item.amount) || 0 });
  });
  return order.map((id) => map.get(id)!);
}

function sortGroups(groups: ClientTransactionGroup[], key: SortKey, dir: SortDir): ClientTransactionGroup[] {
  return [...groups].sort((a, b) => {
    const cmp = a[key].localeCompare(b[key]);
    return dir === 'asc' ? cmp : -cmp;
  });
}

export function useClientTransactionReport() {
  const service = useClientTransactionReportService();
  const clientService = useClientService();
  const siteService = useSiteService();

  const [rawItems, setRawItems] = useState<ClientTransactionReportItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);
  const [totalTransactions, setTotalTransactions] = useState(0);
  const [siteAllocations, setSiteAllocations] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [sortKey, setSortKey] = useState<SortKey>('clientName');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const [client, setClient] = useState<SelectOption>({ label: '', value: '' });
  const [site, setSite] = useState<SelectOption>({ label: '', value: '' });
  const [paymentMethod, setPaymentMethod] = useState('');
  const [dateRange, setDateRange] = useState<DateRange>(getWeekRange('currentWeek'));
  const [selectedOption, setSelectedOption] = useState<DateRangeOption>('currentWeek');
  const [appliedFilters, setAppliedFilters] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [errors, setErrors] = useState<ValidationError>({ fromDate: '', toDate: '' });

  const [clientOptions, setClientOptions] = useState<{ id: number; name: string }[]>([]);
  const [siteOptions, setSiteOptions] = useState<{ id: number; name: string }[]>([]);
  const [activeFilters, setActiveFilters] = useState<ReportFilters | null>(null);

  const fetchReport = useCallback(async (filters: ReportFilters) => {
    setActiveFilters(filters);
    setLoading(true);
    setError(null);
    try {
      // This endpoint's pagination is 0-indexed (first page is PageNumber 0),
      // confirmed from a live response — not 1-indexed like the Supplier report.
      const res = await service.getClientTransactionReport({ ...filters, PageNumber: 0, PageSize: PAGE_SIZE });
      setRawItems(res.items);
      setTotalCount(res.totalCount);
      setTotalAmount(res.summary.totalAmount);
      setTotalTransactions(res.summary.totalTransactions);
      setSiteAllocations(res.summary.siteAllocations);
      setPageNumber(res.pageNumber);
      setHasMore(res.pageNumber + 1 < res.totalPages);
    } catch (err) {
      setRawItems([]);
      setTotalCount(0);
      setTotalAmount(0);
      setTotalTransactions(0);
      setSiteAllocations(0);
      setHasMore(false);
      setError(parseApiError(err, 'Failed to load client transaction report'));
    } finally {
      setLoading(false);
      setHasSearched(true);
    }
  }, [service]);

  const fetchMore = useCallback(async () => {
    if (!activeFilters || !hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await service.getClientTransactionReport({
        ...activeFilters,
        PageNumber: pageNumber + 1,
        PageSize: PAGE_SIZE,
      });
      setRawItems((prev) => [...prev, ...res.items]);
      setPageNumber(res.pageNumber);
      setHasMore(res.pageNumber + 1 < res.totalPages);
    } catch {
      // keep already-loaded rows; the user can press the button again
    } finally {
      setLoadingMore(false);
    }
  }, [service, activeFilters, hasMore, loadingMore, pageNumber]);

  const fetchClients = async (text: string) => {
    try {
      const res = await clientService.getClients(text);
      setClientOptions((res ?? []).slice(0, 5));
    } catch { /* silent */ }
  };

  const fetchSites = async (text: string) => {
    try {
      const res = await siteService.getSites({ searchString: text });
      setSiteOptions((res ?? []).slice(0, 5));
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
    if (client.value) parts.push(client.label);
    if (site.value) parts.push(site.label);
    if (paymentMethod) parts.push(paymentMethod.replace('_', ' '));
    parts.push(`${dateRange.from} – ${dateRange.to}`);
    setAppliedFilters(parts.join(', '));
    setFilterOpen(false);

    void fetchReport({
      ClientId: client.value ? Number(client.value) : undefined,
      SiteId: site.value ? Number(site.value) : undefined,
      PaymentMethod: paymentMethod || undefined,
      FromDate: dateRange.from,
      ToDate: dateRange.to,
    });
  };

  const handleClearFilters = () => {
    const week = getWeekRange('currentWeek');
    setClient({ label: '', value: '' });
    setSite({ label: '', value: '' });
    setPaymentMethod('');
    setDateRange(week);
    setSelectedOption('currentWeek');
    setAppliedFilters('');
    setErrors({ fromDate: '', toDate: '' });
    setSortKey('clientName');
    setSortDir('asc');
    void fetchReport({ FromDate: week.from, ToDate: week.to });
  };

  const handleSort = (key: SortKey) => {
    setSortDir((prev) => (sortKey === key ? (prev === 'asc' ? 'desc' : 'asc') : 'asc'));
    setSortKey(key);
  };

  const groups = useMemo(
    () => sortGroups(groupByTransaction(rawItems), sortKey, sortDir),
    [rawItems, sortKey, sortDir],
  );

  const sitesInvolved = useMemo(
    () => new Set(rawItems.map((item) => item.siteName)).size,
    [rawItems],
  );

  const clientSelectOptions = clientOptions.map((c) => ({ label: c.name, value: String(c.id) }));
  const siteSelectOptions = siteOptions.map((s) => ({ label: s.name, value: String(s.id) }));

  return {
    groups,
    totalAmount,
    totalTransactions,
    siteAllocations,
    sitesInvolved,
    totalCount,
    resultCount: groups.length,
    hasMore,
    loading,
    loadingMore,
    hasSearched,
    error,
    sortKey,
    sortDir,
    handleSort,
    client,
    setClient,
    site,
    setSite,
    paymentMethod,
    setPaymentMethod,
    dateRange,
    setDateRange,
    selectedOption,
    appliedFilters,
    filterOpen,
    setFilterOpen,
    errors,
    clientSelectOptions,
    siteSelectOptions,
    fetchReport,
    fetchMore,
    fetchClients,
    fetchSites,
    handleDateOptionChange,
    handleSearch,
    handleClearFilters,
  };
}
