import { WorkerGetStartedPage } from "../worker-get-started/WorkerGetStartedPage";
import { ContactCard } from "@/shared/components/ContactCard/ContactCard";
import { ContactCardSkeleton } from "@/shared/components/ContactCard/ContactCardSkeleton";
import { Header, Actions } from "@/shared/components/Header/Header";
import { ContactTypes } from "@/shared/features/contacts/DTOs/ContactProps";
import { WorkerStatusLegend } from "../../components/WorkerStatus/WorkerStatus";
import { useWorkerList } from "./useWorkList";
import { useNavigate } from "react-router-dom";
import { WorkersUrls } from "../../utils/urls";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { useState } from "react";
import { ComboboxField } from "@/shared/components/FormFields/ComboBoxField";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { DeleteConfirmDialog } from "@/shared/components/DeleteConfirmDialog/DeleteConfirmDialog";
import { SearchFilterBar } from "@/shared/components/SearchFilterBar/SearchFilterBar";
import { SearchFilterBarSkeleton } from "@/shared/components/SearchFilterBar/SearchFilterBarSkeleton";
import { useLanguage } from '@/shared/hooks/useLanguageContext';
import { usePermission } from '@/shared/hooks/usePermission';
import { ListPageHeaderSkeleton } from "@/shared/components/Header/ListPageHeaderSkeleton";

const WorkerListPage = () => {
  const navigate = useNavigate();
  const [filterOpen, setFilterOpen] = useState(false);
  const { t } = useLanguage();
  const { canEdit } = usePermission();
  const editable = canEdit('Worker');

  const {
    workerDetails,
    fetchWorker,
    handleWorkerSelect,
    confirmDelete,
    handleWorkerDelete,
    loading,
    searchLoading,
    deleteId,
    setDeleteId,
    searchText,
    setSearchText,
    workerCategory,
    setWorkerCategory,
    workerCategoryDetails,
    fetchWorkerCategories,
    appliedFilters,
    handleSearch,
    handleClearSearch,
    isFiltered,
  } = useWorkerList();

  if (!workerDetails.length && !appliedFilters && !loading) return <WorkerGetStartedPage />;

  return (
    <div className="min-h-screen w-full px-4 py-6">
      {/* Header */}
      {loading ? (
        <ListPageHeaderSkeleton buttonWidths={["w-32"]} />
      ) : (
        <Header title={t('Worker List')}>
          <Actions>
            <WorkerStatusLegend />
            <Button onClick={() => navigate(WorkersUrls.create)} disabled={!editable}>
              {t('Create Worker')}
            </Button>
          </Actions>
        </Header>
      )}

      <div className="flex justify-end ">
        {loading ? <SearchFilterBarSkeleton /> : (
          <SearchFilterBar
            appliedFilters={appliedFilters}
            placeholder={t('Search workers')}
            onFilterOpen={() => setFilterOpen(true)}
            onClearSearch={handleClearSearch}
          />
        )}
      </div>

      {/* Search Loading */}
      {searchLoading && (
        <p className="text-xs text-muted-foreground mt-2 text-right">
           {t('Searching...')}
        </p>
      )}

      {/* Worker Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4 mt-4 pb-4">
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <ContactCardSkeleton key={i} />
          ))
        ) : !workerDetails.length ? (
          <div className="col-span-full flex w-full flex-col items-center justify-center py-16 px-4">
            <p className="text-center text-muted-foreground text-sm break-words">{t('No workers found')}</p>
          </div>
        ) : (
          workerDetails.map((worker) => {
            const phone = worker.contact?.contactDetails?.find(
              (item) => item.contactType === ContactTypes.PHONE,
            )?.value;
            const email = worker.contact?.contactDetails?.find(
              (item) => item.contactType === ContactTypes.EMAIL,
            )?.value;
            return (
              <div
                key={worker.id}
                className="cursor-pointer"
                onClick={() => handleWorkerSelect(worker.id)}
              >
                <ContactCard
                  name={worker.name}
                  displayName={`${worker.name} [${worker.workerCategory?.name ?? ""}]`}
                  phone={phone}
                  email={phone ? undefined : email}
                  onDelete={(e: React.MouseEvent) =>
                    confirmDelete(e, worker.id)
                  }
                  permissionKey="Worker"
                  isActive={worker.isActive ?? true}
                />
              </div>
            );
          })
        )}
      </div>

      <Dialog open={filterOpen} onOpenChange={setFilterOpen}>
        <DialogContent className="sm:max-w-md bg-white dark:bg-[var(--card)]">
          <DialogHeader>
            <DialogTitle>Worker Search</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 pt-2">
            {/* Worker Name */}
            <div className="flex flex-col gap-1.5">
              <label className="text-base font-medium"> {t('Search Workers')}</label>
              <Input
                placeholder={t('Enter worker name')}
                value={searchText}
                maxLength={75}
                onChange={(e) => {
                  const sanitized = e.target.value
                    .replace(/[^a-zA-Z0-9.\s]/g, "")
                    .trimStart();
                  setSearchText(sanitized);
                }}
              />
            </div>

            {/* Worker Category */}
            <ComboboxField
              id="workerCategory"
              label= {t('Worker Category')}
              items={workerCategoryDetails}
              selectedValue={workerCategory?.value}
              onValueChange={(val) => {
                const selected = workerCategoryDetails.find(
                  (c) => c.value === val,
                );
                setWorkerCategory({
                  value: val,
                  name: selected?.label ?? "",
                });
              }}
              onSearch={fetchWorkerCategories}
            />

            {/* Search Button */}
            <Button
              onClick={() => {
                handleSearch();
                setFilterOpen(false);
              }}
              disabled={!isFiltered}
              className="w-full"
            >
               {t('Search')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <DeleteConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => deleteId && handleWorkerDelete(deleteId)}
        description={t('Are you sure you want to delete this worker?')}
      />
    </div>
  );
};

export { WorkerListPage };
