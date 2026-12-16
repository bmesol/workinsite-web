import { useSiteService } from "../../service/SiteService";
import { useNavigate } from "react-router-dom";
import { SitesUrls } from "../../utils/urls";
import type { Site } from "../../DTOs/SiteProps";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePermission } from "@/shared/hooks/usePermission";
import {
  countByPayment,
  matchesPaymentFilter,
  unpaidFirst,
  type PaymentFilter,
} from "../../utils/sitePayment";
import {
  SiteAccessLevel,
  type AccessLevelKey,
} from "@/shared/features/subscription/DTOs/SubscriptionProps";

type AccessLevelFilter = AccessLevelKey | "all";

const useSiteList = () => {
  const navigate = useNavigate();
  const siteService = useSiteService();
  const { canView } = usePermission();
  // Payment state and access level are billing info — only shown when user can see Subscription.
  const showPayment = canView("Subscription");

  const [allSites, setAllSites] = useState<Site[]>([]);
  // Sticky: only ever updated from an unfiltered ('all') fetch, so an access-level filter
  // that returns zero sites doesn't wrongly trigger the get-started empty state.
  const [hasAnySites, setHasAnySites] = useState(false);
  // False until the first successful load, so bannerSites is not prematurely passed to the banner.
  const [sitesLoaded, setSitesLoaded] = useState(false);
  const [hasSearchFilter, setHasSearchFilter] = useState<boolean>(false);
  const [searchValue, setSearchValue] = useState("");
  const [loading, setLoading] = useState(true);
  const [filterLoading, setFilterLoading] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("all");
  const [accessLevelFilter, setAccessLevelFilter] = useState<AccessLevelFilter>("all");

  const isFirstMount = useRef(true);

  // Initial load — shows full page skeleton.
  useEffect(() => {
    const initialLoad = async () => {
      setLoading(true);
      try {
        const data = await siteService.getSites({});
        const list = data ?? [];
        setAllSites(list);
        setSitesLoaded(true);
        setHasAnySites(list.length > 0);
      } finally {
        setLoading(false);
      }
    };
    initialLoad();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Re-fetch when access level filter changes (skip initial mount).
  // Shows a grid-only skeleton; header and chips remain visible.
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    const loadFiltered = async () => {
      setFilterLoading(true);
      setSearchValue("");
      setHasSearchFilter(false);
      try {
        const params = accessLevelFilter !== "all"
          ? { accessLevel: SiteAccessLevel[accessLevelFilter] }
          : {};
        const data = await siteService.getSites(params);
        setAllSites(data ?? []);
      } finally {
        setFilterLoading(false);
      }
    };
    loadFiltered();
  }, [accessLevelFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  // Search: server-side, respects current access level filter.
  const handleSearch = async (searchString: string) => {
    setSearchValue(searchString);
    setSearchLoading(true);
    try {
      const params: { searchString?: string; accessLevel?: number } = {};
      if (searchString) params.searchString = searchString;
      if (accessLevelFilter !== "all") params.accessLevel = SiteAccessLevel[accessLevelFilter];
      const data = await siteService.getSites(params);
      setAllSites(data ?? []);
      setHasSearchFilter(searchString !== "");
    } finally {
      setSearchLoading(false);
    }
  };

  // Counts follow the server-returned list (after access-level filter), so each
  // payment chip shows how many it would display within the current access filter.
  const paymentCounts = useMemo(() => countByPayment(allSites), [allSites]);

  // Payment chips are hidden when every site is paid and no payment filter is active.
  const showPaymentFilter = showPayment && (paymentCounts.unpaid > 0 || paymentFilter !== "all");

  // Apply client-side payment filter and float unpaid sites to the top.
  const siteDetails = useMemo(() => {
    if (!showPayment) return allSites;
    return unpaidFirst(allSites.filter(site => matchesPaymentFilter(site, paymentFilter)));
  }, [allSites, paymentFilter, showPayment]);

  // The banner needs ALL sites (unfiltered) to report the correct unpaid count.
  // When an access-level filter is active, pass null so the banner either hides
  // or shows trial-only state — matching mobile bannerSites safety rule.
  const bannerSites = sitesLoaded && accessLevelFilter === "all" ? allSites : null;

  const handleSiteSelect = (id: number) => navigate(SitesUrls.edit(id));

  return {
    siteDetails,
    handleSearch,
    searchValue,
    handleSiteSelect,
    hasSearchFilter,
    loading,
    filterLoading,
    searchLoading,
    showPayment,
    showPaymentFilter,
    paymentFilter,
    setPaymentFilter,
    accessLevelFilter,
    setAccessLevelFilter,
    paymentCounts,
    bannerSites,
    hasSites: hasAnySites,
  };
};

export { useSiteList };
export type { AccessLevelFilter };
