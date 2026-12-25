import { useLanguage } from "@/shared/hooks/useLanguageContext";
import { StatusLegendDialog } from "@/shared/components/StatusLegendDialog/StatusLegendDialog";
import { SUPPLIER_STATUS_LIST } from "../../utils/supplierStatus";

const SupplierStatusLegend = () => {
  const { t } = useLanguage();
  return (
    <StatusLegendDialog
      title={t("Supplier Status")}
      ariaLabel={t("Supplier Status Info")}
      items={SUPPLIER_STATUS_LIST}
      note={t("Inactive Suppliers cannot be selected or assigned.")}
    />
  );
};

export { SupplierStatusLegend };
