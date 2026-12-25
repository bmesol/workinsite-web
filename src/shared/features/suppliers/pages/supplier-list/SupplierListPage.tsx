import { SupplierGetStartedPage } from "../supplier-get-started/SupplierGetStartedPage";
import { ContactCard } from "@/shared/components/ContactCard/ContactCard";
import { ContactCardSkeleton } from "@/shared/components/ContactCard/ContactCardSkeleton";
import { Header, Actions } from "@/shared/components/Header/Header";
import { SupplierStatusLegend } from "../../components/SupplierStatus/SupplierStatus";
import { ContactTypes } from "../../../contacts/DTOs/ContactProps";
import { useSupplierList } from "./useSupplierList";
import { SuppliersUrls } from "../../utils/urls";
import { useNavigate } from "react-router-dom";
import { Button } from "@/shared/components/ui/button";
import { SearchBar } from "@/shared/components/SearchBar/SearchBar";
import { SearchBarSkeleton } from "@/shared/components/SearchBar/SearchBarSkeleton";
import { useState } from "react";
import { DeleteConfirmDialog } from "@/shared/components/DeleteConfirmDialog/DeleteConfirmDialog";
import { useLanguage } from '@/shared/hooks/useLanguageContext';
import { usePermission } from '@/shared/hooks/usePermission';
import { ListPageHeaderSkeleton } from "@/shared/components/Header/ListPageHeaderSkeleton";

const SupplierListPage = () => {
  const navigate = useNavigate();
  const [searchValue, setSearchValue] = useState("");
  const { t } = useLanguage();
  const { canEdit } = usePermission();
  const editable = canEdit('Suppliers');

  const {
    supplierDetails,
    fetchSupplier,
    handleSupplierSelect,
    confirmDelete,
    handleSupplierDelete,
    hasSearchFilter,
    loading,
    deleteId,
    setDeleteId,
  } = useSupplierList();

  if (!supplierDetails.length && !hasSearchFilter && !loading)
    return <SupplierGetStartedPage />;

  return (
    <div className="min-h-screen w-full px-4 py-6">
      {/* Header */}
      {loading ? (
        <ListPageHeaderSkeleton buttonWidths={["w-28"]} />
      ) : (
        <Header title={t('Supplier List')}>
          <Actions>
            <SupplierStatusLegend />
            <Button onClick={() => navigate(SuppliersUrls.create)} disabled={!editable}>
              {t('New Supplier')}
            </Button>
          </Actions>
        </Header>
      )}

      {/* SearchBar */}
      <div className="flex justify-end mt-4 mb-4">
        <div className="w-full md:w-3/12">
          {loading ? <SearchBarSkeleton /> : (
            <SearchBar
              searchText={searchValue}
              setSearchText={(val) => {
                setSearchValue(val);
                fetchSupplier(val);
              }}
              searchCategory={t('Suppliers')}
            />
          )}
        </div>
      </div>

      {/* Supplier Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pb-4">
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <ContactCardSkeleton key={i} />
          ))
        ) : !supplierDetails.length ? (
          <div className="col-span-full flex w-full flex-col items-center justify-center py-16 px-4">
            <p className="text-center text-muted-foreground text-sm break-words">{t('No suppliers found')}</p>
          </div>
        ) : (
          supplierDetails.map((supplier) => (
            <div
              key={supplier.id}
              onClick={() => handleSupplierSelect(supplier.id)}
              className="cursor-pointer"
            >
              <ContactCard
                name={supplier.name}
                phone={
                  supplier.contact?.contactDetails?.find(
                    (item) => item.contactType === ContactTypes.PHONE,
                  )?.value
                }
                email={
                  supplier.contact?.contactDetails?.find(
                    (item) => item.contactType === ContactTypes.EMAIL,
                  )?.value
                }
                onDelete={(e: React.MouseEvent) =>
                  confirmDelete(e, supplier.id)
                }
                permissionKey="Suppliers"
                isActive={supplier.isActive ?? true}
              />
            </div>
          ))
        )}
      </div>

      {/* Delete Confirm Dialog */}
      <DeleteConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => deleteId && handleSupplierDelete(deleteId)}
        description={t('Are you sure you want to delete this supplier?')}
      />
    </div>
  );
};

export { SupplierListPage };
