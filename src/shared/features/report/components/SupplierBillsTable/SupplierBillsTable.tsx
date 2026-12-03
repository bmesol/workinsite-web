import { ExternalLink, ShoppingBag } from 'lucide-react';
import type { SupplierPurchaseReportItem, SupplierSiteInfo } from '../../DTOs/SupplierPurchaseReportProps';
import { formatINR } from '@/shared/utils/formatters';

interface SupplierBillsTableProps {
  supplier: SupplierPurchaseReportItem;
  onViewBill: (siteIndex: number) => void;
}

function getSiteName(s: SupplierSiteInfo): string {
  return s.name ?? s.siteName ?? '—';
}

function getSiteId(s: SupplierSiteInfo): number {
  return s.id ?? s.siteId ?? 0;
}

export function SupplierBillsTable({ supplier, onViewBill }: SupplierBillsTableProps) {
  const th = 'px-3 py-3 font-semibold text-slate-600 whitespace-nowrap';
  const thStyle = { fontSize: 'var(--font-xs)' };

  const sites = supplier.sites ?? [];

  if (sites.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-400">
        <ShoppingBag size={48} className="mb-4 opacity-30" />
        <p className="font-semibold text-slate-500">No bill details available</p>
        <p className="mt-1 text-center max-w-xs" style={{ fontSize: 'var(--font-sm)' }}>
          Individual bill information will be available once the backend provides bill-level data.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm bg-white">
      <table className="w-full border-collapse min-w-[700px]" style={{ fontSize: 'var(--font-sm)' }}>
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200">
            <th className={`${th} text-left`} style={thStyle}>Site</th>
            <th className={`${th} text-right`} style={thStyle}>Items</th>
            <th className={`${th} text-right`} style={thStyle}>Amount</th>
            <th className={`${th} text-center`} style={thStyle}>Action</th>
          </tr>
        </thead>
        <tbody>
          {sites.map((s, i) => {
            const siteId = getSiteId(s);
            const siteName = getSiteName(s);
            return (
              <tr
                key={siteId || i}
                className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
              >
                <td className="px-3 py-2.5 font-medium text-slate-800 whitespace-nowrap">{siteName}</td>
                <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">
                  {s.materialsCount ?? '—'}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums font-medium text-emerald-700">
                  {s.totalAmount != null ? formatINR(s.totalAmount) : '—'}
                </td>
                <td className="px-3 py-2.5 text-center">
                  <button
                    onClick={() => onViewBill(i)}
                    title={`View purchases for ${siteName}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 text-blue-600 hover:bg-blue-50 transition-colors"
                    style={{ fontSize: 'var(--font-xs)' }}
                  >
                    <ExternalLink size={12} />
                    View Bill
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="bg-slate-50 border-t border-slate-200 font-semibold">
            <td className="px-3 py-2.5 text-slate-600" style={{ fontSize: 'var(--font-xs)' }}>
              {sites.length} site(s)
            </td>
            <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">
              {sites.reduce((sum, s) => sum + (s.materialsCount ?? 0), 0)}
            </td>
            <td className="px-3 py-2.5 text-right tabular-nums text-emerald-700">
              {formatINR(sites.reduce((sum, s) => sum + Number(s.totalAmount ?? 0), 0))}
            </td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
