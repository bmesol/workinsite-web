import { SiteGetStartedPage } from "../site-get-started/SiteGetStartedPage";
import { Actions, Header } from "@/shared/components/Header/Header";
import { Button } from "@/shared/components/ui/button";
import { SiteCard } from "../../components/SiteCard/SiteCard";
import { SiteCardSkeleton } from "../../components/SiteCard/SiteCardSkeleton";
import { useNavigate } from "react-router-dom";
import { SitesUrls } from "../../utils/urls";
import { useSiteList, type AccessLevelFilter } from "./useSiteList";
import { SearchBar } from "@/shared/components/SearchBar/SearchBar";
import { SearchBarSkeleton } from "@/shared/components/SearchBar/SearchBarSkeleton";
import { useLanguage } from '@/shared/hooks/useLanguageContext';
import { usePermission } from '@/shared/hooks/usePermission';
import { SiteStatusLegend } from "../../components/SiteStatusLegend/SiteStatusLegend";
import { ListPageHeaderSkeleton } from "@/shared/components/Header/ListPageHeaderSkeleton";
import { SubscriptionBanner } from "@/shared/features/subscription/components/SubscriptionBanner/SubscriptionBanner";
import type { AccessLevelKey } from "@/shared/features/subscription/DTOs/SubscriptionProps";
import type { PaymentFilter } from "../../utils/sitePayment";
import { isSiteLocked } from "../../utils/siteAccess";

// ── Filter chip definitions ───────────────────────────────────────────────────
// Order matches mobile (2026-12-11): attention states first, lower-urgency last.
type PaymentChipDef = { kind: "payment"; key: "unpaid" | "paid"; label: string };
type AccessChipDef  = { kind: "access";  key: AccessLevelKey;    label: string };
type ChipDef = PaymentChipDef | AccessChipDef;

const FILTER_CHIPS: ChipDef[] = [
  { kind: "payment", key: "unpaid",     label: "Unpaid"      },
  { kind: "access",  key: "FullAccess", label: "Full Access" },
  { kind: "access",  key: "ReadOnly",   label: "Read-Only"   },
  { kind: "access",  key: "Archived",   label: "No Access"   },
  { kind: "payment", key: "paid",       label: "Paid"        },
  { kind: "access",  key: "Trial",      label: "Trial"       },
];

// Active access chip: outlined in the level's colour (not filled — avoids
// Trial's near-black ink looking like a disabled button).
const ACCESS_CHIP_ACTIVE: Record<AccessLevelKey, { border: string; text: string }> = {
  FullAccess: { border: "border-green-500",  text: "text-green-700"  },
  ReadOnly:   { border: "border-blue-500",   text: "text-blue-700"   },
  Archived:   { border: "border-gray-400",   text: "text-gray-500"   },
  Trial:      { border: "border-[#8B5A2B]",  text: "text-[#6B4423]"  },
};

// ── Page ─────────────────────────────────────────────────────────────────────
const SiteListPage = () => {
  const { t } = useLanguage();
  const { canEdit } = usePermission();
  const editable = canEdit("Sites");
  const navigate = useNavigate();

  const {
    siteDetails,
    handleSearch,
    searchValue,
    handleSiteSelect,
    hasSearchFilter,
    loading,
    filterLoading,
    showPayment,
    showPaymentFilter,
    paymentFilter,
    setPaymentFilter,
    accessLevelFilter,
    setAccessLevelFilter,
    paymentCounts,
    bannerSites,
    hasSites,
  } = useSiteList();

  const isAllActive = paymentFilter === "all" && accessLevelFilter === "all";

  // Client-side text search applied on top of the server-filtered + payment-filtered list.
  const filteredSiteList = siteDetails.filter((site) =>
    site.name.toLowerCase().includes(searchValue.trim().toLowerCase())
  );

  // Use hasSites (from unfiltered fetch) so a filter that returns 0 results
  // doesn't wrongly show the get-started empty state.
  if (!hasSites && !hasSearchFilter && !loading) return <SiteGetStartedPage />;

  return (
    <div className="min-h-screen w-full px-4 py-6">
      {loading ? (
        <ListPageHeaderSkeleton buttonWidths={["w-9", "w-28"]} />
      ) : (
        <Header title={t("Site List")}>
          <Actions>
            <SiteStatusLegend />
            <Button onClick={() => navigate(SitesUrls.create)} disabled={!editable}>
              {t("Create Site")}
            </Button>
          </Actions>
        </Header>
      )}

      {/* SearchBar */}
      <div className="flex justify-end mt-4 mb-4">
        <div className="w-full md:w-3/12">
          {loading ? (
            <SearchBarSkeleton />
          ) : (
            <SearchBar
              searchText={searchValue}
              setSearchText={handleSearch}
              searchCategory={t("Search sites")}
              allowAllCharacters={true}
            />
          )}
        </div>
      </div>

      {/* Subscription filter chips — only for users who can view Subscription */}
      {!loading && showPayment && (
        <div
          className="flex flex-nowrap gap-2 overflow-x-auto pb-1 mb-4"
          style={{ scrollbarWidth: "none" } as React.CSSProperties}
        >
          {/* All chip */}
          <button
            onClick={() => { setPaymentFilter("all"); setAccessLevelFilter("all"); }}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border-2 transition-colors whitespace-nowrap ${
              isAllActive
                ? "border-transparent text-white"
                : "bg-white border-gray-200 text-gray-700"
            }`}
            style={isAllActive ? { backgroundColor: "var(--primary)", borderColor: "var(--primary)" } : {}}
          >
            {t("All")}
          </button>

          {FILTER_CHIPS.map(def => {
            if (def.kind === "payment") {
              if (!showPaymentFilter) return null;
              const active = paymentFilter === def.key;
              return (
                <button
                  key={def.key}
                  onClick={() => setPaymentFilter(def.key as PaymentFilter)}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border-2 transition-colors whitespace-nowrap ${
                    active
                      ? "border-transparent text-white"
                      : "bg-white border-gray-200 text-gray-700"
                  }`}
                  style={active ? { backgroundColor: "var(--primary)", borderColor: "var(--primary)" } : {}}
                >
                  {t(def.label)} ({paymentCounts[def.key]})
                </button>
              );
            }

            // Access chip — outlined in its level colour when active.
            const active = accessLevelFilter === def.key;
            const colors = ACCESS_CHIP_ACTIVE[def.key];
            return (
              <button
                key={def.key}
                onClick={() => setAccessLevelFilter(def.key as AccessLevelFilter)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border-2 bg-white transition-colors whitespace-nowrap ${
                  active
                    ? `${colors.border} ${colors.text}`
                    : "border-gray-200 text-gray-700"
                }`}
              >
                {t(def.label)}
              </button>
            );
          })}
        </div>
      )}

      {/* Subscription banner — receives unfiltered sites so its unpaid count is accurate */}
      {!loading && <SubscriptionBanner sites={bannerSites} className="mb-4" />}

      {/* Site Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4">
        {loading || filterLoading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <SiteCardSkeleton key={i} />
          ))
        ) : !filteredSiteList.length ? (
          <div className="col-span-full flex w-full flex-col items-center justify-center py-16 px-4">
            <p className="text-center text-muted-foreground text-sm break-words">
              {t("No sites found")}
            </p>
          </div>
        ) : (
          filteredSiteList.map((site) => {
            const locked = isSiteLocked(site);
            return (
              <div
                key={site.id}
                onClick={() => { if (!locked) handleSiteSelect(site.id); }}
                className={locked ? "w-full" : "cursor-pointer w-full"}
                aria-disabled={locked || undefined}
                tabIndex={locked ? -1 : undefined}
              >
                <SiteCard site={site} locked={locked} />
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export { SiteListPage };
