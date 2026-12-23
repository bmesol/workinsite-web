import { useEffect, useState, useRef } from 'react';
import { toast } from 'sonner';
import type { Material } from '../../DTOs/MaterialProps';
import { ReceivedQualityTypes } from '../../DTOs/PurchaseProps';
import type { PurchaseViewImage } from '../../DTOs/PurchaseProps';
import { usePurchaseMaterialInputValidate } from '../../components/InputValidate/PurchaseMaterialInputValidate';
import { useMaterialService } from '../../service/MaterialService';
import { useMaterialPurchaseService } from '../../service/PurchaseService';
import type {
  PurchaseMaterialCreationListProps,
  PurchaseMaterialUpdationListProps,
} from '../../DTOs/PurchaseMaterialProps';

export type UploadedImage = {
  id?: number;
  uri: string;
  name?: string;
  type?: string;
  file?: File;
};

type ShowImage = {
  id: number;
  imagePath: string;
  staticBaseUrl: string;
};

type RemovedImages = {
  id: number;
  imagePath: string;
};

interface PurchaseMaterialsEditFormProps {
  newPurchaseMaterials: PurchaseMaterialCreationListProps[];
  setNewPurchaseMaterials: React.Dispatch <
    React.SetStateAction<PurchaseMaterialCreationListProps[]>
  >;
  updatedPurchaseMaterials?: PurchaseMaterialUpdationListProps[];
  setUpdatedPurchaseMaterials?: React.Dispatch <
    React.SetStateAction<PurchaseMaterialUpdationListProps[]>
  >;
  selectedItem: {
    index: number;
    value:
      | PurchaseMaterialCreationListProps
      | PurchaseMaterialUpdationListProps;
  };
  removedPurchaseMaterialIds?: number[];
  setRemovedPurchaseMaterialIds?: React.Dispatch <
    React.SetStateAction<number[]>
  >;
  closeModal: () => void;
}

const compressImageToWebP = (file: File): Promise<{ uri: string; name: string; type: string; file: File }> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      const MAX_WIDTH = 1080;
      const MAX_HEIGHT = 1920;

      let { width, height } = img;
      if (width > MAX_WIDTH || height > MAX_HEIGHT) {
        const ratio = Math.min(MAX_WIDTH / width, MAX_HEIGHT / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas context unavailable'));
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        blob => {
          if (!blob) return reject(new Error('Compression failed'));
          const compressedFile = new File(
            [blob],
            file.name.replace(/\.[^/.]+$/, '.webp'),
            { type: 'image/webp' },
          );
          resolve({
            uri: URL.createObjectURL(compressedFile),
            name: compressedFile.name,
            type: 'image/webp',
            file: compressedFile,
          });
          URL.revokeObjectURL(objectUrl);
        },
        'image/webp',
        1.0,
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Image load error'));
    };

    img.src = objectUrl;
  });
};

export const usePurchaseMaterialsEdit = ({
  newPurchaseMaterials,
  setNewPurchaseMaterials,
  updatedPurchaseMaterials = [],
  setUpdatedPurchaseMaterials = () => {},
  selectedItem,
  closeModal,
}: PurchaseMaterialsEditFormProps) => {
  const v = selectedItem.value;

  const [materialId, setMaterialId] = useState(v.material?.id.toString());
  const [minQuantity, setMinQuantity] = useState<number>(0);
  const [rate, setRate] = useState(v.rate);
  const [additionalCharges, setAdditionalCharges] = useState(v.additionalCharges);
  const [discount, setDiscount] = useState(v.discount);
  const [receivedDate, setReceivedDate] = useState(v.receivedDate);
  const [receivedQuantity, setReceivedQuantity] = useState(v.receivedQuantity);
  const [receivedQuality, setReceivedQuality] = useState<ReceivedQualityTypes>(
    (v.receivedQuality as ReceivedQualityTypes) ?? ReceivedQualityTypes.GOOD
  );
  const [notes, setNotes] = useState(v.note);
  const [materialList, setMaterialList] = useState<Material[]>(
    v.material ? [v.material] : []
  );
  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>(() => {
    const backendImages: UploadedImage[] =
      'purchaseMaterialId' in v && Array.isArray(v.images)
        ? v.images.map(img => ({
            id: img.id,
            uri: img.uri || '',
            name: img.name || 'image.webp',
            type: img.type || 'image/webp',
          }))
        : [];
    const newImgs: UploadedImage[] =
      'newImages' in v && Array.isArray(v.newImages)
        ? v.newImages.map(img => ({ uri: img.uri, name: img.name, type: img.type }))
        : [];
    return [...backendImages, ...newImgs];
  });
  const [showImage, setShowImage] = useState<ShowImage[]>(() =>
    'purchaseMaterialId' in v && Array.isArray(v.images)
      ? v.images.map(img => ({
          id: img.id,
          imagePath: img.imagePath,
          staticBaseUrl: img.staticBaseUrl,
        }))
      : []
  );
  const [removedImages, setRemovedImages] = useState<RemovedImages[]>([]);
  const [isImageSheetOpen, setIsImageSheetOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const materialService = useMaterialService();
  const purchaseService = useMaterialPurchaseService();

  const { error, validate, setError, initialError } =
    usePurchaseMaterialInputValidate({
      materialId,
      rate,
      receivedDate,
      receivedQuantity,
      receivedQuality,
      minQuantity,
    });

  const validateQuantity = (value: string, currentMin: number) => {
    const parsed = parseFloat(value);
    if (!value.trim() || isNaN(parsed) || parsed <= 0) {
      setError(prev => ({ ...prev, receivedQuantity: 'Received quantity is required' }));
    } else if (currentMin > 0 && parsed < currentMin) {
      setError(prev => ({ ...prev, receivedQuantity: `Value must be ${currentMin} or greater` }));
    } else {
      setError(prev => ({ ...prev, receivedQuantity: '' }));
    }
  };

  const handleReceivedQuantityChange = (value: string) => {
    setReceivedQuantity(value);
    validateQuantity(value, minQuantity);
  };

  useEffect(() => {
    if (minQuantity > 0 && receivedQuantity) {
      validateQuantity(receivedQuantity, minQuantity);
    }
  }, [minQuantity]);

  const fetchMaterials = async (searchString: string = '') => {
    const materials = await materialService.getMaterials(searchString);
    if (!materials) return;
    setMaterialList(searchString ? materials.slice(0, 3) : materials);
  };

  const materialDetails = materialList.map(item => ({
    label: `${item.name} [${item.unit.name}]`,
    value: item.id.toString(),
  }));

  const ReceivedQualityItems = [
    { label: 'Good', value: ReceivedQualityTypes.GOOD },
    { label: 'Damaged', value: ReceivedQualityTypes.DAMAGED },
  ];

  const [prevSelectedItem, setPrevSelectedItem] = useState(selectedItem);

  if (prevSelectedItem !== selectedItem) {
    setPrevSelectedItem(selectedItem);

    setMaterialId(v.material?.id.toString());
    setRate(v.rate);
    setAdditionalCharges(v.additionalCharges);
    setDiscount(v.discount);
    setReceivedQuality((v.receivedQuality as ReceivedQualityTypes) ?? ReceivedQualityTypes.GOOD);
    setReceivedDate(v.receivedDate);
    setReceivedQuantity(v.receivedQuantity);
    setNotes(v.note !== null && v.note !== undefined ? v.note : '');

    const backendImages: ShowImage[] =
      'images' in v && Array.isArray(v.images)
        ? (v.images as PurchaseViewImage[]).map(img => ({
            id: img.id,
            imagePath: img.imagePath,
            staticBaseUrl: img.staticBaseUrl,
          }))
        : [];

    const backendUploadedImages: UploadedImage[] =
      'images' in v && Array.isArray(v.images)
        ? (v.images as PurchaseViewImage[]).map(img => ({
            uri: img.uri || '',
            name: img.name || 'image.webp',
            type: img.type || 'image/webp',
            id: img.id,
          }))
        : [];

    const newImgs: UploadedImage[] =
      'newImages' in v && Array.isArray(v.newImages)
        ? v.newImages.map(img => ({
            uri: img.uri,
            name: img.name,
            type: img.type,
          }))
        : [];

    setShowImage(backendImages);
    setUploadedImages([...backendUploadedImages, ...newImgs]);

    if (v.material && !materialList.some(m => m.id === v.material.id)) {
      setMaterialList(prev => [v.material, ...prev]);
    }

    if (!('purchaseMaterialId' in v) || !v.purchaseMaterialId) {
      setMinQuantity(0);
    }
  }

  useEffect(() => {
    if (!('purchaseMaterialId' in v) || !v.purchaseMaterialId) return;
    const id = v.purchaseMaterialId;
    purchaseService.getMinimumQuantity(id).then(result => {
      if (!result) return;
      setMinQuantity(parseFloat(result.minimumAllowedQuantity));
    });
  }, [selectedItem]);

  const handleImageSheetOpen = () => setIsImageSheetOpen(true);
  const handleImageSheetClose = () => setIsImageSheetOpen(false);

  const handleImageUpload = () => {
    handleImageSheetClose();
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) {
      toast.info('No image selected.');
      return;
    }
    try {
      const compressed = await Promise.all(
        files.map(file => compressImageToWebP(file)),
      );
      setUploadedImages(prev => [...prev, ...compressed]);
    } catch {
      toast.error('An error occurred while processing images.');
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const prepareImagesForPayload = (images: UploadedImage[]) => {
    return images.map(image => ({
      name: image.name || 'image.webp',
      type: image.type || 'image/webp',
      uri: image.uri,
      file: image.file,
    }));
  };

  const [showDuplicateDialog, setShowDuplicateDialog] = useState(false);

  const doSubmit = () => {
    const commonData = {
      rate: rate.trim(),
      additionalCharges: additionalCharges.trim(),
      discount: discount.trim(),
      receivedQuality,
      receivedDate: receivedDate.trim(),
      receivedQuantity: receivedQuantity.trim(),
      note: notes?.trim(),
    };

    const existingItem = selectedItem.value;
    const isExisting =
      'purchaseMaterialId' in existingItem && existingItem.purchaseMaterialId;
    const selectedMaterial = materialList.find(
      m => m.id === parseInt(materialId),
    );

    if (isExisting) {
      const newImages = uploadedImages
        .filter(img => !img.id)
        .map(img => ({
          uri: img.uri,
          name: img.name || 'image.webp',
          type: img.type || 'image/webp',
          file: img.file,
        }));

      const updatedItem: PurchaseMaterialUpdationListProps = {
        ...existingItem,
        purchaseMaterialId: existingItem.purchaseMaterialId!,
        material: selectedMaterial!,
        ...commonData,
        newImages,
        removedImages,
      };

      const updatedList = [...updatedPurchaseMaterials];
      updatedList[selectedItem.index] = updatedItem;
      setUpdatedPurchaseMaterials?.(updatedList);
    } else {
      const images = prepareImagesForPayload(uploadedImages);
      const newItem: PurchaseMaterialCreationListProps = {
        material: selectedMaterial!,
        ...commonData,
        images,
      };

      const newList = [...newPurchaseMaterials];
      newList[selectedItem.index] = newItem;
      setNewPurchaseMaterials(newList);
    }

    setError(initialError);
    closeModal();
  };

  const handleSubmit = () => {
    if (!validate()) return;

    const combinedList = [
      ...newPurchaseMaterials.map((x, i) => ({
        id: `new-${i}`,
        materialId: x.material.id,
      })),
      ...updatedPurchaseMaterials.map(x => ({
        id: `upd-${x.purchaseMaterialId}`,
        materialId: x.material.id,
      })),
    ];

    const currentId =
      'purchaseMaterialId' in selectedItem.value &&
      selectedItem.value.purchaseMaterialId
        ? `upd-${selectedItem.value.purchaseMaterialId}`
        : `new-${selectedItem.index}`;

    const isDuplicate = combinedList.some(
      item => item.materialId === Number(materialId) && item.id !== currentId,
    );

    if (isDuplicate) {
      setShowDuplicateDialog(true);
      return;
    }

    doSubmit();
  };

  const confirmDuplicateSubmit = () => {
    setShowDuplicateDialog(false);
    doSubmit();
  };

  const cancelDuplicateSubmit = () => {
    setShowDuplicateDialog(false);
  };

  return {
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
    materialList,
    materialDetails,
    fetchMaterials,
    ReceivedQualityItems,
    uploadedImages,
    setUploadedImages,
    handleImageUpload,
    handleFileChange,
    fileInputRef,
    isImageSheetOpen,
    handleImageSheetOpen,
    handleImageSheetClose,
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
  };
};