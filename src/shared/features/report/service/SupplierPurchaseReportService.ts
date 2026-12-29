import { useAPIHelper } from '@/shared/helpers/ApiHelper';
import { buildQueryParams } from '@/shared/utils/buildQueryParams';
import type {
  SupplierPurchaseReportParams,
  SupplierPurchaseReportResponse,
  SupplierBillMaterialRow,
  SupplierSiteInfo,
} from '../DTOs/SupplierPurchaseReportProps';

const useSupplierPurchaseReportService = () => {
  const baseUrl = import.meta.env.VITE_SITE_SERVICE_BASE_URL || '';
  const apiHelper = useAPIHelper(baseUrl, true);

  const getSupplierPurchaseReport = async (
    params: SupplierPurchaseReportParams,
  ): Promise<SupplierPurchaseReportResponse> => {
    const { data } = await apiHelper.get<SupplierPurchaseReportResponse>(`purchase-reports/suppliers?${buildQueryParams({
      SiteId: params.SiteId,
      SupplierId: params.SupplierId,
      FromDate: params.FromDate,
      ToDate: params.ToDate,
    })}`);
    return data;
  };

  /**
   * Fetches bill-level material detail for the third screen.
   * Calls purchase-reports/suppliers filtered by SupplierId + SiteId,
   * then walks items[0] → sites[] → purchases[] → materials[].
   */
  const getSupplierBillDetail = async (
    supplierId: number,
    siteId: number,
    fromDate: string,
    toDate: string,
  ): Promise<SupplierBillMaterialRow[]> => {
    const { data } = await apiHelper.get<SupplierPurchaseReportResponse>(
      `purchase-reports/suppliers?${buildQueryParams({
        SupplierId: supplierId,
        SiteId: siteId || undefined,
        FromDate: fromDate,
        ToDate: toDate,
      })}`,
    );

    const supplierItem = data?.items?.[0];
    if (!supplierItem) return [];

    // Locate the specific site (or fall back to first when SiteId was omitted)
    const targetSite = siteId
      ? (supplierItem.sites?.find((s) => s.id === siteId || s.siteId === siteId)
          ?? supplierItem.sites?.[0])
      : supplierItem.sites?.[0];

    if (!targetSite) return [];

    const rows: SupplierBillMaterialRow[] = [];
    let idx = 0;

    for (const purchase of targetSite.purchases ?? []) {
      for (const pm of purchase.materials ?? []) {
        rows.push({
          key: `${purchase.billNumber}-${pm.material?.id ?? idx}-${idx}`,
          billNumber: String(purchase.billNumber ?? '—'),
          materialName: pm.material?.name ?? '—',
          quantity: pm.receivedQuantity ?? '0',
          unit: pm.material?.unit?.name ?? '—',
          rate: pm.rate ?? '0',
          additionalCharges: String(purchase.additionalCharges ?? '0'),
          discount: String(purchase.discount ?? '0'),
          totalAmount: pm.materialAmount ?? '0',
        });
        idx++;
      }
    }
    return rows;
  };

  const getSupplierSitesForExport = async (
    supplierId: number,
    fromDate: string,
    toDate: string,
    siteId?: number,
  ): Promise<SupplierSiteInfo[]> => {
    const { data } = await apiHelper.get<SupplierPurchaseReportResponse>(
      `purchase-reports/suppliers?${buildQueryParams({
        SupplierId: supplierId,
        SiteId: siteId || undefined,
        FromDate: fromDate,
        ToDate: toDate,
      })}`,
    );
    return data?.items?.[0]?.sites ?? [];
  };

  return { getSupplierPurchaseReport, getSupplierBillDetail, getSupplierSitesForExport };
};

export { useSupplierPurchaseReportService };
