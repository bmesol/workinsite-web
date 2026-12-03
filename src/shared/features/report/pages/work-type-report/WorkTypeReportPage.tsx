import { useEffect } from 'react';
import { Hammer } from 'lucide-react';
import sheetsIcon from '@/assets/icons/sheets.png';
import pdfIcon from '@/assets/icons/pdf.png';
import { Button } from '@/shared/components/ui/button';
import { Header, Actions } from '@/shared/components/Header/Header';
import { SearchFilterBar } from '@/shared/components/SearchFilterBar/SearchFilterBar';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { WorkTypeReportFilterDialog } from '../../components/WorkTypeReportFilterDialog/WorkTypeReportFilterDialog';
import { WorkTypeReportTable } from '../../components/WorkTypeReportTable/WorkTypeReportTable';
import { useWorkTypeReport } from './useWorkTypeReport';
import { exportWorkTypeReportToExcel, exportWorkTypeReportToPDF } from '../../utils/exportWorkTypeReport';
import { trackEvent } from '@/shared/utils/analytics';
import { usePermission } from '@/shared/hooks/usePermission';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

function TableSkeleton() {
  return (
    <div className="space-y-2 mt-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex gap-3 px-2 py-3 border-b border-slate-100">
          <Skeleton className="h-4 w-8" />
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-24" />
        </div>
      ))}
    </div>
  );
}

export default function WorkTypeReportPage() {
  const navigate = useNavigate();
  const { canView } = usePermission();
  const {
    rows,
    grandTotal,
    totalCount,
    resultCount,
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
  } = useWorkTypeReport();

  const hasData = rows.length > 0;
  const hasViewAccess = canView('Work Rate Abstract') || canView('Reports');

  useEffect(() => {
    if (!hasViewAccess) { navigate('/dashboard', { replace: true }); return; }
    void fetchReport({ FromDate: dateRange.from, ToDate: dateRange.to });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!hasViewAccess) return null;

  const handleExportExcel = async () => {
    trackEvent('download_report', { report_type: 'work_rate_abstract', format: 'excel' });
    try {
      await exportWorkTypeReportToExcel(rows, dateRange);
    } catch (err) {
      console.error('[Export Excel]', err);
      toast.error('Excel export failed. Please try again.');
    }
  };

  const handleExportPDF = async () => {
    trackEvent('download_report', { report_type: 'work_rate_abstract', format: 'pdf' });
    try {
      await exportWorkTypeReportToPDF(rows, dateRange);
    } catch (err) {
      console.error('[Export PDF]', err);
      toast.error('PDF export failed. Please try again.');
    }
  };

  return (
    <div className="min-h-screen w-full py-6">
      <div className="px-4">
        {/* ── Desktop / tablet ── */}
        <div className="hidden sm:block">
          <Header title="Work Rate Abstract">
            <Actions>
              <div className="flex items-center gap-2 flex-wrap justify-end">
                <div className="-mt-4">
                  <SearchFilterBar
                    appliedFilters={appliedFilters}
                    placeholder="Search work rate abstract"
                    onFilterOpen={() => {
                      fetchSites('');
                      fetchWorkTypes('');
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
            Work Rate<br />Abstract
          </h2>
          <SearchFilterBar
            appliedFilters={appliedFilters}
            placeholder="Search work rate abstract"
            onFilterOpen={() => {
              fetchSites('');
              fetchWorkTypes('');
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

      <div className="px-4 pb-24 mt-4">
        {loading ? (
          <TableSkeleton />
        ) : !hasData ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-400">
            <Hammer size={48} className="mb-4 opacity-30" />
            <p className="font-semibold text-slate-500">No Data Found</p>
            <p className="mt-1" style={{ fontSize: 'var(--font-sm)' }}>
              {hasSearched
                ? 'No work rate data for the selected filters'
                : 'Apply filters and search to view the report'}
            </p>
          </div>
        ) : (
          <WorkTypeReportTable
            rows={rows}
            grandTotal={grandTotal}
            resultCount={resultCount}
            totalCount={totalCount}
            sortKey={sortKey}
            sortDir={sortDir}
            onSort={handleSort}
          />
        )}
      </div>

      <WorkTypeReportFilterDialog
        open={filterOpen}
        onOpenChange={setFilterOpen}
        site={site}
        setSite={setSite}
        siteSelectOptions={siteSelectOptions}
        fetchSites={fetchSites}
        workType={workType}
        setWorkType={setWorkType}
        workTypeSelectOptions={workTypeSelectOptions}
        fetchWorkTypes={fetchWorkTypes}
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
