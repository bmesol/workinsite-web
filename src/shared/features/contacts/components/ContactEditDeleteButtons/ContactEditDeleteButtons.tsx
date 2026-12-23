import { useContactEditDeleteButtons } from "./useContactEditDeleteButtons";
import { ContactEditForm } from "../ContactEditForm/ContactEditForm";
import { ContactTypes } from "../../DTOs/ContactProps";
import type { ContactEditDeleteButtonsProps } from "./DTOs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { DeleteConfirmDialog } from "@/shared/components/DeleteConfirmDialog/DeleteConfirmDialog";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useLanguage } from "@/shared/hooks/useLanguageContext";

const ContactEditDeleteButtons = (props: ContactEditDeleteButtonsProps) => {
  const { contactList, setContactList, selectedItem, disabled } = props;
  const { handleDelete } = useContactEditDeleteButtons(props);
  const { t } = useLanguage();

  const [isOpen, setIsOpen] = useState(false);
  const [editItem, setEditItem] = useState<{ id: number; type: ContactTypes; value: string } | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);

  const handleEdit = (id: number, type: ContactTypes, value: string) => {
    setEditItem({ id, type, value });
    setIsOpen(true);
  };

  return (
    <div className="flex items-center gap-2 mr-2">

      {/* Edit Button */}
      <button
        onClick={() => !disabled && handleEdit(selectedItem.id, selectedItem.item.contactType, selectedItem.item.value)}
        disabled={disabled}
        className="p-1 rounded-md hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Pencil className="h-4 w-4 text-muted-foreground" />
      </button>

      {/* Delete Button */}
      <button
        onClick={() => !disabled && setPendingDeleteId(selectedItem.id)}
        disabled={disabled}
        className="p-1 rounded-md hover:bg-destructive/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Trash2 className="h-4 w-4 text-destructive" style={{ color: 'var(--danger-color)' }} />
      </button>

      {/* Edit Dialog */}
      {editItem && (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogContent onOpenAutoFocus={(e) => e.preventDefault()}>
            <DialogHeader>
              <DialogTitle>Contact Type</DialogTitle>
            </DialogHeader>
            <ContactEditForm
              contactList={contactList}
              setContactList={setContactList}
              selectedItem={editItem}
              onClose={() => setIsOpen(false)}
            />
          </DialogContent>
        </Dialog>
      )}

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmDialog
        open={pendingDeleteId !== null}
        onClose={() => setPendingDeleteId(null)}
        onConfirm={() => {
          if (pendingDeleteId !== null) {
            handleDelete(pendingDeleteId);
            setPendingDeleteId(null);
          }
        }}
        description={t("Are you sure you want to delete this additional detail?")}
      />

    </div>
  );
};

export { ContactEditDeleteButtons };