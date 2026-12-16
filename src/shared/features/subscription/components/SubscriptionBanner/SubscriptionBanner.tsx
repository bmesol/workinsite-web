import { useEffect, useMemo, useState } from "react";
import { CircleAlert } from "lucide-react";
import { useSubscriptionService } from "../../service/SubscriptionService";
import { useSiteService } from "@/shared/features/sites/service/SiteService";
import { usePermission } from "@/shared/hooks/usePermission";
import { useLanguage } from "@/shared/hooks/useLanguageContext";
import { toTrialBannerState } from "../../utils/trialBannerState";
import type { TrialStatus } from "../../DTOs/SubscriptionProps";
import type { BannerSite } from "../../utils/trialBannerState";
import { SubscribeDialog } from "../SubscribeDialog/SubscribeDialog";

// ── Main banner ───────────────────────────────────────────────────────────────

interface SubscriptionBannerProps {
  /** Site list from the parent if already loaded — avoids a duplicate fetch. */
  sites?: BannerSite[] | null;
  className?: string;
}

const SubscriptionBanner = ({ sites, className }: SubscriptionBannerProps) => {
  const { t } = useLanguage();
  const { canEdit } = usePermission();
  const allowed = canEdit("Subscription");

  const subscriptionService = useSubscriptionService();
  const siteService = useSiteService();

  const [trial, setTrial] = useState<TrialStatus | null>(null);
  const [ownSites, setOwnSites] = useState<BannerSite[] | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const loadsOwnSites = sites === undefined;

  useEffect(() => {
    if (!allowed) return;

    subscriptionService.getTrialStatus().then(setTrial).catch(() => {
      setTrial(null);
    });

    if (loadsOwnSites) {
      siteService
        .getSites({})
        .then((data) => {
          setOwnSites(Array.isArray(data) ? (data as BannerSite[]) : null);
        })
        .catch(() => setOwnSites(null));
    }
  }, [allowed, loadsOwnSites]); // eslint-disable-line react-hooks/exhaustive-deps

  const state = useMemo(
    () => toTrialBannerState(trial, loadsOwnSites ? ownSites : (sites ?? null)),
    [trial, ownSites, sites, loadsOwnSites],
  );

  if (!allowed || !state) return null;

  const isAlert = state.kind === "ended" || state.kind === "unpaid";

  let title = "";
  let message = "";

  switch (state.kind) {
    case "ended":
      title = t("Your free trial has ended");
      message = t("Subscribe to restore Full Access to your sites.");
      break;
    case "unpaid": {
      const count = state.siteNames.length;
      title = `${count} ${t(count === 1 ? "site is unpaid" : "sites are unpaid")}`;
      message = state.siteNames.join(", ");
      break;
    }
    case "noSites":
      title =
        state.daysRemaining !== null
          ? `${t("Free trial")} · ${state.daysRemaining} ${t(state.daysRemaining === 1 ? "day left" : "days left")}`
          : t("You are on the free trial");
      message = t("Create your first site to get started. No payment needed.");
      break;
    default:
      title =
        state.daysRemaining !== null
          ? `${t("Free trial")} · ${state.daysRemaining} ${t(state.daysRemaining === 1 ? "day left" : "days left")}`
          : t("You are on the free trial");
      message = t("Subscribe to keep Full Access and add more sites.");
  }

  // ── Unpaid variant — yellow, matches mobile ──────────────────────────────
  if (state.kind === "unpaid") {
    return (
      <>
        <div
          className={`flex items-center gap-4 border border-yellow-300 rounded-xl bg-yellow-50 p-3 md:px-5 md:py-4 ${className ?? ""}`}
        >
          <div className="w-10 h-10 md:w-12 md:h-12 rounded-lg bg-yellow-400 flex items-center justify-center shrink-0">
            <CircleAlert className="w-5 h-5 md:w-6 md:h-6 text-gray-900" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-base text-gray-900 leading-tight">
              {title}
            </p>
            <p className="text-sm text-gray-500 mt-0.5 truncate">{message}</p>
          </div>
          <button
            onClick={() => setDialogOpen(true)}
            className="shrink-0 px-5 py-2 rounded-lg font-semibold text-sm text-gray-900 bg-yellow-400 hover:bg-yellow-500 whitespace-nowrap transition-colors"
          >
            {t("Subscribe")}
          </button>
        </div>
        <SubscribeDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
      </>
    );
  }

  const bgStyle = isAlert
    ? { background: "#fff1f0", borderColor: "#fca5a5" }
    : { background: "var(--primary)14", borderColor: "var(--primary)66" };

  const iconBgStyle = isAlert
    ? { backgroundColor: "#ef4444" }
    : { backgroundColor: "var(--primary)" };

  return (
    <>
      <div
        className={`flex items-center gap-3 border rounded-2xl px-4 py-3 ${className ?? ""}`}
        style={bgStyle}
      >
        {/* Icon */}
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-white text-base"
          style={iconBgStyle}
        >
          {isAlert ? "⚠" : "⏳"}
        </div>

        {/* Body */}
        <div className="flex-1 min-w-0">
          <p
            className="font-semibold text-gray-800 leading-tight"
            style={{ fontSize: "var(--font-sm)" }}
          >
            {title}
          </p>
          <p
            className="text-gray-500 mt-0.5 truncate"
            style={{ fontSize: "var(--font-xs)" }}
          >
            {message}
          </p>
        </div>

        {/* CTA */}
        {state.kind !== "noSites" && (
          <button
            onClick={() => setDialogOpen(true)}
            className="shrink-0 px-3.5 py-1.5 rounded-xl font-semibold text-white text-xs whitespace-nowrap"
            style={{ backgroundColor: "var(--primary)" }}
          >
            {t("Subscribe")}
          </button>
        )}
      </div>

      <SubscribeDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </>
  );
};

export { SubscriptionBanner };
