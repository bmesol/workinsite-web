import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import type { SupplierBillItem } from '../../DTOs/SupplierPurchaseReportProps';
import { formatINR } from '@/shared/utils/formatters';

const PAGE_SIZE = 10;

function getPageNumbers(current: number, total: number): (number | '...')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, '...', total];
  if (current >= total - 3) return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
  return [1, '...', current - 1, current, current + 1, '...', total];
}

interface BillMaterialsTableProps {
  bill: SupplierBillItem;
}

export function BillMaterialsTable({ bill }: BillMaterialsTableProps) {
  const [page, setPage] = useState(1);
  const th = 'px-3 py-3 font-semibold text-slate-600 whitespace-nowrap';
  const thStyle = { fontSize: 'var(--font-xs)' };

  const materials = bill.purchaseMaterials;
  const totalPages = Math.max(1, Math.ceil(materials.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const end = Math.min(start + PAGE_SIZE, materials.length);
  const pageMaterials = materials.slice(start, end);

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm bg-white">
        <table className="w-full border-collapse min-w-[700px]" style={{ fontSize: 'var(--font-sm)' }}>
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className={`${th} text-left`} style={thStyle}>S.No</th>
              <th className={`${th} text-left`} style={thStyle}>Material</th>
              <th className={`${th} text-left`} style={thStyle}>HSN Code</th>
              <th className={`${th} text-right`} style={thStyle}>Qty</th>
              <th className={`${th} text-left`} style={thStyle}>Unit</th>
              <th className={`${th} text-right`} style={thStyle}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {pageMaterials.map((m, i) => (
              <tr
                key={m.material.id}
                className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
              >
                <td className="px-3 py-2.5 text-slate-500" style={{ fontSize: 'var(--font-xs)' }}>
                  {start + i + 1}
                </td>
                <td className="px-3 py-2.5 font-medium text-slate-800">{m.material.name}</td>
                <td className="px-3 py-2.5 text-slate-500 tabular-nums">
                  {m.material.hsnCode || '—'}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">
                  {Number(m.quantity).toLocaleString('en-IN')}
                </td>
                <td className="px-3 py-2.5 text-slate-600">{m.material.unit.name}</td>
                <td className="px-3 py-2.5 text-right tabular-nums font-medium text-emerald-700">
                  {formatINR(m.totalAmount)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-50 border-t border-slate-200 font-semibold">
              <td className="px-3 py-2.5 text-slate-600" colSpan={5} style={{ fontSize: 'var(--font-xs)' }}>
                Grand Total
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums text-emerald-700">
                {formatINR(bill.totalAmount)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex flex-col items-center gap-2">
          <p className="text-slate-400" style={{ fontSize: 'var(--font-xs)' }}>
            Showing {start + 1}–{end} of {materials.length} items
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
                  onClick={() => setPage(p)}
                  style={{ fontSize: 'var(--font-sm)' }}
                >
                  {p}
                </Button>
              )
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
