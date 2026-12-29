import { Truck, ShoppingBag, IndianRupee, Building2, Package } from 'lucide-react';
import sheetsIcon from '@/assets/icons/sheets.png';
import pdfIcon from '@/assets/icons/pdf.png';
import { Button } from '@/shared/components/ui/button';
import { Header, Actions } from '@/shared/components/Header/Header';
import { SearchFilterBar } from '@/shared/components/SearchFilterBar/SearchFilterBar';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { SupplierPurchaseFilterDialog } from '../../components/SupplierPurchaseFilterDialog/SupplierPurchaseFilterDialog';
import { SupplierListTable } from '../../components/SupplierListTable/SupplierListTable';
import { SupplierBillsTable } from '../../components/SupplierBillsTable/SupplierBillsTable';
import { SupplierMaterialsTable } from '../../components/SupplierMaterialsTable/SupplierMaterialsTable';
import { SupplierPurchaseStatCards } from '../../components/SupplierPurchaseStatCards/SupplierPurchaseStatCards';
import type { StatCardConfig } from '../../components/SupplierPurchaseStatCards/SupplierPurchaseStatCards';
import { useSupplierPurchaseReport } from './useSupplierPurchaseReport';
import {
  exportSuppliersFullToExcel,
  exportSuppliersFullToPDF,
  exportSupplierSiteMaterialsFullToExcel,
  exportSupplierSiteMaterialsFullToPDF,
  runWithConcurrency,
} from '../../utils/exportSupplierPurchaseReport';
import { useSupplierPurchaseReportService } from '../../service/SupplierPurchaseReportService';
import { trackEvent } from '@/shared/utils/analytics';
import { formatINR } from '@/shared/utils/formatters';
import { usePermission } from '@/shared/hooks/usePermission';
import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { toast } from 'sonner';

function TableSkeleton() {
  return (
    <div className="space-y-2 mt-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex gap-3 px-2 py-3 border-b border-slate-100">
          <Skeleton className="h-4 w-8" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-10" />
        </div>
      ))}
    </div>
  );
}

export default function SupplierPurchaseReportPage() {
  const navigate = useNavigate();
  const { canView } = usePermission();
  const exportService = useSupplierPurchaseReportService();
  const {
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
  } = useSupplierPurchaseReport();

  const hasData = allItems.length > 0;
  const hasViewAccess = canView('Supplier Purchase Report') || canView('Reports');

  useEffect(() => {
    if (!hasViewAccess) { navigate('/dashboard', { replace: true }); return; }
    void fetchReport({ FromDate: dateRange.from, ToDate: dateRange.to });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!hasViewAccess) return null;

  // ── Dynamic title ──────────────────────────────────────────────────────────
  const pageTitle =
    currentView === 'materials' && selectedSupplier
      ? selectedSiteName || selectedSupplier.supplierName
      : currentView === 'bills' && selectedSupplier
        ? selectedSupplier.supplierName
        : 'Supplier-wise Purchase';

  const pageSubtitle =
    currentView === 'materials'
      ? 'Materials supplied by this vendor'
      : currentView === 'bills'
        ? 'Purchase summary for this supplier'
        : 'Total spend and materials supplied per vendor, across all sites.';

  // ── Breadcrumb ─────────────────────────────────────────────────────────────
  const Breadcrumb = () => {
    if (currentView === 'suppliers') return null;
    return (
      <nav className="flex items-center gap-1.5 mb-1 flex-wrap" style={{ fontSize: 'var(--font-xs)' }}>
        <button
          onClick={backToSuppliers}
          className="text-blue-600 hover:underline font-medium"
        >
          Supplier-wise Purchase
        </button>
        <span className="text-slate-400">›</span>
        {currentView === 'materials' ? (
          <>
            <button
              onClick={backToBills}
              className="text-blue-600 hover:underline font-medium"
            >
              {selectedSupplier?.supplierName}
            </button>
            <span className="text-slate-400">›</span>
            <span className="text-slate-700 font-semibold">
              {selectedSiteName || 'Materials'}
            </span>
          </>
        ) : (
          <span className="text-slate-700 font-semibold">{selectedSupplier?.supplierName}</span>
        )}
      </nav>
    );
  };

  // ── Stat cards ─────────────────────────────────────────────────────────────
  const billsStatCards: StatCardConfig[] = selectedSupplier
    ? [
        {
          label: 'Total Bills',
          value: String(selectedSupplier.billsCount),
          icon: ShoppingBag,
          card: 'bg-indigo-50/50 border-indigo-100',
          iconWrap: 'bg-indigo-100',
          iconColor: 'text-indigo-600',
          labelColor: 'text-indigo-600',
        },
        {
          label: 'Total Sites',
          value: String(selectedSupplier.sitesCount),
          icon: Building2,
          card: 'bg-blue-50/50 border-blue-100',
          iconWrap: 'bg-blue-100',
          iconColor: 'text-blue-600',
          labelColor: 'text-blue-600',
        },
        {
          label: 'Total Amount',
          value: formatINR(selectedSupplier.totalAmount),
          icon: IndianRupee,
          card: 'bg-emerald-50/50 border-emerald-100',
          iconWrap: 'bg-emerald-100',
          iconColor: 'text-emerald-600',
          labelColor: 'text-emerald-600',
        },
      ]
    : [];

  const materialsStatCards: StatCardConfig[] = selectedSupplier
    ? [
        {
          label: 'Supplier',
          value: selectedSupplier.supplierName,
          icon: Truck,
          card: 'bg-indigo-50/50 border-indigo-100',
          iconWrap: 'bg-indigo-100',
          iconColor: 'text-indigo-600',
          labelColor: 'text-indigo-600',
        },
        {
          label: 'Site',
          value: selectedSiteName || '—',
          icon: Building2,
          card: 'bg-blue-50/50 border-blue-100',
          iconWrap: 'bg-blue-100',
          iconColor: 'text-blue-600',
          labelColor: 'text-blue-600',
        },
        {
          label: 'Materials',
          value: billDetailLoading ? '…' : String(billDetailRows.length),
          icon: Package,
          card: 'bg-orange-50/50 border-orange-100',
          iconWrap: 'bg-orange-100',
          iconColor: 'text-orange-600',
          labelColor: 'text-orange-600',
        },
        {
          label: 'Grand Total',
          value: billDetailLoading
            ? '…'
            : formatINR(billDetailRows.reduce((s, r) => s + (parseFloat(String(r.totalAmount)) || 0), 0)),
          icon: IndianRupee,
          card: 'bg-emerald-50/50 border-emerald-100',
          iconWrap: 'bg-emerald-100',
          iconColor: 'text-emerald-600',
          labelColor: 'text-emerald-600',
        },
      ]
    : [];

  // ── Export handlers ────────────────────────────────────────────────────────
  const handleExportExcel = async () => {
    trackEvent('download_report', { report_type: 'supplier_purchase', format: 'excel', view: currentView });
    const toastId = toast.loading('Preparing export…');
    try {
      const { from, to } = appliedDateRange;
      const siteIdFilter = site.value ? Number(site.value) : undefined;

      if (currentView === 'materials' && selectedSupplier && selectedSite) {
        const enrichedSites = await exportService.getSupplierSitesForExport(
          selectedSupplier.supplierId, from, to,
          (selectedSite.id ?? selectedSite.siteId) || undefined,
        );
        await exportSupplierSiteMaterialsFullToExcel(
          selectedSupplier, enrichedSites[0] ?? selectedSite, appliedDateRange,
        );
        toast.success('Excel export ready.', { id: toastId });
        return;
      }

      const suppliersToExport = currentView === 'bills' && selectedSupplier
        ? [selectedSupplier]
        : allItems;

      const tasks = suppliersToExport.map((s): () => Promise<typeof s> => () =>
        exportService.getSupplierSitesForExport(s.supplierId, from, to, siteIdFilter)
          .then((sites) => ({ ...s, sites }))
      );
      const enriched = await runWithConcurrency(tasks, 5);
      await exportSuppliersFullToExcel(enriched, appliedDateRange);
      toast.success('Excel export ready.', { id: toastId });
    } catch (err) {
      console.error('[Export Excel]', err);
      toast.error('Excel export failed. Please try again.', { id: toastId });
    }
  };

  const handleExportPDF = async () => {
    trackEvent('download_report', { report_type: 'supplier_purchase', format: 'pdf', view: currentView });
    const toastId = toast.loading('Preparing export…');
    try {
      const { from, to } = appliedDateRange;
      const siteIdFilter = site.value ? Number(site.value) : undefined;

      if (currentView === 'materials' && selectedSupplier && selectedSite) {
        const enrichedSites = await exportService.getSupplierSitesForExport(
          selectedSupplier.supplierId, from, to,
          (selectedSite.id ?? selectedSite.siteId) || undefined,
        );
        await exportSupplierSiteMaterialsFullToPDF(
          selectedSupplier, enrichedSites[0] ?? selectedSite, appliedDateRange,
        );
        toast.success('PDF export ready.', { id: toastId });
        return;
      }

      const suppliersToExport = currentView === 'bills' && selectedSupplier
        ? [selectedSupplier]
        : allItems;

      const tasks = suppliersToExport.map((s): () => Promise<typeof s> => () =>
        exportService.getSupplierSitesForExport(s.supplierId, from, to, siteIdFilter)
          .then((sites) => ({ ...s, sites }))
      );
      const enriched = await runWithConcurrency(tasks, 5);
      await exportSuppliersFullToPDF(enriched, appliedDateRange);
      toast.success('PDF export ready.', { id: toastId });
    } catch (err) {
      console.error('[Export PDF]', err);
      toast.error('PDF export failed. Please try again.', { id: toastId });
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
          <Header title={pageTitle}>
            <Actions>
              <div className="flex items-center gap-2 flex-wrap justify-end">
                <div className="-mt-4">
                  <SearchFilterBar
                    appliedFilters={appliedFilters}
                    placeholder="Search supplier report"
                    onFilterOpen={() => {
                      fetchSites('');
                      fetchSuppliers('');
                      setFilterOpen(true);
                    }}
                    onClearSearch={handleClearFilters}
                  />
                </div>
                {exportButtons}
              </div>
            </Actions>
          </Header>
          {currentView !== 'suppliers' && (
            <p className="text-slate-500 mt-0.5 mb-1" style={{ fontSize: 'var(--font-sm)' }}>
              {pageSubtitle}
            </p>
          )}
          <Breadcrumb />
        </div>

        {/* ── Mobile ── */}
        <div className="sm:hidden">
          <Breadcrumb />
          <h2 className="text-secondary font-bold text-xl leading-tight pt-4">
            {currentView === 'suppliers'
              ? <>Supplier-wise<br />Purchase</>
              : pageTitle}
          </h2>
          <SearchFilterBar
            appliedFilters={appliedFilters}
            placeholder="Search supplier report"
            onFilterOpen={() => {
              fetchSites('');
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

      {/* ── Stat cards ── */}
      {currentView === 'bills' && billsStatCards.length > 0 && (
        <SupplierPurchaseStatCards cards={billsStatCards} />
      )}
      {currentView === 'materials' && materialsStatCards.length > 0 && (
        <SupplierPurchaseStatCards cards={materialsStatCards} />
      )}

      {/* ── Main content ── */}
      <div className="px-4 pb-24 mt-4">
        {loading ? (
          <TableSkeleton />
        ) : !hasData ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-400">
            <Truck size={48} className="mb-4 opacity-30" />
            <p className="font-semibold text-slate-500">No Data Found</p>
            <p className="mt-1" style={{ fontSize: 'var(--font-sm)' }}>
              {hasSearched
                ? 'No purchase data for the selected filters'
                : 'Apply filters and search to view the report'}
            </p>
          </div>
        ) : currentView === 'materials' && selectedSupplier ? (
          <SupplierMaterialsTable rows={billDetailRows} loading={billDetailLoading} />
        ) : currentView === 'bills' && selectedSupplier ? (
          <SupplierBillsTable
            supplier={selectedSupplier}
            onViewBill={viewBill}
          />
        ) : (
          <SupplierListTable
            suppliers={allItems}
            onView={viewSupplier}
          />
        )}
      </div>

      <SupplierPurchaseFilterDialog
        open={filterOpen}
        onOpenChange={setFilterOpen}
        site={site}
        setSite={setSite}
        siteSelectOptions={siteSelectOptions}
        fetchSites={fetchSites}
        supplier={supplier}
        setSupplier={setSupplier}
        supplierSelectOptions={supplierSelectOptions}
        fetchSuppliers={fetchSuppliers}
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
