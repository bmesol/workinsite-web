import { useLanguage } from "@/shared/hooks/useLanguageContext";
import { StatusLegendDialog } from "@/shared/components/StatusLegendDialog/StatusLegendDialog";
import { WORKER_STATUS_LIST } from "../../utils/workerStatus";

const WorkerStatusLegend = () => {
  const { t } = useLanguage();
  return (
    <StatusLegendDialog
      title={t("Worker Status")}
      ariaLabel={t("Worker Status Info")}
      items={WORKER_STATUS_LIST}
      note={t("Inactive Workers cannot be selected or assigned.")}
    />
  );
};

export { WorkerStatusLegend };
