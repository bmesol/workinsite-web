import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useSuperAdminDashboardService } from "../../services/SuperAdminDashboardService";
import type { CompanyDetail } from "../../DTOs/SuperAdminDashboard";

const useSuperAdminCompanyDetail = (tenantId: number) => {
  /*
   * useSuperAdminDashboardService() → useAPIHelper() → useLoading() returns
   * new show/hide arrow functions every render, making `service` a new object
   * every render. Storing it in a ref breaks the dep-chain so fetchDetail
   * stays stable and the mount-effect fires exactly once per tenantId.
   */
  const service = useSuperAdminDashboardService();
  const serviceRef = useRef(service);
  serviceRef.current = service;

  const [detail, setDetail] = useState<CompanyDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const isMounted = useRef(true);
  const initialized = useRef(false);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const fetchDetail = useCallback(async () => {
    // Show skeleton only on the very first load; keep data visible on refetch.
    if (!initialized.current) setLoading(true);
    setError(null);
    try {
      const data = await serviceRef.current.getCompanyDetail(tenantId);
      if (isMounted.current) {
        setDetail(data);
        initialized.current = true;
      }
    } catch {
      if (isMounted.current)
        setError("Failed to load company details. Please try again.");
    } finally {
      if (isMounted.current) setLoading(false);
    }
  // serviceRef / isMounted / initialized are refs — intentionally omitted.
  // tenantId is a stable primitive (route param); include it so a future
  // navigation to a different company detail page refetches correctly.
  }, [tenantId]); // eslint-disable-line react-hooks/exhaustive-deps

  // fetchDetail is stable (tenantId-only dep), so this fires exactly once
  // per company (or if tenantId ever changes within the same mount).
  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const doToggle = useCallback(
    async (isActive: boolean) => {
      setToggling(true);
      try {
        await serviceRef.current.toggleCompanyStatus(tenantId, isActive);
        if (isMounted.current) {
          setDetail((prev) =>
            prev
              ? { ...prev, registration: { ...prev.registration, isActive } }
              : prev,
          );
        }
      } catch (err: unknown) {
        const msg = (
          err as { response?: { data?: { message?: string }[] } }
        )?.response?.data?.[0]?.message;
        toast.error(msg || "Failed to update company status.");
      } finally {
        if (isMounted.current) setToggling(false);
      }
    },
    // tenantId is a stable primitive; serviceRef is a ref — intentionally omitted.
    [tenantId], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const handleToggle = useCallback(() => {
    if (!detail) return;
    if (detail.registration.isActive) {
      setConfirmOpen(true);
    } else {
      void doToggle(true);
    }
  }, [detail, doToggle]);

  const handleConfirmInactive = useCallback(() => {
    setConfirmOpen(false);
    void doToggle(false);
  }, [doToggle]);

  return {
    detail,
    loading,
    error,
    toggling,
    confirmOpen,
    handleToggle,
    handleConfirmInactive,
    handleCancelConfirm: () => setConfirmOpen(false),
    retry: fetchDetail,
  };
};

export { useSuperAdminCompanyDetail };
