import type { TrialStatus } from "../DTOs/SubscriptionProps";

// What the subscription banner should display, or null to hide it.
//   trial   → trial running: days left + Subscribe CTA
//   noSites → trial running with no sites: point to Create Site instead
//   ended   → trial ended, nothing ever paid: Subscribe CTA
//   unpaid  → paid account with unpaid sites: list their names + Subscribe CTA
type TrialBannerState =
  | { kind: "trial"; daysRemaining: number | null }
  | { kind: "noSites"; daysRemaining: number | null }
  | { kind: "ended" }
  | { kind: "unpaid"; siteNames: string[] }
  | null;

type BannerSite = {
  name: string;
  isPaidForCurrentMonth?: boolean | null;
};

const ENDED = /cancel|expire|ended/;
const RUNNING = /active|trial|running|ongoing/;

// A paid account: any site paid this month, or the trial was cancelled because
// the account upgraded to a paid subscription.
const isPaidAccount = (trial: TrialStatus | null, sites: BannerSite[]) =>
  sites.some((s) => s.isPaidForCurrentMonth === true) ||
  /upgrad|convert/i.test(trial?.cancelledReason ?? "") ||
  /^(paid|converted|upgraded)$/i.test(trial?.status ?? "");

const isUnpaid = (s: BannerSite) => s.isPaidForCurrentMonth === false;

// Ported directly from mobile trialBanner.ts (toTrialBannerState).
// sites is null when unknown: then the first-site prompt and unpaid list are
// never shown, so a failed lookup cannot tell a customer something wrong.
const toTrialBannerState = (
  trial: TrialStatus | null,
  sites: BannerSite[] | null = null,
): TrialBannerState => {
  const status = (trial?.status ?? "").toLowerCase();

  if (status && !ENDED.test(status) && RUNNING.test(status)) {
    return {
      kind: sites?.length === 0 ? "noSites" : "trial",
      daysRemaining: trial?.daysRemaining ?? null,
    };
  }

  if (isPaidAccount(trial, sites ?? [])) {
    const siteNames = (sites ?? []).filter(isUnpaid).map((s) => s.name);
    return siteNames.length ? { kind: "unpaid", siteNames } : null;
  }

  return ENDED.test(status) ? { kind: "ended" } : null;
};

export { toTrialBannerState };
export type { TrialBannerState, BannerSite };
