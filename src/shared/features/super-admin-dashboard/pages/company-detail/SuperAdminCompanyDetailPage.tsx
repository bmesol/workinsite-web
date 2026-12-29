import { useNavigate, useParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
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
  RupeeIcon,
  AlertInfoIcon,
} from "@/shared/components/DashboardIcons/DashboardIcons";
import { useSuperAdminCompanyDetail } from "./useSuperAdminCompanyDetail";
import type { CompanySite, CompanyClient, CompanyInvoice } from "../../DTOs/SuperAdminDashboard";
import { resolvePaymentStatus, KPI } from "../../utils/superAdminColors";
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

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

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

// ── Shared style helpers ─────────────────────────────────────────────────────

const CARD: React.CSSProperties = {
  borderRadius: 16,
  background: "var(--card)",
  padding: "24px",
  display: "flex",
  flexDirection: "column",
  gap: 16,
  boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
};

const thBase: React.CSSProperties = {
  padding: "10px",
  background: "var(--background)",
  fontSize: 13,
  fontWeight: 600,
  color: "#4b5563",
  whiteSpace: "nowrap" as const,
  textAlign: "left" as const,
  border: 0,
};

const thRight: React.CSSProperties = { ...thBase, textAlign: "right" as const };

const tdBase: React.CSSProperties = {
  padding: "12px 10px",
  borderBottom: "1px solid var(--border)",
  verticalAlign: "top" as const,
};

const tdRight: React.CSSProperties = {
  ...tdBase,
  textAlign: "right" as const,
  whiteSpace: "nowrap" as const,
};

// Rounded first / last header cell helpers
const thFirst: React.CSSProperties = { ...thBase, borderRadius: "12px 0 0 12px", paddingBlock: 10 };
const thLast:  React.CSSProperties = { ...thBase, borderRadius: "0 12px 12px 0", paddingBlock: 10 };
const thMid:   React.CSSProperties = { ...thBase, paddingBlock: 10 };
const thMidR:  React.CSSProperties = { ...thRight, paddingBlock: 10 };
const thLastR: React.CSSProperties = { ...thRight, borderRadius: "0 12px 12px 0", paddingBlock: 10 };

// ── Main Component ───────────────────────────────────────────────────────────

const SuperAdminCompanyDetailPage = () => {
  const navigate = useNavigate();
  const { tenantId } = useParams<{ tenantId: string }>();
  const id = Number(tenantId);

  const {
    detail,
    loading,
    error,
    toggling,
    confirmOpen,
    handleToggle,
    handleConfirmInactive,
    handleCancelConfirm,
    retry,
  } = useSuperAdminCompanyDetail(id);

  const goBack = () => navigate("/super-admin");

  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
          background: "#f8f9fb",
        }}
      >
        <div
          className="animate-spin"
          style={{
            width: 36,
            height: 36,
            borderRadius: "50%",
            border: "4px solid var(--border)",
            borderTopColor: "var(--primary)",
          }}
        />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
          gap: 16,
          background: "#f8f9fb",
          color: "#b91c1c",
        }}
      >
        <p>{error ?? "Company not found."}</p>
        <Button variant="outline" onClick={retry}>
          Retry
        </Button>
        <Button variant="ghost" onClick={goBack}>
          Back to overview
        </Button>
      </div>
    );
  }

  const reg  = detail.registration;
  const kpis = detail.kpis;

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
        {/* ══ Back link ══ */}
        <button
          type="button"
          onClick={goBack}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            fontWeight: 600,
            fontSize: 14,
            color: "#1d4ed8",
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: 0,
            alignSelf: "flex-start",
          }}
        >
          <ChevronLeft style={{ width: 16, height: 16 }} />
          Back to overview
        </button>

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
              {reg.companyName}
            </h1>
            <p style={{ margin: "2px 0 0", fontSize: 14, color: "#000" }}>
              {reg.ownerName}, {reg.phone}
            </p>
          </div>
          {/* Toggle wrapped in a white pill so it stays readable on yellow */}
          <div
            style={{
              background: "#fff",
              borderRadius: 99,
              padding: "0 16px",
              minHeight: 48,
              display: "flex",
              alignItems: "center",
            }}
          >
            <ActiveToggle isActive={reg.isActive} disabled={toggling} onToggle={handleToggle} />
          </div>
        </header>

        {/* ══ Registration info ══ */}
        <section style={CARD}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Registration</h2>
          <dl
            style={{
              margin: 0,
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
              gap: 16,
            }}
          >
            {(
              [
                ["Company",          reg.companyName],
                ["Owner",            reg.ownerName],
                ["Registered mobile",reg.phone],
                ["Registered on",    formatDate(reg.registeredOn)],
                ["Plan",             reg.plan],
                ["Users",            reg.userCount],
                ["Last active",      formatDate(reg.lastActiveOn)],
                [
                  "Status",
                  <PaymentStatusBadge
                    key="status"
                    status={reg.isActive ? "Active" : "Inactive"}
                  />,
                ],
              ] as [string, React.ReactNode][]
            ).map(([k, v]) => (
              <div key={String(k)}>
                <dt style={{ fontSize: 13, color: "var(--muted-foreground)" }}>{k}</dt>
                <dd style={{ margin: "2px 0 0", fontWeight: 600 }}>{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ══ KPI strip ══ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <SuperAdminKpiCard
            label="Sites"
            value={kpis.siteCount}
            bg={KPI.sites.bg}
            fg={KPI.sites.fg}
            icon={<BuildingIcon />}
          />
          <SuperAdminKpiCard
            label="Clients"
            value={kpis.clientCount}
            bg={KPI.clients.bg}
            fg={KPI.clients.fg}
            icon={<WorkersIcon />}
          />
          <SuperAdminKpiCard
            label="Total collected"
            value={formatINR(kpis.totalCollected)}
            bg={KPI.collected.bg}
            fg={KPI.collected.fg}
            icon={<RupeeIcon />}
          />
          <SuperAdminKpiCard
            label="Total not collected"
            value={formatINR(kpis.totalNotCollected)}
            bg={KPI.notCollected.bg}
            fg={KPI.notCollected.fg}
            icon={<AlertInfoIcon />}
          />
        </div>

        {/* ══ Clients + Sites row ══ */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
          {/* Clients */}
          <section style={{ ...CARD, flex: "1 1 380px" }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>Clients ({detail.clients.length})</h2>
            {detail.clients.length === 0 ? (
              <EmptyState message="No clients added yet." hint="" />
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", minWidth: 380, borderCollapse: "separate", borderSpacing: 0, fontSize: 14, lineHeight: 1.4 }}>
                  <thead>
                    <tr>
                      <th style={thFirst}>Client</th>
                      <th style={thMid}>Mobile</th>
                      <th style={thLast}>Sites</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.clients.map((c: CompanyClient, i: number) => (
                      <tr key={i}>
                        <td style={{ ...tdBase, fontWeight: 600 }}>{c.clientName}</td>
                        <td style={tdBase}>{c.phone}</td>
                        <td style={tdBase}>{c.sites}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Sites */}
          <section style={{ ...CARD, flex: "3 1 560px" }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>Sites ({detail.sites.length})</h2>
            {detail.sites.length === 0 ? (
              <EmptyState message="No sites added yet." hint="" />
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", minWidth: 560, borderCollapse: "separate", borderSpacing: 0, fontSize: 14, lineHeight: 1.4 }}>
                  <thead>
                    <tr>
                      <th style={thFirst}>Site</th>
                      <th style={thMid}>Client</th>
                      <th style={thMid}>Work status</th>
                      <th style={thMid}>Access level</th>
                      <th style={thLast}>Payment</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.sites.map((s: CompanySite, i: number) => (
                      <tr key={i}>
                        <td style={{ ...tdBase, fontWeight: 600 }}>{s.siteName}</td>
                        <td style={tdBase}>{s.clientName}</td>
                        <td style={tdBase}>{s.workStatus}</td>
                        <td style={tdBase}>{s.accessLevel}</td>
                        <td style={tdBase}>
                          <PaymentStatusBadge status={s.paymentStatus} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* ══ Invoices ══ */}
        <section style={CARD}>
          <h2 style={{ margin: 0, fontSize: 18 }}>
            Payments and invoices ({detail.invoices.length})
          </h2>
          {detail.invoices.length === 0 ? (
            <EmptyState message="No payments yet." hint="" />
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", minWidth: 760, borderCollapse: "separate", borderSpacing: 0, fontSize: 14, lineHeight: 1.4 }}>
                <thead>
                  <tr>
                    <th style={thFirst}>Invoice</th>
                    <th style={thMid}>Date</th>
                    <th style={thMid}>For</th>
                    <th style={thMid}>Method</th>
                    <th style={thMidR}>Taxable</th>
                    <th style={thMidR}>GST</th>
                    <th style={thMidR}>Total</th>
                    <th style={thLast}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.invoices.map((inv: CompanyInvoice, i: number) => (
                    <tr key={i}>
                      <td style={{ ...tdBase, fontWeight: 600 }}>{inv.invoiceNumber}</td>
                      <td style={{ ...tdBase, whiteSpace: "nowrap" }}>{formatDate(inv.date)}</td>
                      <td style={tdBase}>{inv.type}</td>
                      <td style={tdBase}>{inv.method}</td>
                      <td style={tdRight}>{formatINR(inv.subtotal)}</td>
                      <td style={tdRight}>{formatINR(inv.gst)}</td>
                      <td style={tdRight}>
                        <strong>{formatINR(inv.total)}</strong>
                      </td>
                      <td style={tdBase}>
                        <PaymentStatusBadge status={inv.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* ══ Active → Inactive confirm dialog (logic unchanged) ══ */}
      <AlertDialog
        open={confirmOpen}
        onOpenChange={(open) => !open && handleCancelConfirm()}
      >
        <AlertDialogContent className="max-w-[calc(100%-2rem)] sm:max-w-lg gap-0 overflow-hidden rounded-2xl border-0 bg-white p-0 shadow-xl">
          <div className="bg-white px-6 pt-5 pb-2 pr-12">
            <AlertDialogHeader className="space-y-1 text-left">
              <AlertDialogTitle className="text-xl font-semibold text-black">
                Make {reg.companyName} inactive?
              </AlertDialogTitle>
              <AlertDialogDescription className="text-sm text-gray-600">
                Its {plural(reg.userCount, "user", "users")} will not be able to sign in to
                the app. Sites, clients and payments are kept, and you can make it active again
                at any time.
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

export default SuperAdminCompanyDetailPage;
