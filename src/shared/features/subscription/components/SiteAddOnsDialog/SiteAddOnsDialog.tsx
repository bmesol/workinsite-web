import { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { useSubscriptionService } from "../../service/SubscriptionService";
import { useLanguage } from "@/shared/hooks/useLanguageContext";
import { usePermission } from "@/shared/hooks/usePermission";
import {
  normalizeServerLevel,
  ACCESS_LEVEL_LABEL,
  deriveSitePlanState,
} from "../../utils/accessLevel";
import {
  MAX_ADD_ON_QUANTITY,
  isAddOnRestricted,
  countAddOn,
  changeAddOnQuantity,
  groupAddOns,
} from "../../utils/addOnRules";
import { SubscribeDialog } from "../SubscribeDialog/SubscribeDialog";
import type { SubscriptionLimits, SiteAddOn, AddOnType } from "../../DTOs/SubscriptionProps";
import type { SitePlanState } from "../../utils/accessLevel";

// ── Helpers ───────────────────────────────────────────────────────────────────

const formatRupees = (amount: number) =>
  `₹${Math.round(amount).toLocaleString("en-IN")}`;

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const toDate = (v: string | null | undefined): Date | null => {
  if (!v) return null;
  const p = DATE_ONLY.exec(v);
  const d = p
    ? new Date(Number(p[1]), Number(p[2]) - 1, Number(p[3]))
    : new Date(v.replace(/(\.\d{3})\d+/, "$1"));
  return Number.isNaN(d.getTime()) ? null : d;
};
const formatDate = (v: string | null | undefined) => {
  const d = toDate(v);
  return d ? d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : null;
};

// ── Add-on group header ───────────────────────────────────────────────────────

const GROUP = {
  storage: { dot: "bg-blue-500",   text: "text-blue-600"   },
  gps:     { dot: "bg-purple-500", text: "text-purple-600" },
};

const GroupHeader = ({
  category,
  label,
  first,
}: {
  category: "storage" | "gps";
  label: string;
  first?: boolean;
}) => (
  <div className={`flex items-center gap-2 mb-2 ${first ? "" : "mt-4 pt-3 border-t border-gray-100"}`}>
    <div className={`w-2 h-2 rounded-full shrink-0 ${GROUP[category].dot}`} />
    <p className={`text-xs font-semibold ${GROUP[category].text}`}>{label}</p>
  </div>
);

// ── Add-on quantity row ───────────────────────────────────────────────────────

const AddOnRow = ({
  addOn,
  quantity,
  restricted,
  disabled,
  onChange,
}: {
  addOn: AddOnType;
  quantity: number;
  restricted: boolean;
  disabled: boolean;
  onChange: (delta: 1 | -1) => void;
}) => {
  const { t } = useLanguage();
  const active   = quantity > 0;
  const locked   = disabled || restricted;
  const canRemove = !locked && quantity > 0;
  const canAdd    = !locked && quantity < MAX_ADD_ON_QUANTITY;

  const unitAmount = (qty: number) => {
    if (addOn.gpsHits)   return `${(addOn.gpsHits * qty).toLocaleString("en-IN")} ${t("GPS hits")}`;
    if (addOn.storageGb) return `${addOn.storageGb * qty} GB`;
    return null;
  };

  const billing = addOn.billingType === "Recurring" ? t("Recurring / month") : t("One-time top-up");
  const subtitle = restricted
    ? t("Full Access only")
    : active
      ? `${quantity} × ${addOn.name} = ${unitAmount(quantity) ?? ""} · ${billing}`
      : billing;

  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-colors ${restricted ? "opacity-50" : ""}`}
      style={active ? { borderColor: "var(--primary)", backgroundColor: "var(--primary)14" } : { borderColor: "#f3f4f6", backgroundColor: "#f9fafb" }}
    >
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-800">{addOn.name}</p>
        <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">{subtitle}</p>
      </div>

      <div className="flex flex-col items-end gap-1 shrink-0">
        <p className="text-sm font-semibold text-gray-700">
          {formatRupees(addOn.price * Math.max(quantity, 1))}
        </p>
        {quantity > 1 && (
          <p className="text-xs text-gray-400">
            {formatRupees(addOn.price)} {t("each")}
          </p>
        )}
        <div className="flex items-center gap-2 mt-1">
          <button
            onClick={() => onChange(-1)}
            disabled={!canRemove}
            aria-label={`${t("Remove one")} ${addOn.name}`}
            className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center text-base font-bold transition-colors ${
              canRemove ? "hover:opacity-80" : "border-gray-200 text-gray-300 cursor-not-allowed"
            }`}
            style={canRemove ? { borderColor: "var(--primary)", color: "var(--primary)" } : {}}
          >
            −
          </button>
          <span className="text-sm font-semibold text-gray-800 w-5 text-center tabular-nums">
            {quantity}
          </span>
          <button
            onClick={() => onChange(1)}
            disabled={!canAdd}
            aria-label={`${t("Add one")} ${addOn.name}`}
            className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center text-base font-bold transition-colors ${
              canAdd ? "text-white hover:opacity-90" : "border-gray-200 text-gray-300 cursor-not-allowed"
            }`}
            style={canAdd ? { backgroundColor: "var(--primary)", borderColor: "var(--primary)" } : {}}
          >
            +
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Main dialog ───────────────────────────────────────────────────────────────

interface SiteAddOnsDialogProps {
  open: boolean;
  onClose: () => void;
  siteId: number;
  siteName?: string;
  isPaidForCurrentMonth?: boolean | null;
}

const SiteAddOnsDialog = ({
  open,
  onClose,
  siteId,
  siteName,
  isPaidForCurrentMonth,
}: SiteAddOnsDialogProps) => {
  const { t } = useLanguage();
  const { canEdit } = usePermission();
  const editable = canEdit("Subscription");
  const subscriptionService = useSubscriptionService();

  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState<string | null>(null);
  const [limits, setLimits]             = useState<SubscriptionLimits | null>(null);
  const [siteAddOns, setSiteAddOns]     = useState<SiteAddOn[]>([]);
  const [catalogAddOns, setCatalogAddOns] = useState<AddOnType[]>([]);
  const [selectedIds, setSelectedIds]   = useState<number[]>([]);
  const [subscribeOpen, setSubscribeOpen] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [limitsData, addOnsData, catalogData] = await Promise.all([
        subscriptionService.getActiveLimits(siteId).catch((err: unknown) => {
          if ((err as { response?: { status?: number } })?.response?.status === 404) return null;
          throw err;
        }),
        subscriptionService.getSiteAddOns(siteId),
        subscriptionService.getPricingCatalog(),
      ]);
      setLimits(limitsData);
      setSiteAddOns(addOnsData);
      setCatalogAddOns((catalogData?.addOns ?? []).filter(a => a.isActive));
    } catch {
      setError(t("Failed to load add-ons"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && siteId) {
      setSelectedIds([]);
      loadData();
    }
  }, [open, siteId]); // eslint-disable-line react-hooks/exhaustive-deps

  const accessLevel = normalizeServerLevel(limits?.accessLevel ?? null);
  const planState: SitePlanState = deriveSitePlanState({
    accessLevel,
    isPaidForCurrentMonth,
    isTrial: !!limits?.isTrial,
  });

  const { storage: storageAddOns, gps: gpsAddOns } = useMemo(
    () => groupAddOns(catalogAddOns),
    [catalogAddOns],
  );
  const addOnById  = useMemo(() => new Map(catalogAddOns.map(a => [a.id, a])), [catalogAddOns]);
  const activeAddOns = useMemo(() => siteAddOns.filter(a => a.isActive), [siteAddOns]);

  const changeAddOn = (addOn: AddOnType, delta: 1 | -1) => {
    if (planState !== "active" || isAddOnRestricted(addOn, accessLevel)) return;
    setSelectedIds(prev => changeAddOnQuantity(prev, addOn.id, delta));
  };

  const quantityOf    = (addOn: AddOnType) => countAddOn(selectedIds, addOn.id);
  const selectedTotal = selectedIds.reduce((s, id) => s + (addOnById.get(id)?.price ?? 0), 0);
  const canContinue   = planState === "active" && selectedIds.length > 0 && editable;

  // ── Plan name + includes line ──────────────────────────────────────────────
  const planLabel = accessLevel
    ? t(ACCESS_LEVEL_LABEL[accessLevel])
    : planState === "active"
      ? t("Active plan")
      : t("No paid plan");

  const included = [
    limits?.storagePerSiteGb ? `${limits.storagePerSiteGb} GB ${t("storage")}` : null,
    limits?.gpsHitsPerSite   ? `${limits.gpsHitsPerSite.toLocaleString("en-IN")} ${t("GPS hits")}` : null,
  ].filter((x): x is string => !!x);

  // ── Render ─────────────────────────────────────────────────────────────────
  const renderBody = () => {
    if (loading) {
      return (
        <div className="flex flex-col gap-3 py-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-14 rounded-xl bg-gray-100 animate-pulse" />
          ))}
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex flex-col items-center gap-3 py-8">
          <span className="text-3xl">⚠️</span>
          <p className="text-sm text-red-500 text-center">{error}</p>
          <button
            onClick={loadData}
            className="text-sm font-semibold px-4 py-2 rounded-xl text-white"
            style={{ backgroundColor: "var(--primary)" }}
          >
            {t("Retry")}
          </button>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-5">
        {/* ── Plan card ── */}
        <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4 flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-lg"
              style={{ background: "var(--primary)14", color: "var(--primary)" }}
            >
              {planState === "active" ? "🏢" : "🔒"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">
                {t("Current plan")}
              </p>
              <p className="font-semibold text-gray-800" style={{ fontSize: "var(--font-sm)" }}>
                {planLabel}
              </p>
            </div>
          </div>

          {planState === "active" && included.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs text-gray-400">{t("Includes")}</span>
              {included.map(item => (
                <span key={item} className="text-xs text-gray-600 font-medium">
                  ✓ {item}
                </span>
              ))}
            </div>
          )}

          {/* Subscription period for active plan */}
          {planState === "active" && limits && (
            <div className="flex items-center gap-4">
              <div>
                <p className="text-xs text-gray-400">{t("Start date")}</p>
                <p className="text-xs font-semibold text-gray-700">
                  {formatDate(limits.startDate) ?? "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-400">{t("Plan type")}</p>
                <p className="text-xs font-semibold text-gray-700">
                  {limits.isTrial ? t("Free Trial") : t("Paid")}
                </p>
              </div>
            </div>
          )}

          {/* Not subscribed / trial notice */}
          {(planState === "notSubscribed" || planState === "trial") && (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-orange-700 leading-relaxed">
                {t("Add-ons are available once this site is on a paid plan. Subscribe to continue.")}
              </p>
              <button
                onClick={() => setSubscribeOpen(true)}
                disabled={!editable}
                className="w-full py-2.5 rounded-xl font-semibold text-white text-sm disabled:opacity-50"
                style={{ backgroundColor: "var(--primary)" }}
              >
                {t("Subscribe now")}
              </button>
            </div>
          )}

          {/* Archived notice */}
          {planState === "archived" && (
            <div className="flex items-start gap-2">
              <span className="text-gray-400 shrink-0">⏸</span>
              <p className="text-sm text-gray-500 leading-relaxed">
                {t("Add-ons are suspended while this site has No Access.")}
              </p>
            </div>
          )}
        </div>

        {/* ── Active add-ons ── */}
        <div className="flex flex-col gap-2">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">
            {t("Active add-ons")}
          </p>
          {activeAddOns.length === 0 ? (
            <div className="rounded-xl bg-gray-50 border border-gray-100 px-4 py-3">
              <p className="text-xs text-gray-400">{t("No add-ons on this site yet.")}</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {activeAddOns.map(addOn => {
                const isGps = (addOn.gpsHitsAdded ?? 0) > 0;
                return (
                  <div
                    key={addOn.id}
                    className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 px-3 py-2.5"
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-sm ${isGps ? "bg-purple-100 text-purple-600" : "bg-blue-100 text-blue-600"}`}
                    >
                      {isGps ? "📍" : "☁"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-800 truncate">
                        {addOn.addOnName ?? t("Add-on")}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {addOn.billingType === "Recurring"
                          ? t("Recurring / month")
                          : t("One-time top-up")}
                        {addOn.purchasedOn ? ` · ${formatDate(addOn.purchasedOn)}` : ""}
                      </p>
                    </div>
                    <p className="text-xs font-semibold text-gray-700 shrink-0">
                      {formatRupees(addOn.pricePaid)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Add more (active plan only) ── */}
        {planState === "active" && (storageAddOns.length > 0 || gpsAddOns.length > 0) && (
          <div className="flex flex-col gap-2">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">
              {t("Add more")}
            </p>
            <div className="flex flex-col gap-2">
              {storageAddOns.length > 0 && (
                <>
                  <GroupHeader category="storage" label={t("Storage add-ons")} first />
                  {storageAddOns.map(addOn => (
                    <AddOnRow
                      key={addOn.id}
                      addOn={addOn}
                      quantity={quantityOf(addOn)}
                      restricted={isAddOnRestricted(addOn, accessLevel)}
                      disabled={!editable}
                      onChange={delta => changeAddOn(addOn, delta)}
                    />
                  ))}
                </>
              )}
              {gpsAddOns.length > 0 && (
                <>
                  <GroupHeader category="gps" label={t("GPS top-up")} first={storageAddOns.length === 0} />
                  {gpsAddOns.map(addOn => (
                    <AddOnRow
                      key={addOn.id}
                      addOn={addOn}
                      quantity={quantityOf(addOn)}
                      restricted={isAddOnRestricted(addOn, accessLevel)}
                      disabled={!editable}
                      onChange={delta => changeAddOn(addOn, delta)}
                    />
                  ))}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-md max-h-[90dvh] flex flex-col overflow-hidden">
          <DialogHeader className="shrink-0">
            <DialogTitle>{siteName ? `${siteName} — ${t("Add-ons")}` : t("Add-ons")}</DialogTitle>
          </DialogHeader>

          {/* Scrollable body */}
          <div className="flex-1 overflow-y-auto pr-1 -mr-1">
            {renderBody()}
          </div>

          {/* Sticky footer — only when active plan and something selected */}
          {!loading && !error && planState === "active" && (
            <div className="shrink-0 pt-4 border-t border-gray-100 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-400 font-medium">
                    {t("Add-ons")} <span className="text-gray-400">{t("before GST")}</span>
                  </p>
                  <p className="font-semibold text-gray-800" style={{ fontSize: "var(--font-sm)" }}>
                    {formatRupees(selectedTotal)}{" "}
                    <span className="text-xs text-gray-400 font-normal">{t("+ GST")}</span>
                  </p>
                </div>
              </div>
              <p className="text-xs text-gray-400 leading-relaxed">
                {t("Storage add-ons are charged pro-rated for the rest of this billing cycle, then monthly. GPS top-ups are one-time.")}
              </p>
              <button
                onClick={() => setSubscribeOpen(true)}
                disabled={!canContinue}
                className="w-full py-2.5 rounded-xl font-semibold text-white text-sm disabled:opacity-50 transition-opacity"
                style={{ backgroundColor: "var(--primary)" }}
              >
                {t("Continue to payment")}
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <SubscribeDialog open={subscribeOpen} onClose={() => setSubscribeOpen(false)} />
    </>
  );
};

export { SiteAddOnsDialog };
