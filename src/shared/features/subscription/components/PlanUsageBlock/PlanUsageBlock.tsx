import { useEffect, useState } from "react";
import { Cloud, MapPin } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useSubscriptionService } from "../../service/SubscriptionService";
import { useLanguage } from "@/shared/hooks/useLanguageContext";
import { usePermission } from "@/shared/hooks/usePermission";
import type { SiteResourceUsage } from "../../DTOs/SubscriptionProps";
import { SubscribeDialog } from "../SubscribeDialog/SubscribeDialog";

// ── Single usage row ──────────────────────────────────────────────────────────

const UsageRow = ({
  icon,
  iconBg,
  label,
  used,
  total,
  remaining,
  unitLabel,
  pct,
}: {
  icon: React.ReactNode;
  iconBg: string;
  label: string;
  used: number;
  total: number;
  remaining: number;
  unitLabel: string;
  pct: number;
}) => {
  const clamped = Math.min(Math.max(pct, 0), 100);
  const danger  = clamped >= 90;
  const warn    = clamped >= 70;

  const fillColor  = danger ? "bg-red-500" : warn ? "bg-orange-400" : "bg-green-500";
  const badgeClass = danger
    ? "bg-red-50 text-red-600 border-red-200"
    : warn
      ? "bg-orange-50 text-orange-600 border-orange-200"
      : "bg-green-50 text-green-700 border-green-200";

  const pctLabel = clamped < 1 ? "< 1%" : `${Math.round(clamped)}%`;

  return (
    <div className="flex items-start gap-3">
      {/* Icon */}
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconBg}`}>
        {icon}
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col gap-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-gray-700">{label}</span>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-sm text-gray-400">
              {remaining.toLocaleString("en-IN")} {unitLabel} left
            </span>
            <span
              className={`text-sm font-semibold px-1.5 py-0.5 rounded-full border ${badgeClass}`}
            >
              {pctLabel}
            </span>
          </div>
        </div>

        <div className="h-2.5 w-full bg-gray-200 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${fillColor}`}
            style={{ width: `${clamped}%` }}
          />
        </div>

        <span className="text-sm text-gray-400">
          {used.toLocaleString("en-IN")} / {total.toLocaleString("en-IN")} {unitLabel}
        </span>
      </div>
    </div>
  );
};

// ── Empty row (unpaid / no allocation) ───────────────────────────────────────

const EmptyRow = ({
  icon,
  iconBg,
  label,
  message,
}: {
  icon: React.ReactNode;
  iconBg: string;
  label: string;
  message: string;
}) => (
  <div className="flex items-start gap-3">
    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconBg}`}>
      {icon}
    </div>
    <div className="flex-1 flex flex-col gap-1 min-w-0">
      <span className="text-sm font-semibold text-gray-700">{label}</span>
      <div className="h-2.5 w-full bg-gray-200 rounded-full" />
      <span className="text-sm text-gray-400">{message}</span>
    </div>
  </div>
);

// ── Plan usage block ──────────────────────────────────────────────────────────

interface PlanUsageBlockProps {
  siteId: number;
  isPaid?: boolean;
}

const PlanUsageBlock = ({ siteId, isPaid = false }: PlanUsageBlockProps) => {
  const { t } = useLanguage();
  const { canEdit } = usePermission();
  const editable = canEdit("Subscription");
  const subscriptionService = useSubscriptionService();

  const [usage, setUsage]                 = useState<SiteResourceUsage | null>(null);
  const [loading, setLoading]             = useState(true);
  const [subscribeOpen, setSubscribeOpen] = useState(false);

  useEffect(() => {
    if (!siteId) return;
    setLoading(true);
    subscriptionService
      .getSiteResourceUsage(siteId)
      .then(setUsage)
      .catch(() => setUsage(null))
      .finally(() => setLoading(false));
  }, [siteId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Loading skeleton ───────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 mb-6 animate-pulse">
        <div className="flex items-start justify-between mb-4">
          <div className="flex flex-col gap-1.5">
            <div className="h-4 w-20 bg-gray-200 rounded" />
            <div className="h-3 w-40 bg-gray-200 rounded" />
          </div>
          <div className="h-9 w-20 bg-gray-200 rounded-md" />
        </div>
        <div className="flex flex-col gap-4">
          <div className="h-12 bg-gray-200 rounded-lg" />
          <div className="h-12 bg-gray-200 rounded-lg" />
        </div>
      </div>
    );
  }

  // ── Main render ────────────────────────────────────────────────────────────
  return (
    <>
      <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 mb-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-base font-bold text-gray-700">{t("Plan usage")}</p>
            <p className="text-sm text-gray-400 mt-0.5">
              {t("Storage and GPS for this site")}
            </p>
          </div>
          {editable && usage && isPaid && (
            <Button size="sm" onClick={() => setSubscribeOpen(true)}>
              {t("Add-ons")}
            </Button>
          )}
        </div>

        {/* Rows */}
        {usage ? (
          <div className="flex flex-col gap-4">
            <UsageRow
              icon={<Cloud className="w-4 h-4 text-blue-500" />}
              iconBg="bg-blue-50"
              label={t("Storage")}
              used={parseFloat(usage.usedStorageGb.toFixed(2))}
              total={parseFloat(usage.allocatedStorageGb.toFixed(2))}
              remaining={parseFloat(usage.remainingStorageGb.toFixed(2))}
              unitLabel="GB"
              pct={usage.usedStoragePercentage}
            />
            {usage.geoApiCallLimit > 0 && (
              <UsageRow
                icon={<MapPin className="w-4 h-4 text-purple-500" />}
                iconBg="bg-purple-50"
                label={t("GPS API Calls")}
                used={usage.geoApiCallsUsed}
                total={usage.geoApiCallLimit}
                remaining={usage.remainingGeoApiCalls}
                unitLabel={t("calls")}
                pct={usage.geoApiUsedPercentage}
              />
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <EmptyRow
              icon={<Cloud className="w-4 h-4 text-blue-500" />}
              iconBg="bg-blue-50"
              label={t("Storage")}
              message={t("No storage allocated for this site")}
            />
            <div className="border-t border-gray-200" />
            <EmptyRow
              icon={<MapPin className="w-4 h-4 text-purple-500" />}
              iconBg="bg-purple-50"
              label={t("GPS API calls")}
              message={t("GPS is not included for this site")}
            />
          </div>
        )}
      </div>

      <SubscribeDialog variant="addons" open={subscribeOpen} onClose={() => setSubscribeOpen(false)} />
    </>
  );
};

export { PlanUsageBlock };
