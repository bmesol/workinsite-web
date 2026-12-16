import type { Site } from "../DTOs/SiteProps";

type PaymentFilter = 'all' | 'unpaid' | 'paid';
type PaymentInfo = Pick<Site, 'isPaidForCurrentMonth'>;

// Only an explicit false is unpaid. A missing value (older API response) is unknown,
// so the site gets no label rather than a wrong one.
const isUnpaid = (site: PaymentInfo) => site.isPaidForCurrentMonth === false;
const isPaid   = (site: PaymentInfo) => site.isPaidForCurrentMonth === true;

const matchesPaymentFilter = (site: PaymentInfo, filter: PaymentFilter) =>
  filter === 'all' || (filter === 'unpaid' ? isUnpaid(site) : isPaid(site));

// Unpaid sites first; within each group the server's order is kept.
const unpaidFirst = <S extends PaymentInfo>(sites: S[]): S[] => [
  ...sites.filter(isUnpaid),
  ...sites.filter(site => !isUnpaid(site)),
];

const countByPayment = (sites: PaymentInfo[]): Record<PaymentFilter, number> => ({
  all:    sites.length,
  unpaid: sites.filter(isUnpaid).length,
  paid:   sites.filter(isPaid).length,
});

export { countByPayment, isPaid, isUnpaid, matchesPaymentFilter, unpaidFirst };
export type { PaymentFilter };
