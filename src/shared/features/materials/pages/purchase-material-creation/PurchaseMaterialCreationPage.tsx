import React from 'react';
import { Button } from '@/shared/components/ui/button';
import { ComboboxField } from '@/shared/components/FormFields/ComboBoxField';
import { NameField } from '@/shared/components/FormFields/NameField';
import { TextareaField } from '@/shared/components/FormFields/TextareaField';
import { DatePicker } from '@/shared/components/FormFields/DatePicker';
import { SelectField } from '@/shared/components/FormFields/SelectField';
import PurchasePhoto from '../purchase-photo/PurchasePhoto';
import { usePurchaseMaterialsCreation } from './usePurchaseMaterialCreation';
import type {
  PurchaseMaterialCreationListProps,
  PurchaseMaterialUpdationListProps,
} from '../../DTOs/PurchaseMaterialProps';
import type { ReceivedQualityTypes } from '../../DTOs/PurchaseProps';
import { useLanguage } from '@/shared/hooks/useLanguageContext';
import { UploadButton } from '@/shared/components/UploadButton/UploadButton';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog';

interface PurchaseMaterialsProps {
  purchaseMaterials: PurchaseMaterialCreationListProps[];
  setPurchaseMaterials: (value: PurchaseMaterialCreationListProps[]) => void;
  onClose?: () => void;
  addPurchaseMaterial: (item: PurchaseMaterialCreationListProps) => void;
  updatedPurchaseMaterials?: PurchaseMaterialUpdationListProps[];
}

const PurchaseMaterialsCreationScreen: React.FC<PurchaseMaterialsProps> = ({
  purchaseMaterials,
  setPurchaseMaterials,
  onClose,
  addPurchaseMaterial,
  updatedPurchaseMaterials,
}) => {
  const { t } = useLanguage();

  const {
    materialId,
    setMaterialId,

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
    handleAddPurchaseItem,
    showDuplicateDialog,
    confirmDuplicateAdd,
    cancelDuplicateAdd,
    error,
  } = usePurchaseMaterialsCreation({
    purchaseMaterials,
    setPurchaseMaterials,
    onClose,
    addPurchaseMaterial,
    updatedPurchaseMaterials,
  });

  return (
   <div className="flex flex-col gap-4 max-h-[70vh] overflow-y-auto px-2 py-2 pr-2">

      {/* Material */}
      <ComboboxField
        id="material"
        label={t("Material")}
        items={materialDetails}
        selectedValue={materialId}
        onValueChange={setMaterialId}
        onSearch={fetchMaterials}
        required={true}
        error={error.materialId}
        className="bg-transparent dark:bg-transparent"
      />

     <NameField
        label={t("Received Quantity")}
        inputValue={receivedQuantity}
        setInputValue={setReceivedQuantity}
        placeholder={t("Enter Received Quantity")}
        required={true}
        regex="^[0-9]*\.?[0-9]*$"
        errorMessage={error.receivedQuantity}
        inputClassName="bg-transparent dark:bg-transparent"
      />

      {/* Rate */}
      <NameField
        label={t("Rate (₹/Unit)")}
        inputValue={rate}
        setInputValue={setRate}
        placeholder={t("Enter Rate")}
        required={true}
        regex="^[0-9]*\.?[0-9]*$"
        errorMessage={error.rate}
      />

      {/* Additional Charges */}
      <NameField
        label={t("Additional Charges")}
        inputValue={additionalCharges}
        setInputValue={setAdditionalCharges}
        placeholder={t("Enter Additional Charges")}
        regex="^[0-9]*\.?[0-9]*$"
      />

      {/* Discount */}
      <NameField
        label={t("Discount")}
        inputValue={discount}
        setInputValue={setDiscount}
        placeholder={t("Enter Discount")}
        regex="^[0-9]*\.?[0-9]*$"
      />

      {/* Received Quality */}
    <SelectField
  label={t("Received Quality")}
  items={ReceivedQualityItems}
  selectedValue={receivedQuality}
  onValueChange={(val) => setReceivedQuality(val as ReceivedQualityTypes)}
  required={true}
  errorMessage={error.receivedQuality}
/>

      {/* Received Date */}
      <DatePicker
        label={t("Received Date")}
        date={receivedDate}
        onDateChange={setReceivedDate}
        required={true}
        errorMessage={error.receivedDate}
        defaultDate={true}
        className="bg-transparent dark:bg-transparent"
      />

      {/* Received Quantity */}


      {/* Notes */}
      <TextareaField
        label={t("Notes")}
        inputValue={notes}
        setInputValue={setNotes}
        placeholder={t("Enter your Notes")}
      />

      {/* Purchase Photos */}
      <PurchasePhoto
        photo={uploadedImages}
        setPhoto={setUploadedImages}
      />

      {/* Image Upload */}
      <div className="flex">
        <UploadButton
          text={t("Upload Images")}
          onFilesSelected={handleImageUpload}
        />
      </div>

      {/* Add Button */}
      <Button onClick={handleAddPurchaseItem} className="w-full">
        {t("Add")}
      </Button>

      {/* Duplicate Material Confirmation */}
      <AlertDialog open={showDuplicateDialog} onOpenChange={(open) => !open && cancelDuplicateAdd()}>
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
              <Button variant="outline" className="cursor-pointer" onClick={cancelDuplicateAdd}>
                {t("No")}
              </Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button className="cursor-pointer" onClick={confirmDuplicateAdd}>
                {t("Yes")}
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
};

export default PurchaseMaterialsCreationScreen;
