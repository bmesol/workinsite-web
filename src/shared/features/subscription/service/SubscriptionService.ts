import { useAPIHelper } from "@/shared/helpers/ApiHelper";
import type {
  TrialStatus,
  SubscriptionLimits,
  SiteResourceUsage,
  SiteAddOn,
  PricingCatalog,
} from "../DTOs/SubscriptionProps";

const useSubscriptionService = () => {
  const baseUrl = import.meta.env.VITE_SUBSCRIPTION_SERVICE_BASE_URL || "";
  const apiHelper = useAPIHelper(baseUrl, true);

  const getTrialStatus = async (): Promise<TrialStatus | null> => {
    const { data } = await apiHelper.get<TrialStatus>(
      "subscriptions/trial-status",
      false,
    );
    return data || null;
  };

  // 404 means no active subscription — callers should catch and treat as null.
  const getActiveLimits = async (
    siteId: number,
  ): Promise<SubscriptionLimits | null> => {
    const { data } = await apiHelper.get<SubscriptionLimits>(
      `subscriptions/active/limits?siteId=${siteId}`,
      false,
    );
    return data || null;
  };

  // Returns [] when nothing is allocated for the site yet.
  const getSiteResourceUsage = async (
    siteId: number,
  ): Promise<SiteResourceUsage | null> => {
    const { data } = await apiHelper.get<SiteResourceUsage[]>(
      `purchase/site-resource-usage?siteId=${siteId}`,
      false,
    );
    const rows = Array.isArray(data) ? data : [];
    return rows[0] ?? null;
  };

  const getSiteAddOns = async (siteId: number): Promise<SiteAddOn[]> => {
    const { data } = await apiHelper.get<SiteAddOn[]>(
      `site-add-ons?siteId=${siteId}`,
      false,
    );
    return Array.isArray(data) ? data : [];
  };

  // GET /pricing-tiers/catalog — active access levels + add-on catalog.
  const getPricingCatalog = async (): Promise<PricingCatalog | null> => {
    const { data } = await apiHelper.get<PricingCatalog>("pricing-tiers/catalog", false);
    return data || null;
  };

  return {
    getTrialStatus,
    getActiveLimits,
    getSiteResourceUsage,
    getSiteAddOns,
    getPricingCatalog,
  };
};

export { useSubscriptionService };
