import { useEffect } from 'react';
import { Receipt, IndianRupee, Truck } from 'lucide-react';
import sheetsIcon from '@/assets/icons/sheets.png';
import pdfIcon from '@/assets/icons/pdf.png';
import { Button } from '@/shared/components/ui/button';
import { Header, Actions } from '@/shared/components/Header/Header';
import { SearchFilterBar } from '@/shared/components/SearchFilterBar/SearchFilterBar';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { SupplierPurchaseStatCards } from '../../components/SupplierPurchaseStatCards/SupplierPurchaseStatCards';
import type { StatCardConfig } from '../../components/SupplierPurchaseStatCards/SupplierPurchaseStatCards';
import { SupplierTransactionReportFilterDialog } from '../../components/SupplierTransactionReportFilterDialog/SupplierTransactionReportFilterDialog';
import { SupplierTransactionReportTable } from '../../components/SupplierTransactionReportTable/SupplierTransactionReportTable';
import { useSupplierTransactionReport } from './useSupplierTransactionReport';
import {
  exportSupplierTransactionReportToExcel,
  exportSupplierTransactionReportToPDF,
} from '../../utils/exportSupplierTransactionReport';
import { trackEvent } from '@/shared/utils/analytics';
import { formatINR } from '@/shared/utils/formatters';
import { usePermission } from '@/shared/hooks/usePermission';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

function TableSkeleton() {
  return (
    <div className="space-y-2 mt-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex gap-3 px-2 py-3 border-b border-slate-100">
          <Skeleton className="h-4 w-8" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-20" />
        </div>
      ))}
    </div>
  );
}

export default function SupplierTransactionReportPage() {
  const navigate = useNavigate();
  const { canView } = usePermission();
  const {
    rows,
    totalAmount,
    suppliersPaidCount,
    totalCount,
    resultCount,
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
  } = useSupplierTransactionReport();

  const hasData = rows.length > 0;
  const hasViewAccess = canView('Supplier Transaction Report') || canView('Reports');

  useEffect(() => {
    if (!hasViewAccess) { navigate('/dashboard', { replace: true }); return; }
    void fetchReport({ FromDate: dateRange.from, ToDate: dateRange.to });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!hasViewAccess) return null;

  const handleExportExcel = async () => {
    trackEvent('download_report', { report_type: 'supplier_transaction', format: 'excel' });
    try {
      await exportSupplierTransactionReportToExcel(rows, dateRange);
    } catch (err) {
      console.error('[Export Excel]', err);
      toast.error('Excel export failed. Please try again.');
    }
  };

  const handleExportPDF = async () => {
    trackEvent('download_report', { report_type: 'supplier_transaction', format: 'pdf' });
    try {
      await exportSupplierTransactionReportToPDF(rows, dateRange);
    } catch (err) {
      console.error('[Export PDF]', err);
      toast.error('PDF export failed. Please try again.');
    }
  };

  const statCards: StatCardConfig[] = [
    {
      label: 'Total Paid',
      value: formatINR(totalAmount),
      icon: IndianRupee,
      card: 'bg-emerald-50/50 border-emerald-100',
      iconWrap: 'bg-emerald-100',
      iconColor: 'text-emerald-600',
      labelColor: 'text-emerald-600',
    },
    {
      label: 'Suppliers Paid',
      value: String(suppliersPaidCount),
      icon: Truck,
      card: 'bg-indigo-50/50 border-indigo-100',
      iconWrap: 'bg-indigo-100',
      iconColor: 'text-indigo-600',
      labelColor: 'text-indigo-600',
    },
  ];

  return (
    <div className="min-h-screen w-full py-6">
      <div className="px-4">
        {/* ── Desktop / tablet ── */}
        <div className="hidden sm:block">
          <Header title="Supplier Transactions">
            <Actions>
              <div className="flex items-center gap-2 flex-wrap justify-end">
                <div className="-mt-4">
                  <SearchFilterBar
                    appliedFilters={appliedFilters}
                    placeholder="Search supplier transaction report"
                    onFilterOpen={() => {
                      fetchSuppliers('');
                      setFilterOpen(true);
                    }}
                    onClearSearch={handleClearFilters}
                  />
                </div>
                {hasData && (
                  <>
                    <Button
                      onClick={() => void handleExportExcel()}
                      className="h-9 gap-1.5 rounded-md bg-green-700 text-white hover:bg-green-800"
                      style={{ fontSize: 'var(--font-sm)', fontFamily: 'Outfit, sans-serif' }}
                    >
                      <img src={sheetsIcon} alt="" className="w-3.5 h-3.5 object-contain" />
                      Export Excel
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => void handleExportPDF()}
                      className="h-9 gap-1.5 rounded-md border-red-400 text-red-600 hover:bg-red-50 hover:text-red-700"
                      style={{ fontSize: 'var(--font-sm)', fontFamily: 'Outfit, sans-serif' }}
                    >
                      <img src={pdfIcon} alt="" className="w-3.5 h-3.5 object-contain" />
                      Download PDF
                    </Button>
                  </>
                )}
              </div>
            </Actions>
          </Header>
        </div>

        {/* ── Mobile ── */}
        <div className="sm:hidden">
          <h2 className="text-secondary font-bold text-xl leading-tight pt-4">
            Supplier<br />Transactions
          </h2>
          <SearchFilterBar
            appliedFilters={appliedFilters}
            placeholder="Search supplier transaction report"
            onFilterOpen={() => {
              fetchSuppliers('');
              setFilterOpen(true);
            }}
            onClearSearch={handleClearFilters}
          />
          {hasData && (
            <div className="flex gap-3 mt-4">
              <Button
                onClick={() => void handleExportExcel()}
                className="flex-1 h-9 gap-1.5 rounded-md bg-green-700 text-white hover:bg-green-800"
                style={{ fontSize: 'var(--font-sm)', fontFamily: 'Outfit, sans-serif' }}
              >
                <img src={sheetsIcon} alt="" className="w-3.5 h-3.5 object-contain" />
                Export Excel
              </Button>
              <Button
                variant="outline"
                onClick={() => void handleExportPDF()}
                className="flex-1 h-9 gap-1.5 rounded-md border-red-400 text-red-600 hover:bg-red-50 hover:text-red-700"
                style={{ fontSize: 'var(--font-sm)', fontFamily: 'Outfit, sans-serif' }}
              >
                <img src={pdfIcon} alt="" className="w-3.5 h-3.5 object-contain" />
                Download PDF
              </Button>
            </div>
          )}
        </div>
      </div>

      {hasData && <SupplierPurchaseStatCards cards={statCards} />}

      <div className="px-4 pb-24 mt-4">
        {loading ? (
          <TableSkeleton />
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-400">
            <Receipt size={48} className="mb-4 opacity-30" />
            <p className="font-semibold text-slate-500">Something went wrong</p>
            <p className="mt-1" style={{ fontSize: 'var(--font-sm)' }}>{error}</p>
            <Button
              className="mt-4 h-9"
              onClick={() => void fetchReport({
                SupplierId: supplier.value ? Number(supplier.value) : undefined,
                PaymentMethod: paymentMethod || undefined,
                FromDate: dateRange.from,
                ToDate: dateRange.to,
              })}
            >
              Retry
            </Button>
          </div>
        ) : !hasData ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-400">
            <Receipt size={48} className="mb-4 opacity-30" />
            <p className="font-semibold text-slate-500">No Data Found</p>
            <p className="mt-1" style={{ fontSize: 'var(--font-sm)' }}>
              {hasSearched
                ? 'No supplier transactions match this filter'
                : 'Apply filters and search to view the report'}
            </p>
          </div>
        ) : (
          <SupplierTransactionReportTable
            rows={rows}
            totalAmount={totalAmount}
            resultCount={resultCount}
            totalCount={totalCount}
            sortKey={sortKey}
            sortDir={sortDir}
            onSort={handleSort}
            hasMore={hasMore}
            loadingMore={loadingMore}
            onLoadMore={() => void fetchMore()}
          />
        )}
      </div>

      <SupplierTransactionReportFilterDialog
        open={filterOpen}
        onOpenChange={setFilterOpen}
        supplier={supplier}
        setSupplier={setSupplier}
        supplierSelectOptions={supplierSelectOptions}
        fetchSuppliers={fetchSuppliers}
        paymentMethod={paymentMethod}
        setPaymentMethod={setPaymentMethod}
        selectedOption={selectedOption}
        dateRange={dateRange}
        setDateRange={setDateRange}
        handleDateOptionChange={handleDateOptionChange}
        errors={errors}
        handleSearch={handleSearch}
      />
    </div>
  );
}
