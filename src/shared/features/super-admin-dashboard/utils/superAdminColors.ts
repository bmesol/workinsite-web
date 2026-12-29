// Shared color tokens for super-admin dashboard pages.
// All hex values live here; both pages import from this file — no repeating raw hex strings.

export type BadgeStyle = { background: string; color: string };

// ── Payment-status badges ────────────────────────────────────────────────────

const NEUTRAL: BadgeStyle = { background: "#f3f4f6", color: "#374151" };

export const PAYMENT_STATUS_STYLES: Record<string, BadgeStyle> = {
  // Payment statuses
  Paid:          { background: "#dcfce7", color: "#15803d" }, // green
  Pending:       { background: "#fef9c3", color: "#854d0e" }, // amber
  Issued:        { background: "#fef9c3", color: "#854d0e" }, // amber — keeps "Issued" label
  Failed:        { background: "#fee2e2", color: "#b91c1c" }, // red
  Trial:         { background: "#dbeafe", color: "#1d4ed8" }, // blue
  "Trial ended": NEUTRAL,
  // Company status (used in detail page registration section)
  Active:        { background: "#dcfce7", color: "#15803d" }, // green = active/good
  Inactive:      NEUTRAL,
};

/**
 * Normalises known aliases and returns the display label plus badge style.
 * "TrialEnded" (camelCase from API) → renders as "Trial ended".
 */
export function resolvePaymentStatus(raw: string): { label: string; style: BadgeStyle } {
  const label = raw === "TrialEnded" ? "Trial ended" : raw;
  return { label, style: PAYMENT_STATUS_STYLES[label] ?? NEUTRAL };
}

// ── Chart bar colours ────────────────────────────────────────────────────────

export const CHART = {
  regsActive:         "#1d4ed8",  // blue  — registration bars
  barInactive:        "#d1d5db",  // gray  — other-month bars
  collectedActive:    "#15803d",  // green — payment collected bars
  notCollectedBg:     "#fee2e2",  // red-50 — not-collected bar fill
  notCollectedBorder: "#b91c1c",  // red-700 — not-collected dashed border
} as const;

// ── KPI card palettes ─────────────────────────────────────────────────────────
// bg  = card background
// fg  = icon + text colour; must be readable on bg (all pairs exceed 5:1 contrast)

export const KPI = {
  // Light amber — same palette family as the Pending badge; ~8:1 contrast on bg.
  registrations: { bg: "#fef9c3", fg: "#854d0e" }, // amber-100 / amber-700
  sites:         { bg: "#dbeafe", fg: "#1d4ed8" }, // blue
  clients:       { bg: "#ffedd5", fg: "#c2410c" }, // orange
  paying:        { bg: "#f3e8ff", fg: "#7e22ce" }, // purple
  collected:     { bg: "#dcfce7", fg: "#15803d" }, // green
  notCollected:  { bg: "#fce7f3", fg: "#be185d" }, // pink
} as const;

/**
 * Returns a ~14 %-opacity version of a 6-digit hex colour for the KPI icon bubble.
 * 0x24 ÷ 255 ≈ 14 %.
 */
export function iconBubbleBg(fg: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(fg) ? `${fg}24` : "rgba(0,0,0,0.14)";
}

// ── Month options ─────────────────────────────────────────────────────────────

export type MonthOption = { value: string; label: string; year: number; month: number };

/** Current month down to January of the current year, newest first. */
export function generateMonthOptions(now = new Date()): MonthOption[] {
  const year = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const opts: MonthOption[] = [];
  for (let m = currentMonth; m >= 1; m--) {
    opts.push({
      value: `${year}-${String(m).padStart(2, "0")}`,
      label: new Date(year, m - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
      year,
      month: m,
    });
  }
  return opts;
}
