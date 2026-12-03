import { Eye, Truck } from 'lucide-react';
import type { SupplierPurchaseReportItem } from '../../DTOs/SupplierPurchaseReportProps';
import { formatINR } from '@/shared/utils/formatters';

interface SupplierListTableProps {
  suppliers: SupplierPurchaseReportItem[];
  onView: (supplierId: number) => void;
}

export function SupplierListTable({ suppliers, onView }: SupplierListTableProps) {
  const th = 'px-3 py-3 font-semibold text-slate-600 whitespace-nowrap';
  const thStyle = { fontSize: 'var(--font-xs)' };

  if (suppliers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-400">
        <Truck size={48} className="mb-4 opacity-30" />
        <p className="font-semibold text-slate-500">No suppliers found</p>
        <p className="mt-1" style={{ fontSize: 'var(--font-sm)' }}>
          No purchase data for the selected filters
        </p>
      </div>
    );
  }

  const grandTotal = suppliers.reduce((sum, s) => sum + Number(s.totalAmount), 0);
  const totalBills = suppliers.reduce((sum, s) => sum + s.billsCount, 0);

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm bg-white">
      <table className="w-full border-collapse min-w-[700px]" style={{ fontSize: 'var(--font-sm)' }}>
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200">
            <th className={`${th} text-left`} style={thStyle}>S.No</th>
            <th className={`${th} text-left`} style={thStyle}>Supplier</th>
            <th className={`${th} text-right`} style={thStyle}>Bills</th>
            <th className={`${th} text-right`} style={thStyle}>Sites</th>
            <th className={`${th} text-right`} style={thStyle}>Total Amount</th>
            <th className={`${th} text-center`} style={thStyle}>Action</th>
          </tr>
        </thead>
        <tbody>
          {suppliers.map((s, i) => (
            <tr
              key={s.supplierId}
              className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
            >
              <td className="px-3 py-2.5 text-slate-500" style={{ fontSize: 'var(--font-xs)' }}>{i + 1}</td>
              <td className="px-3 py-2.5 font-medium text-slate-800 whitespace-nowrap">{s.supplierName}</td>
              <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">{s.billsCount}</td>
              <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">{s.sitesCount}</td>
              <td className="px-3 py-2.5 text-right tabular-nums font-medium text-emerald-700">
                {formatINR(s.totalAmount)}
              </td>
              <td className="px-3 py-2.5 text-center">
                <button
                  onClick={() => onView(s.supplierId)}
                  title={`View bills for ${s.supplierName}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 text-blue-600 hover:bg-blue-50 transition-colors"
                  style={{ fontSize: 'var(--font-xs)' }}
                >
                  <Eye size={13} />
                  View
                </button>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="bg-slate-50 border-t border-slate-200 font-semibold">
            <td className="px-3 py-2.5 text-slate-600" colSpan={2} style={{ fontSize: 'var(--font-xs)' }}>
              Total
            </td>
            <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">{totalBills}</td>
            <td className="px-3 py-2.5" />
            <td className="px-3 py-2.5 text-right tabular-nums text-emerald-700">
              {formatINR(grandTotal)}
            </td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
