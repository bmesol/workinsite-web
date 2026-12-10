import { Package, History } from 'lucide-react';
import type { SiteMaterialPurchaseReportItem } from '../../DTOs/SiteMaterialPurchaseReportProps';
import { formatINR } from '@/shared/utils/formatters';

interface SiteMaterialPurchaseTableProps {
  items: SiteMaterialPurchaseReportItem[];
  startIndex: number;
  totalFilteredAmount: number | string;
  onViewHistory: (materialId: number, materialName: string) => void;
}

export function SiteMaterialPurchaseTable({
  items,
  startIndex,
  totalFilteredAmount,
  onViewHistory,
}: SiteMaterialPurchaseTableProps) {
  const th = 'px-3 py-3 font-semibold text-slate-600 dark:text-slate-400 whitespace-nowrap';
  const thStyle = { fontSize: 'var(--font-xs)' };

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-400">
        <Package size={48} className="mb-4 opacity-30" />
        <p className="font-semibold text-slate-500">No purchase records found</p>
        <p className="mt-1" style={{ fontSize: 'var(--font-sm)' }}>
          No purchase data for the selected filters
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[var(--border)] shadow-sm bg-white dark:bg-[var(--card)]">
        <table className="w-full border-collapse min-w-[700px]" style={{ fontSize: 'var(--font-sm)' }}>
          <thead>
            <tr className="bg-slate-50 dark:bg-[var(--muted)] border-b border-slate-200 dark:border-[var(--border)]">
              <th className={`${th} text-left`} style={thStyle}>S.No</th>
              <th className={`${th} text-left`} style={thStyle}>Date</th>
              <th className={`${th} text-left`} style={thStyle}>Site</th>
              <th className={`${th} text-left`} style={thStyle}>Material</th>
              <th className={`${th} text-right`} style={thStyle}>Quantity</th>
              <th className={`${th} text-left`} style={thStyle}>Unit</th>
              <th className={`${th} text-right`} style={thStyle}>Total Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, i) => (
              <tr
                key={`${item.siteId}-${item.materialId}-${item.date}-${i}`}
                className="border-b border-slate-100 dark:border-[var(--border)] hover:bg-slate-50 dark:hover:bg-[var(--muted)] transition-colors"
              >
                <td className="px-3 py-2.5 text-slate-500 dark:text-slate-400" style={{ fontSize: 'var(--font-xs)' }}>
                  {startIndex + i}
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap tabular-nums text-slate-700 dark:text-[var(--foreground)]">
                  {item.date}
                </td>
                <td className="px-3 py-2.5 text-slate-700 dark:text-[var(--foreground)]">
                  {item.siteName}
                </td>
                <td className="px-3 py-2.5">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="font-medium text-slate-800 dark:text-[var(--foreground)]">
                      {item.materialName}
                    </span>
                    <button
                      type="button"
                      onClick={() => onViewHistory(item.materialId, item.materialName)}
                      title={`View purchase history for ${item.materialName}`}
                      aria-label={`View purchase history for ${item.materialName}`}
                      className="inline-flex items-center justify-center w-6 h-6 rounded-md text-slate-400 dark:text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:text-indigo-400 dark:hover:bg-indigo-900/30 transition-colors shrink-0"
                    >
                      <History size={13} />
                    </button>
                  </span>
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-slate-700 dark:text-[var(--foreground)]">
                  {Number(item.quantity ?? 0).toLocaleString('en-IN')}
                </td>
                <td className="px-3 py-2.5 text-slate-500 dark:text-slate-400">
                  {item.unit}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums font-medium text-emerald-700 dark:text-emerald-400">
                  {formatINR(item.totalAmount)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-50 dark:bg-[var(--muted)] border-t border-slate-200 dark:border-[var(--border)]">
              <td
                colSpan={6}
                className="px-3 py-2.5 font-semibold text-slate-600 dark:text-slate-400"
                style={{ fontSize: 'var(--font-xs)' }}
              >
                Total (filtered)
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                {formatINR(totalFilteredAmount)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
