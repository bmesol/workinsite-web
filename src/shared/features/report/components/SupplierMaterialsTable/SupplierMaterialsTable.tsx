import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Package } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Skeleton } from '@/shared/components/ui/skeleton';
import type { SupplierBillMaterialRow } from '../../DTOs/SupplierPurchaseReportProps';
import { formatINR } from '@/shared/utils/formatters';

const PAGE_SIZE = 10;

function getPageNumbers(current: number, total: number): (number | '...')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, '...', total];
  if (current >= total - 3) return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
  return [1, '...', current - 1, current, current + 1, '...', total];
}

interface SupplierMaterialsTableProps {
  rows: SupplierBillMaterialRow[];
  loading?: boolean;
}

export function SupplierMaterialsTable({ rows, loading }: SupplierMaterialsTableProps) {
  const [page, setPage] = useState(1);
  const th = 'px-3 py-3 font-semibold text-slate-600 whitespace-nowrap';
  const thStyle = { fontSize: 'var(--font-xs)' };

  useEffect(() => {
    setPage(1);
  }, [rows]);

  if (loading) {
    return (
      <div className="space-y-2 mt-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex gap-3 px-2 py-3 border-b border-slate-100">
            <Skeleton className="h-4 w-6" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-400">
        <Package size={48} className="mb-4 opacity-30" />
        <p className="font-semibold text-slate-500">No material details available</p>
        <p className="mt-1 text-center max-w-xs" style={{ fontSize: 'var(--font-sm)' }}>
          No purchase materials were found for the selected site.
        </p>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const end = Math.min(start + PAGE_SIZE, rows.length);
  const pageRows = rows.slice(start, end);

  const grandTotal = rows.reduce((sum, r) => sum + (parseFloat(String(r.totalAmount)) || 0), 0);

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm bg-white">
        <table className="w-full border-collapse min-w-[860px]" style={{ fontSize: 'var(--font-sm)' }}>
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className={`${th} text-center`} style={thStyle}>S.No</th>
              <th className={`${th} text-left`} style={thStyle}>Bill No</th>
              <th className={`${th} text-left`} style={thStyle}>Material Name</th>
              <th className={`${th} text-right`} style={thStyle}>Quantity</th>
              <th className={`${th} text-right`} style={thStyle}>Rate</th>
              <th className={`${th} text-right`} style={thStyle}>Additional Charges</th>
              <th className={`${th} text-right`} style={thStyle}>Discount Amount</th>
              <th className={`${th} text-right`} style={thStyle}>Total Amount</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row, i) => (
              <tr
                key={row.key}
                className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
              >
                <td className="px-3 py-2.5 text-center text-slate-500" style={{ fontSize: 'var(--font-xs)' }}>
                  {start + i + 1}
                </td>
                <td className="px-3 py-2.5 text-slate-600 tabular-nums" style={{ fontSize: 'var(--font-xs)' }}>
                  {row.billNumber}
                </td>
                <td className="px-3 py-2.5 font-medium text-slate-800">
                  {row.materialName}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">
                  {`${Number(row.quantity).toLocaleString('en-IN')} ${row.unit}`}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">
                  {formatINR(row.rate)}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">
                  {formatINR(row.additionalCharges)}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">
                  {formatINR(row.discount)}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums font-medium text-emerald-700">
                  {formatINR(row.totalAmount)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-50 border-t border-slate-200 font-semibold">
              <td className="px-3 py-2.5 text-slate-600 text-center" style={{ fontSize: 'var(--font-xs)' }} />
              <td className="px-3 py-2.5 text-slate-600" style={{ fontSize: 'var(--font-xs)' }} colSpan={6}>
                Grand Total
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums text-emerald-700">
                {formatINR(grandTotal)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex flex-col items-center gap-2">
          <p className="text-slate-400" style={{ fontSize: 'var(--font-xs)' }}>
            Showing {start + 1}–{end} of {rows.length} entries
          </p>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon-sm"
              disabled={safePage === 1}
              onClick={() => setPage(safePage - 1)}
            >
              <ChevronLeft size={15} />
            </Button>

            {getPageNumbers(safePage, totalPages).map((p, idx) =>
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
                  variant={p === safePage ? 'default' : 'outline'}
                  onClick={() => setPage(Number(p))}
                  style={{ fontSize: 'var(--font-sm)' }}
                >
                  {p}
                </Button>
              ),
            )}

            <Button
              variant="outline"
              size="icon-sm"
              disabled={safePage === totalPages}
              onClick={() => setPage(safePage + 1)}
            >
              <ChevronRight size={15} />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
