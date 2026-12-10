import { useState, useEffect } from 'react';
import { History, Package, AlertCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/shared/components/ui/dialog';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { useMaterialPurchaseHistoryService } from '../../service/MaterialPurchaseHistoryService';
import type { MaterialPurchaseHistoryRecord } from '../../service/MaterialPurchaseHistoryService';
import { formatINR } from '@/shared/utils/formatters';

interface PurchaseHistoryModalProps {
  open: boolean;
  onClose: () => void;
  materialId: number;
  materialName: string;
}

function HistorySkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex gap-3 px-2 py-2.5 border-b border-slate-100 dark:border-[var(--border)]">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-20" />
        </div>
      ))}
    </div>
  );
}

export function PurchaseHistoryModal({
  open,
  onClose,
  materialId,
  materialName,
}: PurchaseHistoryModalProps) {
  const service = useMaterialPurchaseHistoryService();
  const [records, setRecords] = useState<MaterialPurchaseHistoryRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError(null);
    service
      .getMaterialPurchaseHistory(materialId)
      .then((data) => setRecords(data))
      .catch(() => {
        setError('Failed to load purchase history. Please try again.');
        setRecords([]);
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, materialId]);

  const th = 'px-2 py-2.5 font-semibold text-slate-600 dark:text-slate-400 whitespace-nowrap';
  const thStyle = { fontSize: 'var(--font-xs)' };

  return (
    <Dialog open={open} onOpenChange={(val) => !val && onClose()}>
      <DialogContent className="sm:max-w-2xl bg-white dark:bg-[var(--card)] flex flex-col max-h-[80vh] gap-0 p-0 overflow-hidden">
        <DialogHeader className="px-5 pt-5 pb-3 border-b border-slate-100 dark:border-[var(--border)] shrink-0">
          <div className="flex items-center gap-2 pr-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center shrink-0">
              <History size={15} className="text-indigo-600 dark:text-indigo-400" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="font-semibold text-slate-800 dark:text-[var(--foreground)] leading-tight" style={{ fontSize: 'var(--font-md)' }}>
                Purchase History
              </DialogTitle>
              <p className="text-slate-500 dark:text-slate-400 truncate leading-tight mt-0.5" style={{ fontSize: 'var(--font-xs)' }}>
                {materialName}
              </p>
            </div>
          </div>
          <DialogDescription className="sr-only">
            Purchase history records for {materialName}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {loading ? (
            <HistorySkeleton />
          ) : error ? (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20 px-4 py-3 text-red-700 dark:text-red-400">
              <AlertCircle size={16} className="shrink-0" />
              <span style={{ fontSize: 'var(--font-sm)' }}>{error}</span>
            </div>
          ) : records.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <Package size={40} className="mb-3 opacity-30" />
              <p className="font-semibold text-slate-500 dark:text-slate-400" style={{ fontSize: 'var(--font-sm)' }}>
                No purchase history
              </p>
              <p className="mt-1 text-center" style={{ fontSize: 'var(--font-xs)' }}>
                No purchase records found for this material
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-[var(--border)] overflow-hidden">
              <table className="w-full border-collapse" style={{ fontSize: 'var(--font-sm)' }}>
                <thead>
                  <tr className="bg-slate-50 dark:bg-[var(--muted)] border-b border-slate-200 dark:border-[var(--border)]">
                    <th className={`${th} text-left`} style={thStyle}>Date</th>
                    <th className={`${th} text-left`} style={thStyle}>Bill No.</th>
                    <th className={`${th} text-right`} style={thStyle}>Quantity</th>
                    <th className={`${th} text-right`} style={thStyle}>Rate (₹)</th>
                    <th className={`${th} text-right`} style={thStyle}>Addl. Charges (₹)</th>
                    <th className={`${th} text-right`} style={thStyle}>Discount (₹)</th>
                    <th className={`${th} text-right`} style={thStyle}>Total (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((rec, i) => (
                    <tr
                      key={i}
                      className="border-b border-slate-100 dark:border-[var(--border)] hover:bg-slate-50 dark:hover:bg-[var(--muted)] transition-colors last:border-0"
                    >
                      <td className="px-2 py-2.5 whitespace-nowrap tabular-nums text-slate-700 dark:text-[var(--foreground)]">
                        {rec.date}
                      </td>
                      <td className="px-2 py-2.5 text-slate-600 dark:text-[var(--foreground)] whitespace-nowrap">
                        {rec.billNumber || '—'}
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-slate-700 dark:text-[var(--foreground)]">
                        {Number(rec.quantity || 0).toLocaleString('en-IN')}
                        {rec.unit && (
                          <span className="ml-1 text-slate-400" style={{ fontSize: 'var(--font-xs)' }}>
                            {rec.unit}
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums font-medium text-emerald-700 dark:text-emerald-400">
                        {formatINR(rec.rate)}
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-slate-700 dark:text-[var(--foreground)]">
                        {formatINR(rec.additionalCharges)}
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-slate-700 dark:text-[var(--foreground)]">
                        {formatINR(rec.discount)}
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums font-medium text-emerald-700 dark:text-emerald-400">
                        {formatINR(rec.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
