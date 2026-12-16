import type { AddOnType } from "../DTOs/SubscriptionProps";
import type { AccessLevelKey } from "../DTOs/SubscriptionProps";

// Spec §8: storage add-ons on Full Access and Read-Only; GPS top-ups on Full Access only.
const isGpsAddOn = (addOn: AddOnType) => (addOn.gpsHits ?? 0) > 0;

const isAddOnAllowed = (addOn: AddOnType, level: AccessLevelKey) =>
  level === "FullAccess" || (level === "ReadOnly" && !isGpsAddOn(addOn));

// Grey-out when the site's current access level prohibits this add-on type.
const isAddOnRestricted = (addOn: AddOnType, accessLevel: AccessLevelKey | null) =>
  !!accessLevel && !isAddOnAllowed(addOn, accessLevel);

// Guard against runaway taps — not a pricing limit.
const MAX_ADD_ON_QUANTITY = 10;

// Quantities are repeated ids: 2 × 5 GB add-on → [id, id].
const countAddOn = (selectedIds: number[], addOnId: number) =>
  selectedIds.filter(id => id === addOnId).length;

const changeAddOnQuantity = (selectedIds: number[], addOnId: number, delta: 1 | -1): number[] => {
  if (delta > 0) {
    return countAddOn(selectedIds, addOnId) >= MAX_ADD_ON_QUANTITY
      ? selectedIds
      : [...selectedIds, addOnId];
  }
  const index = selectedIds.lastIndexOf(addOnId);
  return index < 0
    ? selectedIds
    : [...selectedIds.slice(0, index), ...selectedIds.slice(index + 1)];
};

// Active catalog add-ons split into storage and GPS groups, cheapest first.
const groupAddOns = (addOns: AddOnType[]) => {
  const byPrice = [...addOns].sort((a, b) => a.price - b.price);
  return {
    storage: byPrice.filter(a => !isGpsAddOn(a)),
    gps:     byPrice.filter(isGpsAddOn),
  };
};

export {
  MAX_ADD_ON_QUANTITY,
  isGpsAddOn,
  isAddOnAllowed,
  isAddOnRestricted,
  countAddOn,
  changeAddOnQuantity,
  groupAddOns,
};
