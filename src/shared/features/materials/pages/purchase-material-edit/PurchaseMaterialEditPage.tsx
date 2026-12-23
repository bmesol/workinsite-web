import React from "react";
import { Button } from "@/shared/components/ui/button";
import { SelectField } from "@/shared/components/FormFields/SelectField";

import { usePurchaseMaterialsEdit } from "./usePurchaseMaterialEdit";
import type {
  PurchaseMaterialCreationListProps,
  PurchaseMaterialUpdationListProps,
} from "../../DTOs/PurchaseMaterialProps";
import PurchasePhoto from "../purchase-photo/PurchasePhoto";
import { ComboboxField } from "@/shared/components/FormFields/ComboBoxField";
// ── Replaced imports ──
import { NameField } from "@/shared/components/FormFields/NameField";
import { TextareaField } from "@/shared/components/FormFields/TextareaField";
import { DatePicker } from "@/shared/components/FormFields/DatePicker";
import type { ReceivedQualityTypes } from "../../DTOs/PurchaseProps";
import { useLanguage } from "@/shared/hooks/useLanguageContext";
import { usePermission } from "@/shared/hooks/usePermission";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";

interface Props {
  newPurchaseMaterials: PurchaseMaterialCreationListProps[];
  setNewPurchaseMaterials: React.Dispatch<
    React.SetStateAction<PurchaseMaterialCreationListProps[]>
  >;
  updatedPurchaseMaterials?: PurchaseMaterialUpdationListProps[];
  setUpdatedPurchaseMaterials?: React.Dispatch<
    React.SetStateAction<PurchaseMaterialUpdationListProps[]>
  >;
  selectedItem: {
    index: number;
    value:
      | PurchaseMaterialCreationListProps
      | PurchaseMaterialUpdationListProps;
  };
  closeModal: () => void;
  removedPurchaseMaterialIds?: number[];
  setRemovedPurchaseMaterialIds?: React.Dispatch<
    React.SetStateAction<number[]>
  >;
}

const PurchaseMaterialsEditScreen = (props: Props) => {
  const { t } = useLanguage();
  const { canEdit } = usePermission();
  const editable = canEdit('Purchase');

  const {
    materialId,
    setMaterialId,
    handleReceivedQuantityChange,
    rate,
    setRate,
    additionalCharges,
    setAdditionalCharges,
    discount,
    setDiscount,
    receivedQuality,
    setReceivedQuality,
    receivedDate,
    setReceivedDate,
    receivedQuantity,
    setReceivedQuantity,
    notes,
    setNotes,
    materialDetails,
    fetchMaterials,
    ReceivedQualityItems,
    uploadedImages,
    setUploadedImages,
    handleImageUpload,
    handleFileChange,
    fileInputRef,
    handleSubmit,
    showDuplicateDialog,
    confirmDuplicateSubmit,
    cancelDuplicateSubmit,
    error,
    showImage,
    setShowImage,
    removedImages,
    setRemovedImages,
    minQuantity,
  } = usePurchaseMaterialsEdit(props);

  const MinQuantityBadge = () => {
    if (!minQuantity || minQuantity <= 0) return null;

    const entered = parseFloat(receivedQuantity);
    const isBelow = !isNaN(entered) && entered < minQuantity;

    return (
      <div
        className={`self-start px-2.5 py-1 rounded-md border text-xs font-medium -mt-2 ${
          isBelow
            ? "bg-red-50 border-red-200 text-red-600"
            : "bg-blue-50 border-blue-200 text-blue-700"
        }`}
      >
        {isBelow
          ? `⚠  Value must be ${minQuantity} or greater`
          : `✓  Minimum allowed: ${minQuantity}`}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-4 max-h-[70vh] overflow-y-auto px-4 py-2 pr-3">
      {/* ── Material ── */}
      <ComboboxField
        id="material"
        label={t("Material")}
        required
        items={materialDetails}
        selectedValue={materialId}
        onValueChange={setMaterialId}
        onSearch={fetchMaterials}
        error={error.materialId}
        disabled={!editable}
      />

      {/* ── Quantity ── */}
      <NameField
        label={t("Received Quantity")}
        required
        inputValue={receivedQuantity}
        setInputValue={handleReceivedQuantityChange}
        placeholder={t("Enter Received Quantity")}
        errorMessage={error.receivedQuantity}
        regex="^[0-9]*\.?[0-9]*$"
        isDisabled={!editable}
      />
      <MinQuantityBadge />

      {/* ── Rate ── */}
      <NameField
        label={t("Rate (₹/Unit)")}
        required
        inputValue={rate}
        setInputValue={setRate}
        placeholder={t("Enter Rate")}
        errorMessage={error.rate}
        regex="^[0-9]*\.?[0-9]*$"
        isDisabled={!editable}
      />
      {/* ── Additional Charges ── */}
      <NameField
        label={t("Additional Charges")}
        inputValue={additionalCharges}
        setInputValue={setAdditionalCharges}
        placeholder={t("Enter Additional Charges")}
        regex="^[0-9]*\.?[0-9]*$"
        isDisabled={!editable}
      />
      {/* ── Discount ── */}
      <NameField
        label={t("Discount")}
        inputValue={discount}
        setInputValue={setDiscount}
        placeholder={t("Enter Discount")}
        regex="^[0-9]*\.?[0-9]*$"
        isDisabled={!editable}
      />

      {/* ── Received Quality ── */}
      <SelectField
        label={t("Received Quality")}
        required
        items={ReceivedQualityItems}
        selectedValue={receivedQuality}
        onValueChange={(val) => setReceivedQuality(val as ReceivedQualityTypes)}
        placeholder="Select Quality"
        errorMessage={error.receivedQuality}
        isDisabled={!editable}
      />

      {/* ── Received Date ── */}
      <DatePicker
        label={t("Received Date")}
        required
        date={receivedDate}
        onDateChange={setReceivedDate}
        errorMessage={error.receivedDate}
        defaultDate
        disable={!editable}
      />

      {/* ── Notes ── */}
      <TextareaField
        label={t("Notes")}
        inputValue={notes && notes !== "null" ? notes : ""}
        setInputValue={setNotes}
        placeholder={t("Enter your Notes")}
        isDisabled={!editable}
      />
      {/* ── Photos ── */}
      <PurchasePhoto
        photo={uploadedImages}
        setPhoto={setUploadedImages}
        showImages={showImage}
        setShowImages={setShowImage}
        removeImages={removedImages}
        setRemoveImages={setRemovedImages}
        permissionKey="Purchase"
      />

      {/* ── Upload button ── */}
      <Button variant="outline" onClick={handleImageUpload} disabled={!editable}>
        {t("Upload Images")}
      </Button>

      {/* ── Hidden file input ── */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleFileChange}
      />

      {/* ── Submit ── */}
      <Button onClick={handleSubmit} className="w-full" disabled={!editable}>
        Update
      </Button>

      {/* Duplicate Material Confirmation */}
      <AlertDialog open={showDuplicateDialog} onOpenChange={(open) => !open && cancelDuplicateSubmit()}>
        <AlertDialogContent
          className="gap-0 overflow-hidden rounded-2xl border-0 bg-white p-0 shadow-xl"
          style={{ maxWidth: 'min(calc(100% - 2rem), 22rem)' }}
        >
          <div className="bg-white px-6 pt-5 pb-2">
            <AlertDialogHeader className="space-y-1 text-left">
              <AlertDialogTitle className="text-xl font-semibold text-black">
                {t("Duplicate Material")}
              </AlertDialogTitle>
              <AlertDialogDescription className="text-sm text-gray-600">
                {t("This material is already added in this purchase. Do you want to continue?")}
              </AlertDialogDescription>
            </AlertDialogHeader>
          </div>
          <AlertDialogFooter className="flex-row justify-end gap-3 space-x-0 bg-white px-6 pt-0 pb-4">
            <AlertDialogCancel asChild>
              <Button variant="outline" className="cursor-pointer" onClick={cancelDuplicateSubmit}>
                {t("No")}
              </Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button className="cursor-pointer" onClick={confirmDuplicateSubmit}>
                {t("Yes")}
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default PurchaseMaterialsEditScreen;
