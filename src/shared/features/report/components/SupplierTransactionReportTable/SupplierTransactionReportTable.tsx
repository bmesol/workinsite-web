import { Banknote, CreditCard, Landmark, Smartphone, Receipt } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import type { SupplierTransactionReportRow } from '../../DTOs/SupplierTransactionReportProps';
import type { SortKey, SortDir } from '../../pages/supplier-transaction-report/useSupplierTransactionReport';
import { formatINR } from '@/shared/utils/formatters';

const paymentMethodColors: Record<string, string> = {
  Cash: 'var(--success-color)',
  Cheque: 'var(--active-color)',
  Bank_Transfer: 'var(--warning-color)',
  UPI: 'var(--primary)',
};

const paymentMethodIcons: Record<string, React.ReactNode> = {
  Cash: <Banknote className="h-3.5 w-3.5 shrink-0" />,
  Cheque: <CreditCard className="h-3.5 w-3.5 shrink-0" />,
  Bank_Transfer: <Landmark className="h-3.5 w-3.5 shrink-0" />,
  UPI: <Smartphone className="h-3.5 w-3.5 shrink-0" />,
};

interface ColDef {
  key: SortKey;
  label: string;
  numeric?: boolean;
}

const COLS: ColDef[] = [
  { key: 'date', label: 'Date' },
  { key: 'supplierName', label: 'Supplier' },
  { key: 'paymentMethod', label: 'Payment Method' },
  { key: 'amount', label: 'Amount', numeric: true },
];

interface SupplierTransactionReportTableProps {
  rows: SupplierTransactionReportRow[];
  totalAmount: number;
  resultCount: number;
  totalCount: number;
  sortKey: SortKey;
  sortDir: SortDir;
  onSort: (key: SortKey) => void;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
}

export function SupplierTransactionReportTable({
  rows,
  totalAmount,
  resultCount,
  totalCount,
  sortKey,
  sortDir,
  onSort,
  hasMore,
  loadingMore,
  onLoadMore,
}: SupplierTransactionReportTableProps) {
  const th = 'px-3 py-3 font-semibold text-slate-600 whitespace-nowrap cursor-pointer select-none';
  const thStyle = { fontSize: 'var(--font-xs)' };

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-400">
        <Receipt size={48} className="mb-4 opacity-30" />
        <p className="font-semibold text-slate-500">No Data Found</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Result count */}
    

      <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm bg-white">
        <table className="w-full border-collapse min-w-[520px]" style={{ fontSize: 'var(--font-sm)' }}>
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className={`${th} text-left w-8`} style={thStyle}>S.No</th>
              {COLS.map((col) => (
                <th
                  key={col.key}
                  className={`${th} ${col.numeric ? 'text-right' : 'text-left'}`}
                  style={thStyle}
                  onClick={() => onSort(col.key)}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr
                key={row.id}
                className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
              >
                <td className="px-3 py-2.5 text-slate-500" style={{ fontSize: 'var(--font-xs)' }}>
                  {i + 1}
                </td>
                <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">{row.date}</td>
                <td className="px-3 py-2.5 font-medium text-slate-800 whitespace-nowrap">
                  {row.supplierName}
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap">
                  <span
                    className="inline-flex items-center gap-1 font-medium"
                    style={{ color: paymentMethodColors[row.paymentMethod] }}
                  >
                    {paymentMethodIcons[row.paymentMethod]}
                    {row.paymentMethod?.replace('_', ' ')}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums font-medium text-emerald-700">
                  {formatINR(row.amount)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-50 border-t-2 border-slate-200">
              <td
                className="px-3 py-2.5 font-semibold text-slate-700"
                colSpan={4}
                style={{ fontSize: 'var(--font-xs)' }}
              >
                Total
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums font-bold text-emerald-700">
                {formatINR(totalAmount)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {hasMore && (
        <div className="flex justify-center pt-2">
          <Button
            variant="outline"
            onClick={onLoadMore}
            disabled={loadingMore}
            className="h-9"
            style={{ fontSize: 'var(--font-sm)' }}
          >
            {loadingMore ? 'Loading…' : 'Load More'}
          </Button>
        </div>
      )}
    </div>
  );
}
