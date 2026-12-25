import { Phone, Trash2 } from "lucide-react";
import { useSupervisorListForm } from "./useSupervisorListForm";
import type { SupervisorListFormProps } from "./DTOs";
import { DeleteConfirmDialog } from "@/shared/components/DeleteConfirmDialog/DeleteConfirmDialog";
import { useLanguage } from "@/shared/hooks/useLanguageContext";
import { isActiveUser } from "@/shared/helpers/UserStatusHelper";

const SupervisorListForm = (props: SupervisorListFormProps) => {
  const { t } = useLanguage();
  const {
    supervisorList,
    pendingDeleteId,
    requestDelete,
    cancelDelete,
    confirmDelete,
  } = useSupervisorListForm(props);
  const { isDisabled } = props;

  return (
    <>
      {supervisorList.map((supervisor) => {
        const inactive = !isActiveUser(supervisor);
        return (
          <div
            className="flex items-center justify-between"
            key={supervisor.id}
            style={{ opacity: inactive ? 0.6 : 1 }}
          >
            <div className="flex items-center gap-3">
              {/* Badge — first letter avatar */}
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-medium shrink-0">
                {supervisor.name[0]}
              </div>
              <span className="text-sm text-foreground">
                {supervisor.name}
                {supervisor.role?.name ? (
                  <span className="text-sm font-normal text-muted-foreground"> ({supervisor.role.name})</span>
                ) : null}
                {inactive ? (
                  <span className="text-sm font-semibold" style={{ color: "var(--danger-color)" }}>
                    {" · "}{t("Inactive")}
                  </span>
                ) : null}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => !inactive && (window.location.href = `tel:${supervisor.phone}`)}
                disabled={inactive}
                className="transition-colors"
                style={{
                  color: inactive ? "var(--muted-foreground)" : "var(--muted-foreground)",
                  opacity: inactive ? 0.4 : 1,
                  cursor: inactive ? "not-allowed" : "pointer",
                }}
              >
                <Phone className="w-4 h-4" />
              </button>
              <button
                onClick={() => !isDisabled && requestDelete(supervisor.id)}
                disabled={isDisabled}
                className="transition-colors"
                style={{ opacity: isDisabled ? 0.4 : 1, cursor: isDisabled ? 'not-allowed' : 'pointer' }}
              >
                <Trash2 className="w-4 h-4 text-destructive" style={{ color: 'var(--danger-color)' }} />
              </button>
            </div>
          </div>
        );
      })}

      <DeleteConfirmDialog
        open={pendingDeleteId !== null}
        onClose={cancelDelete}
        onConfirm={confirmDelete}
        description={t("Are you sure you want to delete this supervisor?")}
      />
    </>
  );
};

export { SupervisorListForm };