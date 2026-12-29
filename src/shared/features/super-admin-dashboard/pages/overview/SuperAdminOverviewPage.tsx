import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
import { Button } from "@/shared/components/ui/button";
import { EmptyState } from "@/shared/components/EmptyState/EmptyState";
import {
  BuildingIcon,
  WorkersIcon,
  WalletIcon,
  RupeeIcon,
  AlertInfoIcon,
} from "@/shared/components/DashboardIcons/DashboardIcons";
import { useSuperAdminOverview } from "./useSuperAdminOverview";
import type { CompanyListItem, NeedsAttentionItem } from "../../DTOs/SuperAdminDashboard";
import { resolvePaymentStatus, CHART, KPI, generateMonthOptions } from "../../utils/superAdminColors";
import { DatePicker } from "@/shared/components/FormFields/DatePicker";
import { formatStringToDate } from "@/shared/utils/formatters";
import SuperAdminKpiCard from "../../components/SuperAdminKpiCard";

// ── Utilities ────────────────────────────────────────────────────────────────

const formatINR = (amount: number) =>
  "₹" + amount.toLocaleString("en-IN", { maximumFractionDigits: 0 });

const formatDate = (dateStr: string | null | undefined) => {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr + "T00:00").toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
};

const toMonthLabel = (m: string) => {
  try {
    return new Date(m + "-01T00:00").toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    });
  } catch {
    return m;
  }
};

const toShortMonth = (m: string) => {
  try {
    return new Date(m + "-01T00:00")
      .toLocaleDateString("en-IN", { month: "short" })
      .slice(0, 3);
  } catch {
    return m;
  }
};

// ── PaymentStatusBadge ───────────────────────────────────────────────────────

const PaymentStatusBadge = ({ status }: { status: string }) => {
  const { label, style } = resolvePaymentStatus(status);
  return (
    <span
      style={{
        display: "inline-block",
        padding: "3px 10px",
        borderRadius: 99,
        border: `1px solid ${style.background}`,
        background: style.background,
        color: style.color,
        fontSize: 13,
        fontWeight: 600,
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </span>
  );
};

// ── ActiveToggle ─────────────────────────────────────────────────────────────

type ActiveToggleProps = {
  isActive: boolean;
  disabled: boolean;
  onToggle: () => void;
};

const ActiveToggle = ({ isActive, disabled, onToggle }: ActiveToggleProps) => (
  <button
    type="button"
    role="switch"
    aria-checked={isActive}
    disabled={disabled}
    onClick={(e) => {
      e.stopPropagation();
      onToggle();
    }}
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 8,
      minHeight: 44,
      border: 0,
      background: "none",
      padding: 0,
      font: "inherit",
      fontSize: 14,
      fontWeight: 600,
      color: "var(--foreground)",
      cursor: disabled ? "not-allowed" : "pointer",
      opacity: disabled ? 0.6 : 1,
    }}
  >
    <span
      style={{
        flexShrink: 0,
        width: 40,
        height: 22,
        borderRadius: 99,
        background: isActive ? "var(--primary)" : "#e5e7eb",
        position: "relative",
        transition: "background 0.2s",
      }}
    >
      <span
        style={{
          position: "absolute",
          top: 4,
          left: isActive ? 20 : 4,
          width: 14,
          height: 14,
          borderRadius: "50%",
          background: isActive ? "#fff" : "#9ca3af",
          transition: "left 0.2s",
        }}
      />
    </span>
    {isActive ? "Active" : "Inactive"}
  </button>
);

// ── RegistrationsChart ───────────────────────────────────────────────────────

type MonthlyRegistration = { month: string; count: number };

const RegistrationsChart = ({
  data,
  selectedMonth,
  onMonthClick,
}: {
  data: MonthlyRegistration[];
  selectedMonth: string;
  onMonthClick: (m: string) => void;
}) => {
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))`,
        gap: 6,
      }}
    >
      {data.map((bar) => {
        const isSelected = selectedMonth === bar.month;
        const isOther = selectedMonth !== "" && !isSelected;
        const barHeight = Math.round((bar.count / max) * 150);
        return (
          <button
            key={bar.month}
            type="button"
            aria-pressed={isSelected}
            aria-label={`${toMonthLabel(bar.month)}: ${bar.count} registration${bar.count !== 1 ? "s" : ""}`}
            onClick={() => onMonthClick(isSelected ? "" : bar.month)}
            style={{
              border: 0,
              background: "none",
              padding: 0,
              font: "inherit",
              fontSize: 13,
              color: "inherit",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
              height: 236,
              textAlign: "center",
            }}
          >
            <b style={{ fontWeight: 600, marginBottom: 4 }}>{bar.count}</b>
            <span
              style={{
                display: "block",
                margin: "0 12%",
                borderRadius: "8px 8px 0 0",
                background: isOther ? CHART.barInactive : CHART.regsActive,
                height: barHeight,
              }}
            />
            <em
              style={{
                fontStyle: "normal",
                color: isSelected ? "var(--foreground)" : "var(--muted-foreground)",
                fontWeight: isSelected ? 700 : 400,
                borderTop: "1px solid #aaa698",
                paddingTop: 6,
                margin: "0 -3px",
              }}
            >
              {toShortMonth(bar.month)}
            </em>
          </button>
        );
      })}
    </div>
  );
};

// ── PaymentsChart ────────────────────────────────────────────────────────────

type MonthlyPayment = { month: string; collected: number; notCollected: number };

const PaymentsChart = ({
  data,
  selectedMonth,
  onMonthClick,
}: {
  data: MonthlyPayment[];
  selectedMonth: string;
  onMonthClick: (m: string) => void;
}) => {
  const max = Math.max(1, ...data.map((d) => d.collected + d.notCollected));
  const px = (v: number) => Math.round((v / max) * 150);

  return (
    <>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))`,
          gap: 6,
        }}
      >
        {data.map((bar) => {
          const isSelected = selectedMonth === bar.month;
          const isOther = selectedMonth !== "" && !isSelected;
          const collectedH = px(bar.collected);
          const dueH = px(bar.notCollected);
          return (
            <button
              key={bar.month}
              type="button"
              aria-pressed={isSelected}
              aria-label={`${toMonthLabel(bar.month)}: ${formatINR(bar.collected)} collected, ${formatINR(bar.notCollected)} not collected`}
              onClick={() => onMonthClick(isSelected ? "" : bar.month)}
              style={{
                border: 0,
                background: "none",
                padding: 0,
                font: "inherit",
                fontSize: 13,
                color: "inherit",
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-end",
                height: 236,
                textAlign: "center",
              }}
            >
              <b style={{ fontWeight: 600, marginBottom: 4 }}>
                {formatINR(bar.collected)}
              </b>
              {bar.notCollected > 0 && (
                <b style={{ fontWeight: 400, marginTop: -4, fontSize: 12 }}>
                  +{formatINR(bar.notCollected)}
                </b>
              )}
              {dueH > 0 && (
                <span
                  style={{
                    display: "block",
                    margin: "0 12%",
                    height: dueH,
                    background: CHART.notCollectedBg,
                    border: `1.5px dashed ${CHART.notCollectedBorder}`,
                    borderBottom: 0,
                    borderRadius: "8px 8px 0 0",
                  }}
                />
              )}
              <span
                style={{
                  display: "block",
                  margin: "0 12%",
                  borderRadius: dueH > 0 ? 0 : "8px 8px 0 0",
                  background: isOther ? CHART.barInactive : CHART.collectedActive,
                  height: collectedH,
                }}
              />
              <em
                style={{
                  fontStyle: "normal",
                  color: isSelected ? "var(--foreground)" : "var(--muted-foreground)",
                  fontWeight: isSelected ? 700 : 400,
                  borderTop: "1px solid #aaa698",
                  paddingTop: 6,
                  margin: "0 -3px",
                }}
              >
                {toShortMonth(bar.month)}
              </em>
            </button>
          );
        })}
      </div>
      {/* Legend */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 16px", fontSize: 13, marginTop: 8 }}>
        <span>
          <span
            style={{
              display: "inline-block",
              width: 12,
              height: 12,
              borderRadius: 3,
              marginRight: 6,
              verticalAlign: "-1px",
              background: CHART.collectedActive,
            }}
          />
          Collected
        </span>
        <span>
          <span
            style={{
              display: "inline-block",
              width: 12,
              height: 12,
              borderRadius: 3,
              marginRight: 6,
              verticalAlign: "-1px",
              background: CHART.notCollectedBg,
              border: `1.5px dashed ${CHART.notCollectedBorder}`,
            }}
          />
          Not collected
        </span>
      </div>
    </>
  );
};

// ── Skeleton / Error helpers ─────────────────────────────────────────────────

const SkeletonBox = ({ h = 80, w = "100%" }: { h?: number; w?: string }) => (
  <div
    className="animate-pulse"
    style={{ height: h, width: w, borderRadius: 12, background: "var(--border)" }}
  />
);

const ErrorBox = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <div
    style={{
      padding: "16px 20px",
      borderRadius: 12,
      background: "#fef2f2",
      border: "1px solid #fecaca",
      color: "#b91c1c",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      fontSize: 14,
    }}
  >
    <span>{message}</span>
    <Button size="sm" variant="outline" onClick={onRetry}>
      Retry
    </Button>
  </div>
);

// ── Shared card style ────────────────────────────────────────────────────────

const CARD: React.CSSProperties = {
  borderRadius: 16,
  background: "var(--card)",
  padding: "24px",
  display: "flex",
  flexDirection: "column",
  gap: 16,
  boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
};

// Table header style helpers
const thBase: React.CSSProperties = {
  padding: "10px",
  background: "var(--background)",
  fontSize: 13,
  fontWeight: 600,
  color: "#4b5563",
  whiteSpace: "nowrap",
  border: 0,
};

const tdBase: React.CSSProperties = {
  padding: "12px 10px",
  borderBottom: "1px solid var(--border)",
};

// ── Segmented control ────────────────────────────────────────────────────────

const segBtn = (active: boolean): React.CSSProperties => ({
  minHeight: 40,
  padding: "0 14px",
  border: 0,
  borderRadius: 9,
  background: active ? "#854d0e" : "none",
  color: active ? "#fff" : "#111827",
  font: "inherit",
  fontSize: 14,
  fontWeight: 600,
  cursor: "pointer",
  transition: "background 0.15s",
});

// ── Main Page ────────────────────────────────────────────────────────────────

const SuperAdminOverviewPage = () => {
  const navigate = useNavigate();
  const {
    filterYear,
    filterMonth,
    search,
    statusFilter,
    overview,
    companies,
    overviewLoading,
    companiesLoading,
    overviewError,
    companiesError,
    togglingId,
    confirmTarget,
    handleSetAllTime,
    handleSelectMonth,
    handleApplyDateRange,
    handleSearchChange,
    handleStatusChange,
    handleToggle,
    handleConfirmInactive,
    handleCancelConfirm,
    retryOverview,
    retryCompanies,
  } = useSuperAdminOverview();

  const [filterMode, setFilterMode] = useState<"alltime" | "month" | "daterange">("alltime");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [dateRangeError, setDateRangeError] = useState("");

  const selectedMonthStr =
    filterYear !== null && filterMonth !== null
      ? `${filterYear}-${String(filterMonth).padStart(2, "0")}`
      : "";

  const monthOptions = generateMonthOptions();

  const handleChartMonthClick = (monthStr: string) => {
    if (!monthStr) {
      setFilterMode("alltime");
      handleSetAllTime();
      return;
    }
    const [y, m] = monthStr.split("-").map(Number);
    setFilterMode("month");
    handleSelectMonth(y, m);
  };

  const handleApply = () => {
    if (!fromDate || !toDate) {
      setDateRangeError("Please select both dates.");
      return;
    }
    const fromObj = formatStringToDate(fromDate);
    const toObj = formatStringToDate(toDate);
    if (!fromObj || !toObj || fromObj > toObj) {
      setDateRangeError("From must be on or before To.");
      return;
    }
    setDateRangeError("");
    handleApplyDateRange(fromDate, toDate);
  };

  const goToDetail = (tenantId: number) => navigate(`/super-admin/companies/${tenantId}`);

  const plural = (n: number, one: string, many: string) =>
    `${n} ${n === 1 ? one : many}`;

  const tableHeaders: { label: string; right: boolean }[] = [
    { label: "Company",        right: false },
    { label: "Status",         right: false },
    { label: "Registered",     right: false },
    { label: "Sites",          right: true  },
    { label: "Clients",        right: true  },
    { label: "Users",          right: true  },
    { label: "Plan",           right: false },
    { label: "Collected",      right: true  },
    { label: "Not collected",  right: true  },
    { label: "Payment status", right: false },
  ];

  return (
    <div style={{ background: "#f8f9fb", minHeight: "100vh" }}>
      <div
        style={{
          maxWidth: 1440,
          margin: "0 auto",
          padding: "28px clamp(16px, 2.5vw, 32px) 40px",
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        {/* ══ Header band ══ */}
        <header
          style={{
            background: "var(--primary)",
            borderRadius: 16,
            padding: "20px 24px",
            display: "flex",
            flexWrap: "wrap",
            gap: "12px 24px",
            justifyContent: "space-between",
            alignItems: "center",
            color: "#000",
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: 28, lineHeight: 1.2, color: "#000" }}>
              Overview
            </h1>
            <p style={{ margin: "2px 0 0", fontSize: 14, color: "#000" }}>
              {filterMode === "month" && filterYear && filterMonth
                ? toMonthLabel(selectedMonthStr)
                : filterMode === "daterange" && fromDate && toDate
                  ? `${fromDate} – ${toDate}`
                  : "All time"}
            </p>
          </div>

          {/* Filter: All time | Month | Date range */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end" }}>
            <div
              role="group"
              aria-label="Filter by period"
              style={{
                display: "flex",
                background: "#fff",
                borderRadius: 12,
                padding: 4,
                flexShrink: 0,
              }}
            >
              <button
                type="button"
                aria-pressed={filterMode === "alltime"}
                onClick={() => { setFilterMode("alltime"); handleSetAllTime(); }}
                style={segBtn(filterMode === "alltime")}
              >
                All time
              </button>
              <button
                type="button"
                aria-pressed={filterMode === "month"}
                onClick={() => {
                  if (filterMode === "month") return;
                  setFilterMode("month");
                  const latest = monthOptions[0]?.value ?? "";
                  if (latest) {
                    const [y, m] = latest.split("-").map(Number);
                    handleSelectMonth(y, m);
                  }
                }}
                style={segBtn(filterMode === "month")}
              >
                Month
              </button>
              <button
                type="button"
                aria-pressed={filterMode === "daterange"}
                onClick={() => { setFilterMode("daterange"); handleSetAllTime(); }}
                style={segBtn(filterMode === "daterange")}
              >
                Date range
              </button>
            </div>

            {filterMode === "month" && (
              <select
                value={selectedMonthStr}
                onChange={(e) => {
                  const [y, m] = e.target.value.split("-").map(Number);
                  handleSelectMonth(y, m);
                }}
                style={{
                  height: 48,
                  boxSizing: "border-box",
                  padding: "0 12px",
                  borderRadius: 12,
                  border: "1px solid #fff",
                  background: "#fff",
                  color: "#111827",
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {monthOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            )}

            {filterMode === "daterange" && (
              <div className="flex flex-wrap w-full sm:w-auto sm:flex-nowrap items-center gap-2">
                <div className="flex items-center gap-2">
                  <span style={{ fontSize: 12, fontWeight: 600, color: "#111827", whiteSpace: "nowrap" }}>From</span>
                  <div style={{ minWidth: 148 }}>
                    <DatePicker
                      date={fromDate}
                      onDateChange={setFromDate}
                      className="h-10"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span style={{ fontSize: 12, fontWeight: 600, color: "#111827", whiteSpace: "nowrap" }}>To</span>
                  <div style={{ minWidth: 148 }}>
                    <DatePicker
                      date={toDate}
                      onDateChange={setToDate}
                      minDate={fromDate ? (formatStringToDate(fromDate) ?? new Date(2020, 0, 1)) : new Date(2020, 0, 1)}
                      className="h-10"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleApply}
                  className="w-full sm:w-auto"
                  style={{
                    height: 40,
                    boxSizing: "border-box",
                    padding: "0 16px",
                    borderRadius: 8,
                    border: 0,
                    background: "#854d0e",
                    color: "#fff",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Apply
                </button>
              </div>
            )}
            </div>
            {dateRangeError && (
              <p style={{ margin: 0, fontSize: 11, color: "#b91c1c", whiteSpace: "nowrap" }}>
                {dateRangeError}
              </p>
            )}
          </div>
        </header>

        {/* ══ KPI strip ══ */}
        {overviewError ? (
          <ErrorBox message={overviewError} onRetry={retryOverview} />
        ) : overviewLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <SkeletonBox key={i} h={82} />
            ))}
          </div>
        ) : overview ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <SuperAdminKpiCard
              label="Total registrations"
              value={overview.kpis.totalRegistrations}
              subtitle={`${overview.kpis.activeCount} active, ${overview.kpis.inactiveCount} inactive`}
              bg={KPI.registrations.bg}
              fg={KPI.registrations.fg}
              icon={<BuildingIcon />}
            />
            <SuperAdminKpiCard
              label="Sites"
              value={overview.kpis.totalSites}
              subtitle="Across all companies"
              bg={KPI.sites.bg}
              fg={KPI.sites.fg}
              icon={<BuildingIcon />}
            />
            <SuperAdminKpiCard
              label="Clients"
              value={overview.kpis.totalClients}
              subtitle="Across all companies"
              bg={KPI.clients.bg}
              fg={KPI.clients.fg}
              icon={<WorkersIcon />}
            />
            <SuperAdminKpiCard
              label="Paying companies"
              value={overview.kpis.payingCompanies}
              subtitle="Paid at least once"
              bg={KPI.paying.bg}
              fg={KPI.paying.fg}
              icon={<WalletIcon />}
            />
            <SuperAdminKpiCard
              label="Total collected"
              value={formatINR(overview.kpis.totalCollected)}
              subtitle="All payments, GST included"
              bg={KPI.collected.bg}
              fg={KPI.collected.fg}
              icon={<RupeeIcon />}
            />
            <SuperAdminKpiCard
              label="Total not collected"
              value={formatINR(overview.kpis.totalNotCollected)}
              subtitle={
                overview.kpis.totalNotCollected > 0
                  ? "Outstanding balance"
                  : "Nothing outstanding"
              }
              bg={KPI.notCollected.bg}
              fg={KPI.notCollected.fg}
              icon={<AlertInfoIcon />}
            />
          </div>
        ) : null}

        {/* ══ Charts + Needs attention ══ */}
        {!overviewError && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
            {/* Registrations chart */}
            <section style={{ ...CARD, flex: "1 1 380px" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 18 }}>Registrations</h2>
                <p style={{ margin: "2px 0 0", fontSize: 14, color: "var(--muted-foreground)" }}>
                  New companies each month
                </p>
              </div>
              {overviewLoading ? (
                <SkeletonBox h={180} />
              ) : overview && overview.registrationsChart.length > 0 ? (
                <RegistrationsChart
                  data={overview.registrationsChart}
                  selectedMonth={selectedMonthStr}
                  onMonthClick={handleChartMonthClick}
                />
              ) : (
                <EmptyState message="No registration data" hint="" />
              )}
            </section>

            {/* Payments chart */}
            <section style={{ ...CARD, flex: "1 1 380px" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 18 }}>Payments</h2>
                <p style={{ margin: "2px 0 0", fontSize: 14, color: "var(--muted-foreground)" }}>
                  Collected and not collected each month
                </p>
              </div>
              {overviewLoading ? (
                <SkeletonBox h={180} />
              ) : overview && overview.paymentsChart.length > 0 ? (
                <PaymentsChart
                  data={overview.paymentsChart}
                  selectedMonth={selectedMonthStr}
                  onMonthClick={handleChartMonthClick}
                />
              ) : (
                <EmptyState message="No payment data" hint="" />
              )}
            </section>

            {/* Needs attention */}
            <section style={{ ...CARD, flex: "1 1 380px" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 18 }}>Needs attention</h2>
                <p style={{ margin: "2px 0 0", fontSize: 14, color: "var(--muted-foreground)" }}>
                  Payments to collect and trials to follow up
                </p>
              </div>
              {overviewLoading ? (
                <SkeletonBox h={120} />
              ) : overview && overview.needsAttention.length > 0 ? (
                <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                  {overview.needsAttention.map((item: NeedsAttentionItem) => (
                    <li
                      key={item.tenantId}
                      style={{
                        background: "#fef2f2",
                        borderRadius: 14,
                        padding: "12px 14px",
                        marginBottom: 8,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 12,
                      }}
                    >
                      <div>
                        <div
                          style={{
                            fontWeight: 600,
                            cursor: "pointer",
                            color: "#1d4ed8",
                            fontSize: 14,
                          }}
                          onClick={() => goToDetail(item.tenantId)}
                        >
                          {item.companyName}
                        </div>
                        <div style={{ fontSize: 13, color: "#6b7280" }}>
                          {item.note}
                          {item.amountDue > 0 && `, ${formatINR(item.amountDue)}`}
                        </div>
                      </div>
                      <PaymentStatusBadge status={item.paymentStatus} />
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState message="No items need attention" hint="" />
              )}
            </section>
          </div>
        )}

        {/* ══ Companies table ══ */}
        <section style={CARD}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18 }}>Registered companies</h2>
            <p style={{ margin: "2px 0 0", fontSize: 14, color: "var(--muted-foreground)" }}>
              All companies, with their payments since registration
            </p>
          </div>

          {/* Filters */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-end" }}>
            <label style={{ flex: "1 1 280px", fontSize: 13, fontWeight: 600 }}>
              Search
              <input
                type="search"
                placeholder="Company, owner or mobile number"
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                style={{
                  display: "block",
                  width: "100%",
                  minHeight: 44,
                  marginTop: 4,
                  padding: "0 12px",
                  border: "1px solid #d1d5db",
                  borderRadius: 12,
                  background: "var(--card)",
                  color: "var(--foreground)",
                  fontSize: 16,
                }}
              />
            </label>
            <label style={{ fontSize: 13, fontWeight: 600 }}>
              Company status
              <select
                value={statusFilter}
                onChange={(e) => handleStatusChange(e.target.value)}
                style={{
                  display: "block",
                  marginTop: 4,
                  minWidth: 160,
                  minHeight: 44,
                  padding: "0 12px",
                  borderRadius: 12,
                  border: "1px solid #d1d5db",
                  background: "var(--card)",
                  color: "var(--foreground)",
                  fontSize: 16,
                  cursor: "pointer",
                }}
              >
                <option value="">All</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
          </div>

          {companiesError ? (
            <ErrorBox message={companiesError} onRetry={retryCompanies} />
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  minWidth: 1000,
                  borderCollapse: "separate",
                  borderSpacing: 0,
                  fontSize: 14,
                  lineHeight: 1.4,
                }}
              >
                <thead>
                  <tr>
                    {tableHeaders.map((h, i) => (
                      <th
                        key={h.label}
                        style={{
                          ...thBase,
                          textAlign: h.right ? "right" : "left",
                          borderRadius:
                            i === 0
                              ? "12px 0 0 12px"
                              : i === tableHeaders.length - 1
                                ? "0 12px 12px 0"
                                : 0,
                          paddingBlock: 10,
                        }}
                      >
                        {h.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {companiesLoading ? (
                    [...Array(5)].map((_, i) => (
                      <tr key={i}>
                        {[...Array(10)].map((__, j) => (
                          <td key={j} style={tdBase}>
                            <div
                              className="animate-pulse"
                              style={{ height: 16, borderRadius: 4, background: "var(--border)" }}
                            />
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : !companies || companies.items.length === 0 ? (
                    <tr>
                      <td colSpan={10} style={{ padding: "24px 10px" }}>
                        <EmptyState
                          message="No companies match"
                          hint="Clear the search or choose All."
                        />
                      </td>
                    </tr>
                  ) : (
                    companies.items.map((company: CompanyListItem) => (
                      <tr
                        key={company.tenantId}
                        onClick={() => goToDetail(company.tenantId)}
                        style={{
                          cursor: "pointer",
                          color: company.isActive
                            ? "var(--foreground)"
                            : "var(--muted-foreground)",
                        }}
                        onMouseEnter={(e) => {
                          (e.currentTarget as HTMLTableRowElement).style.background = "#fefce8";
                        }}
                        onMouseLeave={(e) => {
                          (e.currentTarget as HTMLTableRowElement).style.background = "";
                        }}
                      >
                        <td style={tdBase}>
                          <div style={{ fontWeight: 600 }}>{company.companyName}</div>
                          <div style={{ fontSize: 13, color: "var(--muted-foreground)" }}>
                            {company.ownerName}, {company.phone}
                          </div>
                        </td>
                        <td
                          style={tdBase}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <ActiveToggle
                            isActive={company.isActive}
                            disabled={togglingId === company.tenantId}
                            onToggle={() => handleToggle(company)}
                          />
                        </td>
                        <td style={{ ...tdBase, whiteSpace: "nowrap" }}>
                          {formatDate(company.registeredOn)}
                        </td>
                        <td style={{ ...tdBase, textAlign: "right" }}>{company.siteCount}</td>
                        <td style={{ ...tdBase, textAlign: "right" }}>{company.clientCount}</td>
                        <td style={{ ...tdBase, textAlign: "right" }}>{company.userCount}</td>
                        <td style={tdBase}>{company.plan}</td>
                        <td style={{ ...tdBase, textAlign: "right", whiteSpace: "nowrap" }}>
                          {formatINR(company.collected)}
                        </td>
                        <td style={{ ...tdBase, textAlign: "right", whiteSpace: "nowrap" }}>
                          {formatINR(company.notCollected)}
                        </td>
                        <td style={tdBase}>
                          <PaymentStatusBadge status={company.paymentStatus} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {!companiesLoading && companies && companies.items.length > 0 && (
                  <tfoot>
                    <tr>
                      <th
                        scope="row"
                        style={{ padding: "12px 10px", borderTop: "1px solid #aaa698", fontWeight: 700, textAlign: "left" }}
                      >
                        Total
                      </th>
                      <td style={{ padding: "12px 10px", borderTop: "1px solid #aaa698" }} />
                      <td style={{ padding: "12px 10px", borderTop: "1px solid #aaa698" }}>
                        {plural(companies.items.length, "company", "companies")}
                      </td>
                      <td style={{ padding: "12px 10px", borderTop: "1px solid #aaa698", textAlign: "right", fontWeight: 700 }}>
                        {companies.totals.siteCount}
                      </td>
                      <td style={{ padding: "12px 10px", borderTop: "1px solid #aaa698", textAlign: "right", fontWeight: 700 }}>
                        {companies.totals.clientCount}
                      </td>
                      <td style={{ padding: "12px 10px", borderTop: "1px solid #aaa698", textAlign: "right", fontWeight: 700 }}>
                        {companies.totals.userCount}
                      </td>
                      <td style={{ padding: "12px 10px", borderTop: "1px solid #aaa698" }} />
                      <td style={{ padding: "12px 10px", borderTop: "1px solid #aaa698", textAlign: "right", fontWeight: 700, whiteSpace: "nowrap" }}>
                        {formatINR(companies.totals.collected)}
                      </td>
                      <td style={{ padding: "12px 10px", borderTop: "1px solid #aaa698", textAlign: "right", fontWeight: 700, whiteSpace: "nowrap" }}>
                        {formatINR(companies.totals.notCollected)}
                      </td>
                      <td style={{ padding: "12px 10px", borderTop: "1px solid #aaa698" }} />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          )}
        </section>
      </div>

      {/* ══ Active → Inactive confirm dialog (logic unchanged) ══ */}
      <AlertDialog
        open={!!confirmTarget}
        onOpenChange={(open) => !open && handleCancelConfirm()}
      >
        <AlertDialogContent className="max-w-[calc(100%-2rem)] sm:max-w-lg gap-0 overflow-hidden rounded-2xl border-0 bg-white p-0 shadow-xl">
          <div className="bg-white px-6 pt-5 pb-2 pr-12">
            <AlertDialogHeader className="space-y-1 text-left">
              <AlertDialogTitle className="text-xl font-semibold text-black">
                Make {confirmTarget?.companyName} inactive?
              </AlertDialogTitle>
              <AlertDialogDescription className="text-sm text-gray-600">
                Its{" "}
                {confirmTarget
                  ? plural(confirmTarget.userCount, "user", "users")
                  : "users"}{" "}
                will not be able to sign in to the app. Sites, clients and payments are
                kept, and you can make it active again at any time.
              </AlertDialogDescription>
            </AlertDialogHeader>
          </div>
          <AlertDialogFooter className="flex-row justify-end gap-3 space-x-0 bg-white px-6 pt-0 pb-4">
            <AlertDialogCancel asChild>
              <Button variant="outline" className="cursor-pointer" onClick={handleCancelConfirm}>
                Cancel
              </Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button className="cursor-pointer" onClick={handleConfirmInactive}>
                Make inactive
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default SuperAdminOverviewPage;
