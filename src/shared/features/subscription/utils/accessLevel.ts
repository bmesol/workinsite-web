import type { AccessLevelKey } from "../DTOs/SubscriptionProps";

// Map server-returned strings (any casing) to canonical keys.
const normalizeServerLevel = (level: string | null): AccessLevelKey | null => {
  switch ((level ?? "").replace(/[\s_-]/g, "").toLowerCase()) {
    case "fullaccess":
      return "FullAccess";
    case "readonly":
      return "ReadOnly";
    case "archived":
    case "noaccess":
      return "Archived";
    case "trial":
      return "Trial";
    default:
      return null;
  }
};

const ACCESS_LEVEL_LABEL: Record<AccessLevelKey, string> = {
  FullAccess: "Full Access",
  ReadOnly: "Read-Only",
  Archived: "No Access",
  Trial: "Free Trial",
};

// Tailwind-compatible colour tokens per access level (bg + text).
const ACCESS_LEVEL_BADGE: Record<
  AccessLevelKey,
  { bg: string; text: string; border: string }
> = {
  FullAccess: {
    bg: "bg-green-100",
    text: "text-green-700",
    border: "border-green-200",
  },
  ReadOnly: {
    bg: "bg-blue-100",
    text: "text-blue-700",
    border: "border-blue-200",
  },
  Archived: {
    bg: "bg-gray-100",
    text: "text-gray-500",
    border: "border-gray-200",
  },
  Trial: {
    bg: "bg-orange-100",
    text: "text-orange-700",
    border: "border-orange-200",
  },
};

// Site plan state derived from accessLevel + isPaidForCurrentMonth + isTrial.
// Mirrors mobile addOnRules.ts deriveSitePlanState.
type SitePlanState = "notSubscribed" | "trial" | "archived" | "active";

const deriveSitePlanState = ({
  accessLevel,
  isPaidForCurrentMonth,
  isTrial,
}: {
  accessLevel: AccessLevelKey | null;
  isPaidForCurrentMonth?: boolean | null;
  isTrial: boolean;
}): SitePlanState => {
  if (accessLevel === "Archived") return "archived";
  if (isPaidForCurrentMonth === true) return "active";
  if (isPaidForCurrentMonth === false) {
    return isTrial || accessLevel === "Trial" ? "trial" : "notSubscribed";
  }
  if (!accessLevel) return "notSubscribed";
  return isTrial || accessLevel === "Trial" ? "trial" : "active";
};

export {
  normalizeServerLevel,
  ACCESS_LEVEL_LABEL,
  ACCESS_LEVEL_BADGE,
  deriveSitePlanState,
};
export type { SitePlanState };
