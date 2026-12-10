import type { Dispatch, SetStateAction } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog';
import { Label } from '@/shared/components/ui/label';
import { ComboboxField } from '@/shared/components/FormFields/ComboBoxField';
import { DateFilter } from '../DateFilter/DateFilter';
import { PaymentMethodFilterChips } from '../PaymentMethodFilterChips/PaymentMethodFilterChips';
import type { DateRange, DateRangeOption, SelectOption } from '../../DTOs/WorkerreportProps';

interface ClientTransactionReportFilterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  client: SelectOption;
  setClient: (client: SelectOption) => void;
  clientSelectOptions: SelectOption[];
  fetchClients: (text: string) => void;
  site: SelectOption;
  setSite: (site: SelectOption) => void;
  siteSelectOptions: SelectOption[];
  fetchSites: (text: string) => void;
  paymentMethod: string;
  setPaymentMethod: (method: string) => void;
  selectedOption: DateRangeOption;
  dateRange: DateRange;
  setDateRange: Dispatch<SetStateAction<DateRange>>;
  handleDateOptionChange: (option: DateRangeOption) => void;
  errors: { fromDate: string; toDate: string };
  handleSearch: () => void;
}

export function ClientTransactionReportFilterDialog({
  open,
  onOpenChange,
  client,
  setClient,
  clientSelectOptions,
  fetchClients,
  site,
  setSite,
  siteSelectOptions,
  fetchSites,
  paymentMethod,
  setPaymentMethod,
  selectedOption,
  dateRange,
  setDateRange,
  handleDateOptionChange,
  errors,
  handleSearch,
}: ClientTransactionReportFilterDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="sm:max-w-md bg-white dark:bg-[var(--card)] flex flex-col max-h-[80vh]">
        <AlertDialogHeader className="relative">
          <AlertDialogTitle>Filter Client Transaction Report</AlertDialogTitle>
          <AlertDialogDescription className="sr-only">
            Filter by client, site, payment method and date range
          </AlertDialogDescription>
          <button
            onClick={() => onOpenChange(false)}
            className="absolute top-0 right-0 p-1 rounded hover:bg-gray-100 transition-colors"
          >
            <X className="h-4 w-4 text-gray-500" />
          </button>
        </AlertDialogHeader>

        <div className="flex flex-col gap-4 overflow-y-auto flex-1 pr-1">
          <div className="space-y-1.5">
            <ComboboxField
              id="client"
              label="Client"
              items={[{ label: 'All Clients', value: '' }, ...clientSelectOptions]}
              selectedValue={client.value}
              onValueChange={(val) => {
                if (val === '') {
                  setClient({ label: '', value: '' });
                } else {
                  const found = clientSelectOptions.find((c) => c.value === val);
                  setClient({ label: found?.label ?? '', value: val });
                }
              }}
              onSearch={(val) => fetchClients(val)}
            />
          </div>

          <div className="space-y-1.5">
            <ComboboxField
              id="site"
              label="Site"
              items={[{ label: 'All Sites', value: '' }, ...siteSelectOptions]}
              selectedValue={site.value}
              onValueChange={(val) => {
                if (val === '') {
                  setSite({ label: '', value: '' });
                } else {
                  const found = siteSelectOptions.find((s) => s.value === val);
                  setSite({ label: found?.label ?? '', value: val });
                }
              }}
              onSearch={(val) => fetchSites(val)}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-base font-medium">Payment Method</Label>
            <PaymentMethodFilterChips value={paymentMethod} onChange={setPaymentMethod} />
          </div>

          <DateFilter
            selectedOption={selectedOption}
            dateRange={dateRange}
            setDateRange={setDateRange}
            onOptionChange={handleDateOptionChange}
            errors={errors}
          />
        </div>

        <AlertDialogFooter className="pt-2">
          <AlertDialogAction asChild>
            <Button
              className="w-full h-11 font-semibold"
              style={{ fontSize: 'var(--font-md)' }}
              onClick={handleSearch}
            >
              Search
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
