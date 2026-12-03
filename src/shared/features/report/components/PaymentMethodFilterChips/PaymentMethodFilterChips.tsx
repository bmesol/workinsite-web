import { PaymentMethodEnum } from '@/shared/features/transaction/DTOs/ClientTransaction';

const PAYMENT_METHOD_OPTIONS: { label: string; value: string }[] = [
  { label: 'All', value: '' },
  { label: 'Cash', value: PaymentMethodEnum.CASH },
  { label: 'Cheque', value: PaymentMethodEnum.CHEQUE },
  { label: 'Bank transfer', value: PaymentMethodEnum.BANK_TRANSFER },
  { label: 'UPI', value: PaymentMethodEnum.UPI },
];

interface PaymentMethodFilterChipsProps {
  value: string;
  onChange: (value: string) => void;
}

export function PaymentMethodFilterChips({ value, onChange }: PaymentMethodFilterChipsProps) {
  return (
    <div className="flex gap-2 flex-wrap">
      {PAYMENT_METHOD_OPTIONS.map((opt) => (
        <button
          key={opt.label}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`px-3 py-1.5 rounded-full border text-xs font-medium transition-colors ${
            value === opt.value
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-background text-slate-700 border-slate-200 hover:border-primary'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
