import { useState } from 'react';
import { ChevronLeft, ChevronRight, Package } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import type { SupplierPurchaseReportItem } from '../../DTOs/SupplierPurchaseReportProps';
import { formatINR } from '@/shared/utils/formatters';

const PAGE_SIZE = 10;

function getPageNumbers(current: number, total: number): (number | '...')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, '...', total];
  if (current >= total - 3) return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
  return [1, '...', current - 1, current, current + 1, '...', total];
}

interface ExpandedRow {
  key: string;
  billNumber: string;
  date: string;
  materialName: string;
  unit: string;
  totalQuantity: string | number;
  totalAmount: string | number;
}

function buildRows(supplier: SupplierPurchaseReportItem): ExpandedRow[] {
  const rows: ExpandedRow[] = [];
  for (const m of supplier.materials ?? []) {
    const name = m.material?.name ?? '—';
    const unit = m.material?.unit?.name ?? '—';
    if (m.bills && m.bills.length > 0) {
      m.bills.forEach((b, bi) => {
        rows.push({
          key: `${m.material?.id ?? name}-${bi}`,
          billNumber: b.billNumber ?? '—',
          date: b.date ?? '—',
          materialName: name,
          unit,
          totalQuantity: m.totalQuantity,
          totalAmount: m.totalAmount,
        });
      });
    } else {
      rows.push({
        key: `${m.material?.id ?? name}-0`,
        billNumber: '—',
        date: '—',
        materialName: name,
        unit,
        totalQuantity: m.totalQuantity,
        totalAmount: m.totalAmount,
      });
    }
  }
  return rows;
}

interface SupplierMaterialsTableProps {
  supplier: SupplierPurchaseReportItem;
}

export function SupplierMaterialsTable({ supplier }: SupplierMaterialsTableProps) {
  const [page, setPage] = useState(1);
  const th = 'px-3 py-3 font-semibold text-slate-600 whitespace-nowrap';
  const thStyle = { fontSize: 'var(--font-xs)' };

  const rows = buildRows(supplier);

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-400">
        <Package size={48} className="mb-4 opacity-30" />
        <p className="font-semibold text-slate-500">No material details available</p>
        <p className="mt-1 text-center max-w-xs" style={{ fontSize: 'var(--font-sm)' }}>
          Material-level data will be available once the backend provides the details.
        </p>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const end = Math.min(start + PAGE_SIZE, rows.length);
  const pageRows = rows.slice(start, end);

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm bg-white">
        <table className="w-full border-collapse min-w-[720px]" style={{ fontSize: 'var(--font-sm)' }}>
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className={`${th} text-center`} style={thStyle}>S.No</th>
              <th className={`${th} text-left`} style={thStyle}>Bill No</th>
              <th className={`${th} text-left`} style={thStyle}>Date</th>
              <th className={`${th} text-left`} style={thStyle}>Material</th>
              <th className={`${th} text-left`} style={thStyle}>Unit</th>
              <th className={`${th} text-right`} style={thStyle}>Quantity</th>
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
                <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap" style={{ fontSize: 'var(--font-xs)' }}>
                  {row.date}
                </td>
                <td className="px-3 py-2.5 font-medium text-slate-800">{row.materialName}</td>
                <td className="px-3 py-2.5 text-slate-600">{row.unit}</td>
                <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">
                  {row.totalQuantity != null ? Number(row.totalQuantity).toLocaleString('en-IN') : '—'}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums font-medium text-emerald-700">
                  {row.totalAmount != null ? formatINR(row.totalAmount) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-50 border-t border-slate-200 font-semibold">
              <td className="px-3 py-2.5 text-slate-600 text-center" style={{ fontSize: 'var(--font-xs)' }} />
              <td className="px-3 py-2.5 text-slate-600" style={{ fontSize: 'var(--font-xs)' }} colSpan={5}>
                Grand Total
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums text-emerald-700">
                {formatINR(supplier.totalAmount)}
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
