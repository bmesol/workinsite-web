import { useEffect, useState } from "react";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent } from "@/shared/components/ui/card";
import { useSubscriptionService } from "../../service/SubscriptionService";
import { useLanguage } from "@/shared/hooks/useLanguageContext";
import { usePermission } from "@/shared/hooks/usePermission";
import {
  normalizeServerLevel,
  ACCESS_LEVEL_LABEL,
  ACCESS_LEVEL_BADGE,
  deriveSitePlanState,
} from "../../utils/accessLevel";
import type {
  SubscriptionLimits,
  SiteResourceUsage,
} from "../../DTOs/SubscriptionProps";
import { SubscribeDialog } from "../SubscribeDialog/SubscribeDialog";

// ── Helpers ───────────────────────────────────────────────────────────────────

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

const toDate = (value: string | null | undefined): Date | null => {
  if (!value) return null;
  const parts = DATE_ONLY.exec(value);
  const date = parts
    ? new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]))
    : new Date(value.replace(/(\.\d{3})\d+/, "$1"));
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatDate = (value: string | null | undefined): string | null => {
  const date = toDate(value);
  if (!date) return null;
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatRupees = (amount: number) =>
  `₹${Math.round(amount).toLocaleString("en-IN")}`;

// ── Usage progress bar ────────────────────────────────────────────────────────

const UsageBar = ({
  label,
  used,
  total,
  pct,
  unitLabel,
}: {
  label: string;
  used: number;
  total: number;
  pct: number;
  unitLabel: string;
}) => {
  const clamped = Math.min(Math.max(pct, 0), 100);
  const danger = clamped >= 90;
  const warn = clamped >= 70;

  const fillColor = danger
    ? "bg-red-500"
    : warn
      ? "bg-orange-400"
      : "bg-green-500";

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-gray-600">{label}</span>
        <span className="text-xs text-gray-500">
          {used.toLocaleString("en-IN")} / {total.toLocaleString("en-IN")}{" "}
          {unitLabel}
        </span>
      </div>
      <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${fillColor}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
      <span className="text-xs text-gray-400 text-right">
        {Math.round(clamped)}% {used >= total ? "— full" : "used"}
      </span>
    </div>
  );
};

// ── Main component ────────────────────────────────────────────────────────────

interface SiteSubscriptionPanelProps {
  siteId: number;
  isPaidForCurrentMonth?: boolean | null;
}

const SiteSubscriptionPanel = ({
  siteId,
  isPaidForCurrentMonth,
}: SiteSubscriptionPanelProps) => {
  const { t } = useLanguage();
  const { canEdit } = usePermission();
  const editable = canEdit("Subscription");
  const subscriptionService = useSubscriptionService();

  const [limits, setLimits] = useState<SubscriptionLimits | null>(null);
  const [usage, setUsage] = useState<SiteResourceUsage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogKind, setDialogKind] = useState<"subscribe" | "addons" | null>(null);

  useEffect(() => {
    if (!siteId) return;
    setLoading(true);
    setError(null);

    Promise.all([
      subscriptionService
        .getActiveLimits(siteId)
        .catch((err: unknown) => {
          // 404 = no active subscription — treat as null, not an error.
          const status = (err as { response?: { status?: number } })?.response
            ?.status;
          if (status === 404) return null;
          throw err;
        }),
      subscriptionService.getSiteResourceUsage(siteId).catch(() => null),
    ])
      .then(([limitsData, usageData]) => {
        setLimits(limitsData);
        setUsage(usageData);
      })
      .catch(() => {
        setError(t("Could not load subscription details."));
      })
      .finally(() => setLoading(false));
  }, [siteId]); // eslint-disable-line react-hooks/exhaustive-deps

  const accessLevelKey = normalizeServerLevel(limits?.accessLevel ?? null);
  const planState = deriveSitePlanState({
    accessLevel: accessLevelKey,
    isPaidForCurrentMonth,
    isTrial: !!limits?.isTrial,
  });
  const badge = accessLevelKey ? ACCESS_LEVEL_BADGE[accessLevelKey] : null;
  const planLabel = accessLevelKey
    ? t(ACCESS_LEVEL_LABEL[accessLevelKey])
    : planState === "active"
      ? t("Active plan")
      : t("No paid plan");

  if (loading) {
    return (
      <Card className="mt-4">
        <CardContent className="flex flex-col gap-4">
          <div className="h-4 bg-gray-100 rounded animate-pulse w-1/3" />
          <div className="h-3 bg-gray-100 rounded animate-pulse w-2/3" />
          <div className="h-2 bg-gray-100 rounded-full animate-pulse" />
          <div className="h-2 bg-gray-100 rounded-full animate-pulse" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="mt-4">
        <CardContent>
          <p className="text-sm text-red-500">{error}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mt-4">
      <CardContent className="flex flex-col gap-5">
        {/* ── Section title ── */}
        <p
          className="font-bold text-gray-500 uppercase tracking-widest"
          style={{ fontSize: "var(--font-xs)" }}
        >
          {t("Subscription")}
        </p>

        {/* ── Plan header ── */}
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-lg"
            style={{
              background: "var(--primary)14",
              color: "var(--primary)",
            }}
          >
            {planState === "active" ? "🏢" : "🔒"}
          </div>
          <div className="flex-1 min-w-0">
            <p
              className="text-xs text-gray-400 font-medium uppercase tracking-wide"
            >
              {t("Current plan")}
            </p>
            <div className="flex items-center gap-2 mt-0.5">
              <p
                className="font-semibold text-gray-800"
                style={{ fontSize: "var(--font-sm)" }}
              >
                {planLabel}
              </p>
              {badge && (
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${badge.bg} ${badge.text} ${badge.border}`}
                >
                  {planLabel}
                </span>
              )}
            </div>
          </div>
          {editable && (
            <Button onClick={() => setDialogKind("addons")}>
              {t("Add-ons")}
            </Button>
          )}
        </div>

        {/* ── Plan not active notice ── */}
        {(planState === "notSubscribed" || planState === "trial") && (
          <div className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 flex flex-col gap-3">
            <div className="flex items-start gap-2">
              <span className="text-orange-500 text-base mt-0.5 shrink-0">ℹ</span>
              <p className="text-sm text-orange-700 leading-relaxed">
                {t(
                  "Add-ons are available once this site is on a paid plan. Subscribe to continue.",
                )}
              </p>
            </div>
            {editable && (
              <Button className="w-full" onClick={() => setDialogKind("subscribe")}>
                {t("Subscribe")}
              </Button>
            )}
          </div>
        )}

        {planState === "archived" && (
          <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 flex items-start gap-2">
            <span className="text-gray-400 text-base mt-0.5 shrink-0">⏸</span>
            <p className="text-sm text-gray-500 leading-relaxed">
              {t("This site has No Access. Features are suspended.")}
            </p>
          </div>
        )}

        {/* ── Plan includes row ── */}
        {planState === "active" && limits && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-gray-400 font-medium">
              {t("Includes")}
            </span>
            {limits.storagePerSiteGb != null && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-medium border border-blue-100">
                ☁ {limits.storagePerSiteGb} GB {t("storage")}
              </span>
            )}
            {limits.gpsHitsPerSite != null && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 text-xs font-medium border border-purple-100">
                📍 {limits.gpsHitsPerSite.toLocaleString("en-IN")}{" "}
                {t("GPS hits")}
              </span>
            )}
          </div>
        )}

        {/* ── Subscription period ── */}
        {limits && (
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-gray-50 border border-gray-100 px-3 py-2.5">
              <p className="text-xs text-gray-400 font-medium">
                {t("Start date")}
              </p>
              <p
                className="font-semibold text-gray-700 mt-0.5"
                style={{ fontSize: "var(--font-xs)" }}
              >
                {formatDate(limits.startDate) ?? "—"}
              </p>
            </div>
            <div className="rounded-xl bg-gray-50 border border-gray-100 px-3 py-2.5">
              <p className="text-xs text-gray-400 font-medium">
                {t("Plan type")}
              </p>
              <p
                className="font-semibold text-gray-700 mt-0.5"
                style={{ fontSize: "var(--font-xs)" }}
              >
                {limits.isTrial ? t("Free Trial") : t("Paid")}
              </p>
            </div>
          </div>
        )}

        {/* ── Storage usage ── */}
        {usage && (
          <div className="flex flex-col gap-4 p-4 rounded-xl bg-gray-50 border border-gray-100">
            <p
              className="font-semibold text-gray-600"
              style={{ fontSize: "var(--font-xs)" }}
            >
              {t("Usage")}
            </p>
            <UsageBar
              label={t("Storage")}
              used={parseFloat(usage.usedStorageGb.toFixed(2))}
              total={parseFloat(usage.allocatedStorageGb.toFixed(2))}
              pct={usage.usedStoragePercentage}
              unitLabel="GB"
            />
            {usage.geoApiCallLimit > 0 && (
              <UsageBar
                label={t("GPS API Calls")}
                used={usage.geoApiCallsUsed}
                total={usage.geoApiCallLimit}
                pct={usage.geoApiUsedPercentage}
                unitLabel={t("calls")}
              />
            )}
          </div>
        )}

        {!usage && planState === "active" && (
          <div className="rounded-xl bg-gray-50 border border-gray-100 px-4 py-3">
            <p className="text-xs text-gray-400">{t("No usage data yet.")}</p>
          </div>
        )}

      </CardContent>

      <SubscribeDialog
        variant={dialogKind ?? "subscribe"}
        open={dialogKind !== null}
        onClose={() => setDialogKind(null)}
      />
    </Card>
  );
};

export { SiteSubscriptionPanel };
