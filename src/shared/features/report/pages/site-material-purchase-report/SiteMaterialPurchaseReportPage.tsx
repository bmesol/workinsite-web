import { useState } from 'react';
import { Package, IndianRupee, Building2, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react';
import sheetsIcon from '@/assets/icons/sheets.png';
import pdfIcon from '@/assets/icons/pdf.png';
import { Button } from '@/shared/components/ui/button';
import { Header, Actions } from '@/shared/components/Header/Header';
import { SearchFilterBar } from '@/shared/components/SearchFilterBar/SearchFilterBar';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { SupplierPurchaseStatCards } from '../../components/SupplierPurchaseStatCards/SupplierPurchaseStatCards';
import type { StatCardConfig } from '../../components/SupplierPurchaseStatCards/SupplierPurchaseStatCards';
import { SiteMaterialPurchaseTable } from '../../components/SiteMaterialPurchaseTable/SiteMaterialPurchaseTable';
import { SiteMaterialPurchaseFilterDialog } from '../../components/SiteMaterialPurchaseFilterDialog/SiteMaterialPurchaseFilterDialog';
import { PurchaseHistoryModal } from '@/shared/features/materials/components/PurchaseHistoryModal/PurchaseHistoryModal';
import { useSiteMaterialPurchaseReport } from './useSiteMaterialPurchaseReport';
import {
  exportSiteMaterialPurchaseToExcel,
  exportSiteMaterialPurchaseToPDF,
} from '../../utils/exportSiteMaterialPurchaseReport';
import { trackEvent } from '@/shared/utils/analytics';
import { formatINR } from '@/shared/utils/formatters';
import { usePermission } from '@/shared/hooks/usePermission';
import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { toast } from 'sonner';

function getPageNumbers(current: number, total: number): (number | '...')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, '...', total];
  if (current >= total - 3) return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
  return [1, '...', current - 1, current, current + 1, '...', total];
}

function TableSkeleton() {
  return (
    <div className="space-y-2 mt-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex gap-3 px-2 py-3 border-b border-slate-100">
          <Skeleton className="h-4 w-6" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-12" />
          <Skeleton className="h-4 w-24" />
        </div>
      ))}
    </div>
  );
}

export default function SiteMaterialPurchaseReportPage() {
  const navigate = useNavigate();
  const { canView } = usePermission();
  const [historyMaterial, setHistoryMaterial] = useState<{ id: number; name: string } | null>(null);

  const {
    items,
    totalCount,
    totalPages,
    totalFilteredAmount,
    currentPage,
    pageSize,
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
  } = useSiteMaterialPurchaseReport();

  const hasData = items.length > 0;
  const hasViewAccess = canView('Site Material Purchase Report') || canView('Reports');

  useEffect(() => {
    if (!hasViewAccess) { navigate('/dashboard', { replace: true }); return; }
    void fetchReport({ FromDate: dateRange.from, ToDate: dateRange.to, PageNumber: 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!hasViewAccess) return null;

  const statCards: StatCardConfig[] = hasData ? [
    {
      label: 'Total Purchase Amount',
      value: formatINR(totalFilteredAmount),
      icon: IndianRupee,
      card: 'bg-emerald-50/50 border-emerald-100 dark:bg-emerald-900/10 dark:border-emerald-800',
      iconWrap: 'bg-emerald-100 dark:bg-emerald-900/30',
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      labelColor: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'Sites Covered',
      value: String(uniqueSiteCount),
      icon: Building2,
      card: 'bg-indigo-50/50 border-indigo-100 dark:bg-indigo-900/10 dark:border-indigo-800',
      iconWrap: 'bg-indigo-100 dark:bg-indigo-900/30',
      iconColor: 'text-indigo-600 dark:text-indigo-400',
      labelColor: 'text-indigo-600 dark:text-indigo-400',
    },
  ] : [];

  const startIndex = (currentPage - 1) * pageSize + 1;

  const handleOpenFilter = () => {
    fetchSites('');
    fetchMaterials('');
    setFilterOpen(true);
  };

  const handleExportExcel = async () => {
    trackEvent('download_report', { report_type: 'site_material_purchase', format: 'excel' });
    try {
      const allItems = await fetchAllForExport();
      await exportSiteMaterialPurchaseToExcel(allItems, appliedDateRange);
    } catch (err) {
      console.error('[Export Excel]', err);
      toast.error('Excel export failed. Please try again.');
    }
  };

  const handleExportPDF = async () => {
    trackEvent('download_report', { report_type: 'site_material_purchase', format: 'pdf' });
    try {
      const allItems = await fetchAllForExport();
      await exportSiteMaterialPurchaseToPDF(allItems, appliedDateRange);
    } catch (err) {
      console.error('[Export PDF]', err);
      toast.error('PDF export failed. Please try again.');
    }
  };

  const exportButtons = hasData ? (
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
  ) : null;

  return (
    <div className="min-h-screen w-full py-6">
      <div className="px-4">
        {/* ── Desktop / tablet ── */}
        <div className="hidden sm:block">
          <Header title="Site-wise Material Purchase">
            <Actions>
              <div className="flex items-center gap-2 flex-wrap justify-end">
                <div className="-mt-4">
                  <SearchFilterBar
                    appliedFilters={appliedFilters}
                    placeholder="Search purchase report"
                    onFilterOpen={handleOpenFilter}
                    onClearSearch={handleClearFilters}
                  />
                </div>
                {exportButtons}
              </div>
            </Actions>
          </Header>
          <p className="text-slate-500 mt-0.5 mb-1" style={{ fontSize: 'var(--font-sm)' }}>
            Material procurement across all active sites
          </p>
        </div>

        {/* ── Mobile ── */}
        <div className="sm:hidden">
          <h2 className="text-secondary font-bold text-xl leading-tight pt-4">
            Site-wise Material<br />Purchase
          </h2>
          <SearchFilterBar
            appliedFilters={appliedFilters}
            placeholder="Search purchase report"
            onFilterOpen={handleOpenFilter}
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

      {/* ── Stat cards ── */}
      {statCards.length > 0 && <SupplierPurchaseStatCards cards={statCards} />}

      {/* ── Main content ── */}
      <div className="px-4 pb-24 mt-2">
        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20 px-4 py-3 text-red-700 dark:text-red-400 mb-4">
            <AlertCircle size={16} className="shrink-0" />
            <span style={{ fontSize: 'var(--font-sm)' }}>{error}</span>
          </div>
        )}

        {loading ? (
          <TableSkeleton />
        ) : !hasData ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-400">
            <Package size={48} className="mb-4 opacity-30" />
            <p className="font-semibold text-slate-500">No Data Found</p>
            <p className="mt-1" style={{ fontSize: 'var(--font-sm)' }}>
              {hasSearched
                ? 'No purchase data for the selected filters'
                : 'Apply filters and search to view the report'}
            </p>
          </div>
        ) : (
          <>
            <SiteMaterialPurchaseTable
              items={items}
              startIndex={startIndex}
              totalFilteredAmount={totalFilteredAmount}
              onViewHistory={(id, name) => setHistoryMaterial({ id, name })}
            />

            {/* ── Pagination ── */}
            {totalPages > 1 && (
              <div className="flex flex-col items-center gap-2 mt-5">
                <p className="text-slate-400" style={{ fontSize: 'var(--font-xs)' }}>
                  Showing {startIndex}–{Math.min(currentPage * pageSize, totalCount)} of {totalCount} records
                </p>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon-sm"
                    disabled={currentPage === 1}
                    onClick={() => goToPage(currentPage - 1)}
                  >
                    <ChevronLeft size={15} />
                  </Button>

                  {getPageNumbers(currentPage, totalPages).map((p, idx) =>
                    p === '...' ? (
                      <span
                        key={`ellipsis-${idx}`}
                        className="flex h-8 w-8 items-center justify-center text-slate-400 select-none"
                        style={{ fontSize: 'var(--font-sm)' }}
                      >
                        …
                      </span>
                    ) : (
                      <Button
                        key={p}
                        size="icon-sm"
                        variant={p === currentPage ? 'default' : 'outline'}
                        onClick={() => goToPage(p as number)}
                        style={{ fontSize: 'var(--font-sm)' }}
                      >
                        {p}
                      </Button>
                    )
                  )}

                  <Button
                    variant="outline"
                    size="icon-sm"
                    disabled={currentPage === totalPages}
                    onClick={() => goToPage(currentPage + 1)}
                  >
                    <ChevronRight size={15} />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Filter dialog ── */}
      <SiteMaterialPurchaseFilterDialog
        open={filterOpen}
        onOpenChange={setFilterOpen}
        site={site}
        setSite={setSite}
        siteSelectOptions={siteSelectOptions}
        fetchSites={fetchSites}
        material={material}
        setMaterial={setMaterial}
        materialSelectOptions={materialSelectOptions}
        fetchMaterials={fetchMaterials}
        selectedOption={selectedOption}
        dateRange={dateRange}
        setDateRange={setDateRange}
        handleDateOptionChange={handleDateOptionChange}
        errors={errors}
        handleSearch={handleSearch}
      />

      {/* ── Purchase history modal ── */}
      {historyMaterial && (
        <PurchaseHistoryModal
          open={!!historyMaterial}
          onClose={() => setHistoryMaterial(null)}
          materialId={historyMaterial.id}
          materialName={historyMaterial.name}
        />
      )}
    </div>
  );
}
