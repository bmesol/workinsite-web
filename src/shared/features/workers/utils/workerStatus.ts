export const WORKER_STATUS_LIST = [
  { key: "active",   labelKey: "Active Worker",   color: "var(--success-color)" },
  { key: "inactive", labelKey: "Inactive Worker",  color: "var(--danger-color)"  },
] as const;

export function getWorkerStatusColor(isActive: boolean): string {
  return isActive ? "var(--success-color)" : "var(--danger-color)";
}
