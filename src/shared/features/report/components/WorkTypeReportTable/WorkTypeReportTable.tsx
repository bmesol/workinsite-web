import { Hammer } from 'lucide-react';
import type { WorkTypeReportRow } from '../../DTOs/WorkTypeReportProps';
import type { SortKey, SortDir } from '../../pages/work-type-report/useWorkTypeReport';
import { formatINR } from '@/shared/utils/formatters';

interface ColDef {
  key: SortKey;
  label: string;
  numeric?: boolean;
}

const COLS: ColDef[] = [
  { key: 'workTypeName', label: 'Work Type' },
  { key: 'totalQuantity', label: 'Quantity', numeric: true },
  { key: 'unit', label: 'Unit' },
  { key: 'rate', label: 'Rate', numeric: true },
  { key: 'totalAmount', label: 'Total Amount', numeric: true },
];

interface WorkTypeReportTableProps {
  rows: WorkTypeReportRow[];
  grandTotal: number;
  resultCount: number;
  totalCount: number;
  sortKey: SortKey;
  sortDir: SortDir;
  onSort: (key: SortKey) => void;
}

export function WorkTypeReportTable({
  rows,
  grandTotal,
  resultCount,
  totalCount,
}: WorkTypeReportTableProps) {
  const th = 'px-3 py-3 font-semibold text-slate-600 whitespace-nowrap';
  const thStyle = { fontSize: 'var(--font-xs)' };

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-400">
        <Hammer size={48} className="mb-4 opacity-30" />
        <p className="font-semibold text-slate-500">No Data Found</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Result count */}
      <div className="flex justify-end">
        <p className="text-slate-500" style={{ fontSize: 'var(--font-xs)' }}>
          Showing <span className="font-semibold text-slate-700">{resultCount}</span>
          {totalCount > 0 && totalCount !== resultCount && (
            <> of <span className="font-semibold text-slate-700">{totalCount}</span></>
          )}
          {' '}work type{resultCount !== 1 ? 's' : ''}
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm bg-white">
        <table className="w-full border-collapse min-w-[600px]" style={{ fontSize: 'var(--font-sm)' }}>
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className={`${th} text-left w-8`} style={thStyle}>S.No</th>
              {COLS.map((col) => (
                <th
                  key={col.key}
                  className={`${th} ${col.numeric ? 'text-right' : 'text-left'}`}
                  style={thStyle}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr
                key={row.workTypeId}
                className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
              >
                <td className="px-3 py-2.5 text-slate-500" style={{ fontSize: 'var(--font-xs)' }}>
                  {i + 1}
                </td>
                <td className="px-3 py-2.5 font-medium text-slate-800 whitespace-nowrap">
                  {row.workTypeName}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">
                  {row.totalQuantity.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </td>
                <td className="px-3 py-2.5 text-slate-600">{row.unit}</td>
                <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">
                  {formatINR(row.rate)}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums font-medium text-emerald-700">
                  {formatINR(row.totalAmount)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-50 border-t-2 border-slate-200">
              <td
                className="px-3 py-2.5 font-semibold text-slate-700"
                colSpan={5}
                style={{ fontSize: 'var(--font-xs)' }}
              >
                Grand Total
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums font-bold text-emerald-700">
                {formatINR(grandTotal)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
