import type { Site } from "../DTOs/SiteProps";
import { normalizeServerLevel } from "../../subscription/utils/accessLevel";
import type { AccessLevelKey } from "../../subscription/DTOs/SubscriptionProps";

type AccessInfo = Pick<Site, "accessLevel">;

const getSiteAccessLevel = (site: AccessInfo): AccessLevelKey | null =>
  normalizeServerLevel(site.accessLevel ?? null);

// No Access: cannot be opened at all — the Site List disables the row.
const isSiteLocked = (site: AccessInfo) => getSiteAccessLevel(site) === "Archived";

// Read-Only: can be opened and viewed, but every field + Save must stay disabled.
// Archived counts too — defence in depth if the user reaches the edit page via URL.
const isSiteReadOnly = (site: AccessInfo) => {
  const level = getSiteAccessLevel(site);
  return level === "ReadOnly" || level === "Archived";
};

export { getSiteAccessLevel, isSiteLocked, isSiteReadOnly };
