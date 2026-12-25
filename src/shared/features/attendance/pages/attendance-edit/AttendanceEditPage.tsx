import { useState } from 'react';
import { Header } from '@/shared/components/Header/Header';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent } from '@/shared/components/ui/card';
import { useAttendanceEditScreen } from './useAttendanceEdit';
import { UnsavedChangesDialog } from '@/shared/components/UnsavedChangesDialog/UnsavedChangesDialog';
import { AttendanceSplitCreationPage } from '../attendance-split-creation/AttendanceSplitCreationPage';
import AttendanceSplitList from '../attendance-split-list/AttendanceSplitList';
import { NameField } from '@/shared/components/FormFields/NameField';
import { ComboboxField } from '@/shared/components/FormFields/ComboBoxField';
import { DatePicker } from '@/shared/components/FormFields/DatePicker';
import { TextareaField } from '@/shared/components/FormFields/TextareaField';
import { usePermission } from '@/shared/hooks/usePermission';
import { X } from 'lucide-react';
import { FormActionButton } from '@/shared/components/FormActionButton/FormActionButton';
import { UploadButton } from '@/shared/components/UploadButton/UploadButton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog';
import { DeleteConfirmDialog } from '@/shared/components/DeleteConfirmDialog/DeleteConfirmDialog';
import { useLanguage } from '@/shared/hooks/useLanguageContext';
import { SkRow2, SkField, SkSectionHeader, SkTextarea, SkButtons } from '@/shared/components/EditPageSkeleton/EditPageSkeleton';

const AttendanceEditPage = () => {
  const { canEdit } = usePermission();
  const editable = canEdit('Attendance');
  const [splitOpen, setSplitOpen] = useState(false);
  const { t } = useLanguage();

  const {
    siteDetails,
    workTypeDetails,
    workerDetails,
    wageTypeDetails,
    workModeDetails,
    error,
    siteId,
    workType,
    workerId,
    wageTypeId,
    workModeId,
    notes,
    workedQuantity,
    date,
    attendanceSplit,
    uploadedImages,
    loading,
    viewImages,
    setViewImages,
    removeImages,
    setRemoveImages,
    setAttendanceSplit,
    setDate,
    setWorkedQuantity,
    setSiteId,
    setWorkType,
    setWorkerId,
    setWageTypeId,
    setWorkModeId,
    setNotes,
    setUploadedImages,
    fetchSites,
    fetchWorkTypes,
    fetchWorkers,
    fetchWageTypes,
    fetchWorkModes,
    showUnsavedDialog,
    handleBackPress,
    handleKeepEditing,
    handleDiscardChanges,
    handleSaveFromDialog,
    handleSubmit,
    confirmDelete,
    handleDelete,
    cancelDelete,
    deleteIndex,
    handleImageUpload,
    workQuantityIndicator,
  } = useAttendanceEditScreen();

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSubmit();
  };

  if (loading) {
    return (
      <div className="w-full min-h-screen px-4 pb-10">
        <Header title={t('Edit Attendance')} />
        <Card className="mt-4">
          <CardContent className="pt-4">
            <div className="flex flex-col gap-4">
              <SkRow2 />
              <SkRow2 />
              <SkRow2 />
              <SkField />
              <SkSectionHeader />
              <SkTextarea />
              <SkButtons />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen px-4 pb-10">

      <Header title={t('Edit Attendance')} />

      <Card className="mt-4">
        <CardContent className="pt-4">
          <form onSubmit={handleFormSubmit} className="flex flex-col gap-4">

            {/* Row 1: Date + Site — always locked on edit */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <DatePicker
                date={date}
                onDateChange={setDate}
                errorMessage={error.date}
                label={t('Date')}
                required
                disable={true}
              />
              <ComboboxField
                id="site"
                label={t('Site')}
                items={siteDetails}
                selectedValue={siteId}
                onValueChange={setSiteId}
                onSearch={fetchSites}
                error={error.site}
                required
                disabled={true}
              />
            </div>

            {/* Row 2: Wage Type + Work Type — always locked on edit */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ComboboxField
                id="wageType"
                label={t('Wage Type')}
                items={wageTypeDetails}
                selectedValue={wageTypeId}
                onValueChange={setWageTypeId}
                onSearch={fetchWageTypes}
                error={error.wageType}
                required
                disabled={true}
              />
              <ComboboxField
                id="workType"
                label={t('Work Type')}
                items={workTypeDetails}
                selectedValue={workType.id.toString()}
                onValueChange={(val) => {
                  const found = workTypeDetails.find(i => i.value === val);
                  if (found?.allItems) setWorkType(found.allItems as any);
                }}
                onSearch={fetchWorkTypes}
                error={error.workType}
                required
                disabled={true}
              />
            </div>

            {/* Row 3: Worker + Work Mode */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ComboboxField
                id="worker"
                label={t('Worker')}
                items={workerDetails}
                selectedValue={workerId}
                onValueChange={setWorkerId}
                onSearch={fetchWorkers}
                error={error.worker}
                required
                disabled={true}
              />
              <ComboboxField
                id="workMode"
                label={t('Work Mode')}
                items={workModeDetails}
                selectedValue={workModeId}
                onValueChange={setWorkModeId}
                onSearch={fetchWorkModes}
                error={error.workMode}
                required
                disabled={!editable}
              />
            </div>

            {/* Worked Quantity — permission-based */}
            <NameField
              label={t('Worked Quantity')}
              inputValue={workedQuantity}
              setInputValue={setWorkedQuantity}
              placeholder={t('Enter Worked Quantity')}
              errorMessage={error.workedQuantity}
              required
              isDisabled={!editable}
            />

            {/* Worked vs Estimated Plan indicator */}
            {workQuantityIndicator && (
              <p
                className="text-sm font-semibold -mt-2"
                style={{ color: workQuantityIndicator.color }}
              >
                {workQuantityIndicator.text}
              </p>
            )}

            {/* Attendance Split */}
            {editable && (
              <FormActionButton
                heading={t('Attendance Split')}
                label={t('Add')}
                onClick={() => setSplitOpen(true)}
                isColsTwo
                required
                errorMessage={error.attendanceSplit}
              />
            )}

            <AttendanceSplitList
              attendanceSplit={attendanceSplit}
              setAttendanceSplit={setAttendanceSplit}
              confirmDelete={confirmDelete}
              workerCategoryId={workType.workerCategory.id}
            />

            {/* Images — existing saved + newly uploaded */}
            {((viewImages && viewImages.length > 0) || uploadedImages.length > 0) && (
              <div className="flex flex-row flex-wrap gap-3">
                {/* Existing saved images */}
                {viewImages?.filter(img => img?.staticBaseUrl && img?.imagePath).map((img, index) => (
                  <div key={img.id} className="relative w-20 h-20 rounded-lg overflow-hidden border border-[var(--border)]">
                    <img
                      src={`${img.staticBaseUrl}${img.imagePath}`}
                      alt={img.imagePath}
                      className="w-full h-full object-cover"
                    />
                    {editable && (
                      <button
                        type="button"
                        onClick={() => {
                          setRemoveImages(prev => [...prev, img]);
                          setViewImages(prev => prev.filter((_, i) => i !== index));
                        }}
                        className="absolute top-2 right-2 bg-destructive text-white rounded-full p-1"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                ))}

                {/* Newly uploaded images */}
                {uploadedImages.map((img, index) => (
                  <div key={index} className="relative w-20 h-20 rounded-lg overflow-hidden border border-[var(--border)]">
                    <img
                      src={img.uri}
                      alt={img.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-2 left-2 bg-green-600 text-white text-xs font-semibold px-2 py-0.5 rounded">
                      NEW
                    </span>
                    {editable && (
                      <button
                        type="button"
                        onClick={() => {
                          URL.revokeObjectURL(img.uri);
                          setUploadedImages(prev => prev.filter((_, i) => i !== index));
                        }}
                        className="absolute top-2 right-2 bg-destructive text-white rounded-full p-1"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Upload Button */}
            {editable && (
              <div className="flex">
                <UploadButton
                  text={t('Upload Images')}
                  onFilesSelected={handleImageUpload}
                />
              </div>
            )}

            <TextareaField
              label={t('Notes')}
              placeholder={t('Enter your Notes')}
              inputValue={notes}
              setInputValue={setNotes}
              isDisabled={!editable}
            />

            {editable && (
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="w-24"
                  onClick={handleBackPress}
                >
                  {t('Cancel')}
                </Button>
                <Button type="submit" className="w-24">
                  {t('Save')}
                </Button>
              </div>
            )}

          </form>
        </CardContent>
      </Card>

      {/* Attendance Split Dialog */}
      <Dialog open={splitOpen} onOpenChange={setSplitOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t('Attendance Split')}</DialogTitle>
          </DialogHeader>
          <AttendanceSplitCreationPage
            workerCategoryId={workType?.workerCategory?.id}
            attendanceSplit={attendanceSplit}
            setAttendanceSplit={setAttendanceSplit}
            onClose={() => setSplitOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <DeleteConfirmDialog
        open={deleteIndex !== null}
        onClose={cancelDelete}
        onConfirm={() => handleDelete(deleteIndex!)}
        description={t('Are you sure you want to remove this attendance split? This action cannot be undone.')}
      />

      <UnsavedChangesDialog
        open={showUnsavedDialog}
        onKeepEditing={handleKeepEditing}
        onDiscard={handleDiscardChanges}
        onSave={handleSaveFromDialog}
      />

    </div>
  );
};

export { AttendanceEditPage };