import { useParams, useSearchParams } from "react-router-dom";
import { useState } from "react";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import { Input } from "@/shared/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/shared/components/ui/radio-group";
import { Card, CardContent } from "@/shared/components/ui/card";
import { Dialog, DialogContent } from "@/shared/components/ui/dialog";
import { GoogleLocation } from "@/shared/components/FormFields/GoogleLocation/GoogleLocation";
import { ContactDetailForm } from "@/shared/components/ContactDetailForm/ContactDetailForm";
import { ContactEditForm } from "@/shared/features/contacts/components/ContactEditForm/ContactEditForm";
import { SupervisorListForm } from "../../components/SupervisorListForm/SuperVisorListForm";
import { SupervisorAddForm } from "../../components/SupervisorAddForm/SupervisorAddForm";
import { Header } from "@/shared/components/Header/Header";
import { useSiteEdit } from "./useSiteEdit";
import { UnsavedChangesDialog } from '@/shared/components/UnsavedChangesDialog/UnsavedChangesDialog';
import { ContactTypes } from "@/shared/features/contacts/DTOs/ContactProps";
import { ComboboxField } from "@/shared/components/FormFields/ComboBoxField";
import { FormActionButton } from "@/shared/components/FormActionButton/FormActionButton";
import { FormSubmissionButtons } from "@/shared/components/FormFields/FormSubmissionButton";
import { NameField } from "@/shared/components/FormFields/NameField";
import { useLanguage } from "@/shared/hooks/useLanguageContext";
import { usePermission } from "@/shared/hooks/usePermission";
import { SkRow2, SkButtons } from '@/shared/components/EditPageSkeleton/EditPageSkeleton';
import { PlanUsageBlock } from "@/shared/features/subscription/components/PlanUsageBlock/PlanUsageBlock";
import { getSiteAccessLevel, isSiteReadOnly } from "../../utils/siteAccess";
import { isPaid } from "../../utils/sitePayment";
import { TriangleAlert } from "lucide-react";

const SiteEditPage = () => {
  const { t } = useLanguage();
  const { canEdit, canCreate } = usePermission();
  const { id } = useParams<string>();
  const [queryString] = useSearchParams();
  const [contactEditOpen, setContactEditOpen] = useState(false);
  const [supervisorAddOpen, setSupervisorAddOpen] = useState(false);

  const {
    name,
    setName,
    clientDetails,
    clientId,
    handleClientCreate,
    handleClientChange,
    fetchClients,
    googleLocation,
    setGoogleLocation,
    notes,
    setNotes,
    contact,
    contactId,
    contactDetails,
    fetchContacts,
    handleContactChange,
    handleContactCreate,
    handleContactEdit,
    primaryContactDetails,
    hasMoreDetails,
    error,
    handleSubmission,
    showUnsavedDialog,
    handleCancel,
    handleKeepEditing,
    handleDiscardChanges,
    handleSaveFromDialog,
    supervisorIds,
    setSupervisorIds,
    status,
    loading,
    setStatus,
    siteStatus,
    redirectUrl,
    redirectParams,
    siteDetails,
     wageTypeId,
  setWageTypeId,
  wageTypeDetails,
  fetchWageTypes,
  } = useSiteEdit(id as string, queryString);

  // A Read-Only (or Archived) site can be viewed but never edited —
  // independent of the user's own "Sites" permission.
  const readOnlySite = !!siteDetails && isSiteReadOnly(siteDetails);
  const editable = canEdit('Sites') && !readOnlySite;
  const level = siteDetails ? getSiteAccessLevel(siteDetails) : null;
  const siteIsPaid = siteDetails ? isPaid(siteDetails) : false;

  const handleMoreDetails = () => {
    if (contact) setContactEditOpen(true);
  };

  const handleSupervisorsAdd = () => setSupervisorAddOpen(true);

  if (loading) {
    return (
      <div className="w-full min-h-screen px-4 pb-10">
        <Header title={t("Edit Site")} />
        <Card className="mt-4">
          <CardContent className="flex flex-col gap-6">
            <SkRow2 />
            <SkRow2 />
            <SkRow2 />
            <SkRow2 />
            <SkButtons />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen px-4 pb-10">
      <Header title={t("Edit Site")} />

      {siteDetails && (
        <Card className="mt-4">
          <CardContent className=" flex flex-col gap-6">
            {/* Read-only / No Access notice — shown above the form when the site's access level
                prevents editing, regardless of the user's own permission. */}
            {readOnlySite && (
              <div className="flex gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                <TriangleAlert className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
                <p className="text-[15px] text-amber-800">
                  {level === "Archived"
                    ? t("This site has No Access. Editing is disabled.")
                    : t("This site is Read-Only. You can view its details, but editing is disabled.")}
                </p>
              </div>
            )}

            {/* Plan usage block — sits above the form fields */}
            <PlanUsageBlock siteId={Number(id)} isPaid={siteIsPaid} />

            {/* Row 1: Name + Client */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <NameField
                label={t("Name")}
                inputValue={name}
                setInputValue={setName}
                errorMessage={error.name}
                placeholder={t("Enter site name")}
                required
                isDisabled={!editable}
              />

              <ComboboxField
                id="client-combobox"
                label={t("Client")}
                items={clientDetails}
                selectedValue={clientId}
                onValueChange={handleClientChange}
                onSearch={fetchClients}
                onCreate={canCreate ? handleClientCreate : undefined}
                error={error.client}
                required
                disabled={!editable}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ComboboxField
                id="wage-type-combobox"
                label={t("Wage Type")}
                items={wageTypeDetails}
                selectedValue={wageTypeId}
                onValueChange={setWageTypeId}
                onSearch={fetchWageTypes}
                error={error.wageType}
                required
                disabled={!editable}
              />
              <div className="flex flex-col gap-3">
                <ComboboxField
                  id="contact-combobox"
                  label={t("Contact")}
                  items={contactDetails}
                  selectedValue={contactId}
                  onValueChange={handleContactChange}
                  onSearch={fetchContacts}
                  onCreate={canCreate ? handleContactCreate : undefined}
                  error={error.contact}
                  required
                  disabled={!editable}
                />
                {contactId && (
                  <ContactDetailForm
                    handleContactEdit={handleContactEdit}
                    primaryContactDetails={primaryContactDetails}
                    hasMoreDetails={hasMoreDetails}
                    handleMoreDetails={handleMoreDetails}
                    isAddDisabled={!editable}
                    classNames="mt-4"
                  />
                )}
              </div>
            </div>

            {/* Row 2: Location + Notes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <GoogleLocation
                  errorMessage={error.googleLocation}
                  inputValue={googleLocation}
                  setInputValue={setGoogleLocation}
                  required
                  disabled={!editable}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="notes" className="text-base font-medium">
                  {t("Notes")}
                </Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t("Enter your notes")}
                  rows={4}
                  disabled={!editable}
                />
              </div>
            </div>

            {/* Row 3: Supervisors + Status */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-3">
                <FormActionButton
                  heading={t("Supervisors")}
                  label={t("Add")}
                  onClick={handleSupervisorsAdd}
                  isColsTwo={true}
                  isAddDisabled={!editable}
                />
                {supervisorIds.length > 0 && (
                  <SupervisorListForm
                    supervisorIds={supervisorIds}
                    setSupervisorIds={setSupervisorIds}
                    isDisabled={!editable}
                  />
                )}
              </div>

              <div className="flex flex-col gap-2">
                <Label className="text-base font-medium">{t("Status")}</Label>
                <RadioGroup
                  value={status}
                  onValueChange={editable ? setStatus : undefined}
                  className="flex flex-col gap-2 md:flex-row md:flex-wrap md:gap-4"
                >
                  {siteStatus.map((item) => (
                    <div key={item.value} className="flex items-center gap-2">
                      <RadioGroupItem
                        value={item.value}
                        id={`status-${item.value}`}
                        disabled={!editable}
                      />
                      <Label
                        htmlFor={`status-${item.value}`}
                        className="font-sm cursor-pointer"
                      >
                        {item.label}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>
            </div>

            {/* Footer: Cancel + Save */}
            <FormSubmissionButtons
              onCancel={handleCancel}
              onSave={handleSubmission}
              disabled={!editable}
            />
          </CardContent>
        </Card>
      )}

      {contact && (
        <Dialog open={contactEditOpen} onOpenChange={setContactEditOpen}>
          <DialogContent>
            <ContactEditForm
              contactList={contact}
              setContactList={handleContactEdit}
              selectedItem={
                contact.contactDetails[0]
                  ? {
                      id: 0,
                      type: contact.contactDetails[0].contactType,
                      value: contact.contactDetails[0].value,
                    }
                  : { id: 0, type: ContactTypes.PHONE, value: "" }
              }
              onClose={() => setContactEditOpen(false)}
            />
          </DialogContent>
        </Dialog>
      )}
      {/* Supervisor Add Dialog */}
      <Dialog open={supervisorAddOpen} onOpenChange={setSupervisorAddOpen}>
        <DialogContent>
          <SupervisorAddForm
            supervisorIds={siteDetails?.supervisors?.map((s) => s.id) ?? []}
            setSupervisorIds={setSupervisorIds}
            redirectUrl={redirectUrl}
            redirectParams={redirectParams}
            onClose={() => setSupervisorAddOpen(false)}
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

export { SiteEditPage };
