import { FormSubmissionButtons } from "@/shared/components/FormFields/FormSubmissionButton";
import { FormActionButton } from "@/shared/components/FormActionButton/FormActionButton";
import { TextareaField } from "@/shared/components/FormFields/TextareaField";
import { ContactsEditForm } from "@/shared/features/clients/components/ContactsEditForm/ContactEditForm";
import { NameField } from "@/shared/components/FormFields/NameField";
import { KycCreateForm } from "@/shared/components/Kyc/KycCreateForm/KycCreateForm";
import { Header } from "@/shared/components/Header/Header";
import { KycTypes } from "@/shared/components/Kyc/KycTypes/KycTypes";
import { ContactDetailForm } from "@/shared/components/ContactDetailForm/ContactDetailForm";
import { useParams, useSearchParams } from "react-router-dom";
import { Card } from "@/shared/components/ui/card";
import type { Client } from "../../DTOs/ClientProps";
import { useClientEdit } from "./useClientEdit";
import { UnsavedChangesDialog } from '@/shared/components/UnsavedChangesDialog/UnsavedChangesDialog';
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { ComboboxField } from "@/shared/components/FormFields/ComboBoxField";
import { useLanguage } from '@/shared/hooks/useLanguageContext';
import { usePermission } from '@/shared/hooks/usePermission';
import { SkRow2, SkSectionHeader, SkTextarea, SkButtons } from '@/shared/components/EditPageSkeleton/EditPageSkeleton';

const ClientEditPage = () => {
  const { id } = useParams<string>();
  const [queryString] = useSearchParams();
  const { t } = useLanguage();
  const { canEdit, canCreate } = usePermission();
  const editable = canEdit('Clients');

  const [isKycOpen, setIsKycOpen] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);

  const {
    name,
    setName,
    notes,
    setNotes,
    clientDetails,
    setClientDetails,
    error,
    handleContactEdit,
    handleSubmission,
    showUnsavedDialog,
    handleCancel,
    handleKeepEditing,
    handleDiscardChanges,
    handleSaveFromDialog,
    isAddDisabled,
    contactDetails,
    contactId,
    handleContactCreate,
    handleContactChange,
    fetchContacts,
    contact,
    primaryContactDetails,
    hasMoreDetails,
    loading,
  } = useClientEdit(id as string, queryString);

  if (loading) {
    return (
      <div className="w-full min-h-screen px-4 pb-10">
        <Header title={t('Edit Client')} />
        <Card className="mt-4 p-6">
          <div className="flex flex-col gap-4">
            <SkRow2 />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SkSectionHeader />
              <SkSectionHeader />
            </div>
            <SkTextarea />
            <SkButtons />
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen px-4 pb-10">
      <Header title={t('Edit Client')} />

      <Card className="mt-4 p-6">
        <div className="flex flex-col gap-4">
          {/* Name + Contact Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <NameField
              inputValue={name}
              setInputValue={setName}
              errorMessage={error.name}
              required={true}
              isDisabled={!editable}
            />
            {(clientDetails as Client).contact.id && (
              <ComboboxField
                id="contact-combobox"
                label={t('Contact')}
                items={contactDetails}
                selectedValue={contactId}
                onValueChange={handleContactChange}
                onSearch={fetchContacts}
                onCreate={canCreate ? handleContactCreate : undefined}
                error={error.contact}
                required
                disabled={!editable}
              />
            )}
          </div>

          {/* KYC + Contact Details side by side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* KYC */}
            <div className="flex flex-col gap-3">
              <FormActionButton
                heading={t('KYC')}
                label={t('Add')}
                onClick={() => setIsKycOpen(true)}
                isAddDisabled={!editable || isAddDisabled}
                isColsTwo
              />
              <KycTypes
                details={{ kycDetails: clientDetails.kycDetails }}
                setDetails={(updated) =>
                  setClientDetails((prev) => ({
                    ...prev,
                    kycDetails: updated.kycDetails,
                  }))
                }
                isColsTwo
                disabled={!editable}
              />
            </div>

            {/* Contact Details */}
            <div className="flex flex-col gap-3">
              {contact.id ? (
                <ContactDetailForm
                  handleContactEdit={handleContactEdit}
                  primaryContactDetails={primaryContactDetails}
                  hasMoreDetails={hasMoreDetails}
                  handleMoreDetails={() => setIsContactOpen(true)}
                  isAddDisabled={!editable}
                />
              ) : null}
            </div>
          </div>

          {/* Notes */}
          {notes !== undefined && (
            <TextareaField
              label={t('Notes')}
              inputValue={`${notes ? notes : ""}`}
              setInputValue={setNotes}
              placeholder={t('Enter your notes')}
              isDisabled={!editable}
            />
          )}

          {/* Submit */}
          <FormSubmissionButtons
            onCancel={handleCancel}
            onSave={handleSubmission}
            disabled={!editable}
          />
        </div>
      </Card>

      {/* KYC Dialog */}
      <Dialog open={isKycOpen} onOpenChange={setIsKycOpen}>
        <DialogContent onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>{t('KYC Type')}</DialogTitle>
          </DialogHeader>
          <KycCreateForm
            details={{ kycDetails: clientDetails.kycDetails }}
            setDetails={(updated) =>
              setClientDetails((prev) => ({
                ...prev,
                kycDetails: updated.kycDetails,
              }))
            }
            onClose={() => setIsKycOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Contact More Details Dialog */}
      <Dialog open={isContactOpen} onOpenChange={setIsContactOpen}>
        <DialogContent onOpenAutoFocus={(e) => e.preventDefault()}>
          <ContactsEditForm
            contact={contact}
            onEdit={handleContactEdit}
            onClose={() => setIsContactOpen(false)}
          />
        </DialogContent>
      </Dialog>

      <UnsavedChangesDialog
        open={showUnsavedDialog}
        onKeepEditing={handleKeepEditing}
        onDiscard={handleDiscardChanges}
        onSave={handleSaveFromDialog}
      />
    </div>
  );
};

export { ClientEditPage };
