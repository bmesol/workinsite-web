import { Banknote, CreditCard, Landmark, Smartphone, Receipt } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import type { ClientTransactionGroup } from '../../DTOs/ClientTransactionReportProps';
import type { SortKey, SortDir } from '../../pages/client-transaction-report/useClientTransactionReport';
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
  key: SortKey | 'date' | 'siteName' | 'amount';
  label: string;
  sortable?: boolean;
  numeric?: boolean;
}

// Mirrors the HTML reference: Site and Amount are intentionally not sortable,
// since sorting would break apart a transaction's grouped site allocations.
const COLS: ColDef[] = [
  { key: 'date', label: 'Date' },
  { key: 'clientName', label: 'Client', sortable: true },
  { key: 'siteName', label: 'Site' },
  { key: 'paymentMethod', label: 'Payment Method', sortable: true },
  { key: 'amount', label: 'Amount', numeric: true },
];

interface ClientTransactionReportTableProps {
  groups: ClientTransactionGroup[];
  totalAmount: number;
  totalTransactions: number;
  siteAllocations: number;
  resultCount: number;
  totalCount: number;
  sortKey: SortKey;
  sortDir: SortDir;
  onSort: (key: SortKey) => void;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
}

export function ClientTransactionReportTable({
  groups,
  totalAmount,
  totalTransactions,
  siteAllocations,
  resultCount,
  totalCount,
  sortKey,
  sortDir,
  onSort,
  hasMore,
  loadingMore,
  onLoadMore,
}: ClientTransactionReportTableProps) {
  const th = 'px-3 py-3 font-semibold text-slate-600 whitespace-nowrap';
  const thStyle = { fontSize: 'var(--font-xs)' };

  if (groups.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-400">
        <Receipt size={48} className="mb-4 opacity-30" />
        <p className="font-semibold text-slate-500">No Data Found</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">

      <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm bg-white">
        <table className="w-full border-collapse min-w-[560px]" style={{ fontSize: 'var(--font-sm)' }}>
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              {COLS.map((col) => (
                <th
                  key={col.key}
                  className={`${th} ${col.numeric ? 'text-right' : 'text-left'} ${col.sortable ? 'cursor-pointer select-none' : ''}`}
                  style={thStyle}
                  onClick={col.sortable ? () => onSort(col.key as SortKey) : undefined}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map((group, gi) => {
              const n = group.allocations.length;
              const groupBg = gi % 2 === 1 ? 'bg-slate-50/60' : '';
              return group.allocations.map((alloc, ri) => (
                <tr
                  key={`${group.transactionId}-${ri}`}
                  className={`border-b border-slate-100 hover:bg-slate-50 transition-colors ${ri === 0 ? 'border-t-2 border-t-slate-200' : ''} ${groupBg}`}
                >
                  {ri === 0 && (
                    <>
                      <td rowSpan={n} className="px-3 py-2.5 text-slate-600 whitespace-nowrap align-top">
                        {group.date}
                      </td>
                      <td rowSpan={n} className="px-3 py-2.5 font-medium text-slate-800 whitespace-nowrap align-top">
                        {group.clientName}
                      </td>
                    </>
                  )}
                  <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">{alloc.siteName}</td>
                  {ri === 0 && (
                    <td rowSpan={n} className="px-3 py-2.5 whitespace-nowrap align-top">
                      <span
                        className="inline-flex items-center gap-1 font-medium"
                        style={{ color: paymentMethodColors[group.paymentMethod] }}
                      >
                        {paymentMethodIcons[group.paymentMethod]}
                        {group.paymentMethod?.replace('_', ' ')}
                      </span>
                    </td>
                  )}
                  <td className="px-3 py-2.5 text-right tabular-nums font-medium text-emerald-700">
                    {formatINR(alloc.amount)}
                  </td>
                </tr>
              ));
            })}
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
