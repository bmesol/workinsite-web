import { useAPIHelper } from '@/shared/helpers/ApiHelper';
import { buildQueryParams } from '@/shared/utils/buildQueryParams';
import type { PurchasePagedResult } from '../DTOs/PurchaseProps';

export interface MaterialPurchaseHistoryRecord {
  date: string;
  billNumber: string;
  quantity: string;
  rate: string;
  additionalCharges: string;
  discount: string;
  totalAmount: string;
  unit: string;
}

const useMaterialPurchaseHistoryService = () => {
  const baseUrl = import.meta.env.VITE_SITE_SERVICE_BASE_URL || '';
  const apiHelper = useAPIHelper(baseUrl, true);

  const getMaterialPurchaseHistory = async (
    materialId: number,
  ): Promise<MaterialPurchaseHistoryRecord[]> => {
    const { data } = await apiHelper.get<PurchasePagedResult>(
      `/purchases?${buildQueryParams({
        MaterialId: materialId,
        PageNumber: 1,
        PageSize: 100,
      })}`,
    );

    const purchases = data?.items ?? [];
    const records: MaterialPurchaseHistoryRecord[] = [];

    for (const purchase of purchases) {
      for (const pm of purchase.purchaseMaterials ?? []) {
        if (pm.material?.id === materialId) {
          const qty = parseFloat(pm.receivedQuantity ?? '0') || 0;
          const rate = parseFloat(pm.rate ?? '0') || 0;
          const addlCharges = parseFloat(pm.additionalCharges ?? '0') || 0;
          const disc = parseFloat(pm.discount ?? '0') || 0;
          records.push({
            date: purchase.date,
            billNumber: purchase.billNumber ?? '',
            quantity: pm.receivedQuantity?.toString() ?? '',
            rate: pm.rate?.toString() ?? '',
            additionalCharges: pm.additionalCharges?.toString() ?? '',
            discount: pm.discount?.toString() ?? '',
            totalAmount: ((qty * rate) + addlCharges - disc).toFixed(2),
            unit: pm.material?.unit?.name ?? '',
          });
        }
      }
    }

    // Sort descending by date
    records.sort((a, b) => (a.date < b.date ? 1 : -1));
    return records;
  };

  return { getMaterialPurchaseHistory };
};

export { useMaterialPurchaseHistoryService };
