// Canonical access level keys matching the backend SiteAccessLevel enum.
type AccessLevelKey = "FullAccess" | "ReadOnly" | "Archived" | "Trial";

// Add-on catalog item from GET /pricing-tiers/catalog.
interface AddOnType {
  id: number;
  name: string;
  billingType: string; // "Recurring" | "OneTime"
  storageGb: number;
  gpsHits: number;
  price: number;
  isActive: boolean;
}

interface PricingTier {
  id: number;
  name: string;
  accessLevel: AccessLevelKey;
  maxSites: number | null;
  storagePerSiteGb: number | null;
  gpsHitsPerSite: number | null;
  durationMonths: number | null;
  price: number | null;
  discountAmount: number | null;
  isActive: boolean;
}

interface PricingCatalog {
  accessLevels: PricingTier[];
  addOns: AddOnType[];
}

// Integer values confirmed by backend (2026-12-11). Used as ?AccessLevel=N in GET /sites.
const SiteAccessLevel: Record<AccessLevelKey, number> = {
  FullAccess: 1,
  ReadOnly:   2,
  Archived:   3,
  Trial:      4,
};

// GET /subscriptions/trial-status
interface TrialStatus {
  status: string | null;
  expiresAt: string | null;
  daysRemaining: number | null;
  cancelledReason: string | null;
}

// GET /purchase/site-status — sites still to pay for (server excludes paid sites).
interface SiteCurrentStatus {
  siteId: number;
  siteName: string | null;
  tenantStatus: string | null;
  siteAccessLevel: string | null;
  siteSubscriptionStatus: string | null;
  subscriptionStartDate: string | null;
  subscriptionEndDate: string | null;
  allocatedStorageGb: number | null;
  usedStorageGb: number | null;
  gpsHitLimit: number | null;
  previousAddOns: { addOnTypeId: number; addOnName: string | null }[] | null;
}

// GET /subscriptions/active/limits?siteId= — the site's current active plan.
// Returns 404 when the site has no active subscription (treat as null).
interface SubscriptionLimits {
  subscriptionId: number;
  siteId: number;
  accessLevel: string | null;
  startDate: string;
  maxSites: number | null;
  storagePerSiteGb: number | null;
  gpsHitsPerSite: number | null;
  isTrial: boolean;
}

// GET /purchase/site-resource-usage?siteId= — storage and GPS usage for one site.
// Returns [] when nothing is allocated yet; read [0] or treat as null.
interface SiteResourceUsage {
  siteId: number;
  siteName: string | null;
  allocatedStorageGb: number;
  usedStorageGb: number;
  usedStoragePercentage: number;
  remainingStorageGb: number;
  geoApiCallsUsed: number;
  geoApiCallLimit: number;
  remainingGeoApiCalls: number;
  geoApiUsedPercentage: number;
}

// GET /site-add-ons?siteId= — add-ons bought for a site.
interface SiteAddOn {
  id: number;
  siteId: number;
  addOnTypeId: number;
  addOnName: string | null;
  billingType: string | null;
  storageGbAdded: number | null;
  gpsHitsAdded: number | null;
  pricePaid: number;
  purchasedOn: string;
  isActive: boolean;
}

export { SiteAccessLevel };
export type {
  AccessLevelKey,
  AddOnType,
  PricingTier,
  PricingCatalog,
  TrialStatus,
  SiteCurrentStatus,
  SubscriptionLimits,
  SiteResourceUsage,
  SiteAddOn,
};
