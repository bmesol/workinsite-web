export type DashboardKpis = {
  totalRegistrations: number;
  activeCount: number;
  inactiveCount: number;
  totalSites: number;
  totalClients: number;
  payingCompanies: number;
  totalCollected: number;
  totalNotCollected: number;
};

export type MonthlyRegistration = {
  month: string;
  count: number;
};

export type MonthlyPayment = {
  month: string;
  collected: number;
  notCollected: number;
};

export type NeedsAttentionItem = {
  tenantId: number;
  companyName: string;
  note: string;
  paymentStatus: string;
  amountDue: number;
};

export type DashboardOverview = {
  kpis: DashboardKpis;
  registrationsChart: MonthlyRegistration[];
  paymentsChart: MonthlyPayment[];
  needsAttention: NeedsAttentionItem[];
};

export type CompanyListItem = {
  tenantId: number;
  companyName: string;
  ownerName: string;
  phone: string;
  registeredOn: string;
  isActive: boolean;
  siteCount: number;
  clientCount: number;
  userCount: number;
  plan: string;
  collected: number;
  notCollected: number;
  paymentStatus: string;
};

export type CompanyListTotals = {
  siteCount: number;
  clientCount: number;
  userCount: number;
  collected: number;
  notCollected: number;
};

export type CompanyListResponse = {
  totalCount: number;
  items: CompanyListItem[];
  totals: CompanyListTotals;
};

export type CompanyRegistrationInfo = {
  companyName: string;
  ownerName: string;
  phone: string;
  registeredOn: string;
  plan: string;
  userCount: number;
  lastActiveOn: string;
  isActive: boolean;
};

export type CompanyDetailKpis = {
  siteCount: number;
  clientCount: number;
  totalCollected: number;
  totalNotCollected: number;
};

export type CompanyClient = {
  clientName: string;
  phone: string;
  sites: string;
};

export type CompanySite = {
  siteName: string;
  clientName: string;
  workStatus: string;
  accessLevel: string;
  paymentStatus: string;
};

export type CompanyInvoice = {
  invoiceNumber: string;
  date: string;
  type: string;
  method: string;
  subtotal: number;
  gst: number;
  total: number;
  status: string;
};

export type CompanyDetail = {
  registration: CompanyRegistrationInfo;
  kpis: CompanyDetailKpis;
  clients: CompanyClient[];
  sites: CompanySite[];
  invoices: CompanyInvoice[];
};

export type ToggleStatusResponse = {
  tenantId: number;
  isActive: boolean;
};
