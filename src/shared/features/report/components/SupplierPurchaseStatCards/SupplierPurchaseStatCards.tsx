import { type LucideIcon } from 'lucide-react';

interface StatCardConfig {
  label: string;
  value: string;
  icon?: LucideIcon;
  card: string;
  iconWrap: string;
  iconColor: string;
  labelColor: string;
}

function StatCard({ c }: { c: StatCardConfig }) {
  const Icon = c.icon;
  return (
    <div className={`flex items-center gap-3 rounded-xl border px-4 py-3 w-full ${c.card}`}>
      {Icon && (
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${c.iconWrap}`}>
          <Icon size={18} className={c.iconColor} />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className={`font-semibold leading-tight ${c.labelColor}`} style={{ fontSize: 'var(--font-xs)' }}>
          {c.label}
        </p>
        <p
          className="font-bold text-slate-800 leading-tight tabular-nums whitespace-nowrap overflow-hidden text-ellipsis"
          style={{ fontSize: 'var(--font-xl)' }}
        >
          {c.value}
        </p>
      </div>
    </div>
  );
}

interface SupplierPurchaseStatCardsProps {
  cards: StatCardConfig[];
}

export function SupplierPurchaseStatCards({ cards }: SupplierPurchaseStatCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-5 gap-3 px-4 py-3 mt-2">
      {cards.map((c) => (
        <StatCard key={c.label} c={c} />
      ))}
    </div>
  );
}

export type { StatCardConfig };
