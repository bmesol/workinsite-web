export const SUPPLIER_STATUS_LIST = [
  { key: "active",   labelKey: "Active Supplier",   color: "var(--success-color)" },
  { key: "inactive", labelKey: "Inactive Supplier",  color: "var(--danger-color)"  },
] as const;

export function getSupplierStatusColor(isActive: boolean): string {
  return isActive ? "var(--success-color)" : "var(--danger-color)";
}
