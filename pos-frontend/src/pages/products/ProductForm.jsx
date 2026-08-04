import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import { ArrowLeft, Save, Upload, Image as ImageIcon, Package, Plus, Trash2, Calculator } from 'lucide-react';
import { useProduct, useProductRecipe, useCreateProduct, useUpdateProduct } from '../../hooks/useProducts.js';
import { useCategories } from '../../hooks/useCategories.js';
import { useIngredients } from '../../hooks/useIngredients.js';
import { Button } from '../../components/ui/button.jsx';
import { Input } from '../../components/ui/input.jsx';
import { Label } from '../../components/ui/label.jsx';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const productFormSchema = z.object({
  name: z.string().trim().min(1, 'Tên sản phẩm không được để trống').max(150, 'Tên sản phẩm không vượt quá 150 ký tự'),
  categoryId: z.coerce.number({ invalid_type_error: 'Vui lòng chọn danh mục hợp lệ' }).positive('Vui lòng chọn danh mục'),
  price: z.coerce.number({ invalid_type_error: 'Giá sản phẩm phải là số' }).positive('Giá sản phẩm phải lớn hơn 0'),
  description: z.string().trim().optional(),
  status: z.enum(['ACTIVE', 'OUT_OF_STOCK', 'DISCONTINUED'], {
    required_error: 'Vui lòng chọn trạng thái',
  }),
});

export default function ProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = !!id;

  const { data: existingProduct, isLoading: isLoadingProduct } = useProduct(id);
  const {
    data: existingRecipe,
    isLoading: isLoadingRecipe,
    isError: isRecipeError,
    refetch: refetchRecipe,
  } = useProductRecipe(id, isEditing);
  const { data: categoriesData = [] } = useCategories();
  const categories = Array.isArray(categoriesData) ? categoriesData : (categoriesData.data || []);
  const { data: masterIngredients = [] } = useIngredients();

  const createProductMutation = useCreateProduct();
  const updateProductMutation = useUpdateProduct();

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [fileError, setFileError] = useState('');

  // Recipe items state: [{ ingredientId, quantityUsed }]
  const [recipeItems, setRecipeItems] = useState([]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: '',
      categoryId: '',
      price: '',
      description: '',
      status: 'ACTIVE',
    },
  });

  // Populate data when editing
  useEffect(() => {
    if (isEditing && existingProduct) {
      const product = existingProduct.data || existingProduct;
      reset({
        name: product.name || '',
        categoryId: product.categoryId || '',
        price: product.price || '',
        description: product.description || '',
        status: product.status || 'ACTIVE',
      });
      if (product.imageUrl) {
        setPreviewUrl(product.imageUrl);
      }
    }
  }, [isEditing, existingProduct, reset]);

  useEffect(() => {
    if (isEditing && Array.isArray(existingRecipe)) {
      setRecipeItems(
        existingRecipe.map((item) => ({
          ingredientId: String(item.ingredientId),
          quantityUsed: String(item.quantityUsed),
        })),
      );
    }
  }, [isEditing, existingRecipe]);

  const handleAddRecipeRow = () => {
    setRecipeItems((prev) => [...prev, { ingredientId: '', quantityUsed: '' }]);
  };

  const handleRemoveRecipeRow = (index) => {
    setRecipeItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRecipeChange = (index, field, value) => {
    setRecipeItems((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  // Compute total estimated COGS
  const estimatedCOGS = recipeItems.reduce((sum, item) => {
    if (!item.ingredientId || !item.quantityUsed) return sum;
    const ing = masterIngredients.find((m) => String(m.id) === String(item.ingredientId));
    if (!ing) return sum;
    return sum + Number(item.quantityUsed) * Number(ing.costPerUnit || 0);
  }, 0);

  const formatCurrency = (val) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setFileError('');

    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setFileError('Định dạng tệp không hợp lệ. Chỉ chấp nhận .jpg, .jpeg, .png, .webp, .gif');
      setSelectedFile(null);
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setFileError('Dung lượng tệp quá lớn. Kích thước tối đa là 5MB');
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const onSubmit = async (data) => {
    if (fileError) return;

    // Validation rule for recipe
    if ((data.status === 'ACTIVE' || data.status === 'OUT_OF_STOCK') && recipeItems.length === 0) {
      toast.error('Sản phẩm ở trạng thái Hoạt động / Tạm hết hàng bắt buộc phải chọn ít nhất 1 dòng nguyên liệu trừ kho.');
      return;
    }

    // Validate recipe items completeness
    const validIngredients = [];
    for (let i = 0; i < recipeItems.length; i++) {
      const item = recipeItems[i];
      if (!item.ingredientId) {
        toast.error(`Vui lòng chọn nguyên liệu ở dòng ${i + 1}.`);
        return;
      }
      if (!item.quantityUsed || Number(item.quantityUsed) <= 0) {
        toast.error(`Định lượng ở dòng ${i + 1} phải lớn hơn 0.`);
        return;
      }
      validIngredients.push({
        ingredientId: Number(item.ingredientId),
        quantityUsed: Number(item.quantityUsed)
      });
    }

    try {
      const formData = new FormData();
      formData.append('name', data.name);
      formData.append('categoryId', data.categoryId);
      formData.append('price', data.price);
      if (data.description) {
        formData.append('description', data.description);
      }
      formData.append('status', data.status);
      formData.append('ingredients', JSON.stringify(validIngredients));

      if (selectedFile) {
        formData.append('image', selectedFile);
      }

      if (isEditing) {
        await updateProductMutation.mutateAsync({ id, formData });
        toast.success('Cập nhật sản phẩm thành công.');
      } else {
        await createProductMutation.mutateAsync(formData);
        toast.success('Tạo sản phẩm mới thành công.');
      }

      navigate('/products');
    } catch (error) {
      const errMsg = formatApiError(error, 'Có lỗi xảy ra khi lưu sản phẩm.');
      toast.error(errMsg);
    }
  };

  if (isEditing && (isLoadingProduct || isLoadingRecipe)) {
    return (
      <div className="p-8 text-center text-coffee-light font-sans">
        Đang tải thông tin sản phẩm...
      </div>
    );
  }

  if (isEditing && isRecipeError) {
    return (
      <div className="p-8 text-center font-sans space-y-4">
        <p className="text-rust">Không thể tải công thức nguyên liệu của sản phẩm.</p>
        <Button type="button" onClick={() => refetchRecipe()}>
          Thử lại
        </Button>
      </div>
    );
  }

  return (
    <div className="p-6 font-sans max-w-4xl mx-auto space-y-6 bg-cream min-h-screen">
      {/* Header */}
      <div className="flex items-center gap-4 bg-cream-card p-5 rounded-xl border border-cream-border shadow-sm">
        <Button
          variant="outline"
          size="icon"
          onClick={() => navigate('/products')}
          className="border-cream-border text-coffee hover:bg-cream"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-coffee/10 rounded-lg text-coffee">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-coffee">
              {isEditing ? 'Sửa thông tin sản phẩm' : 'Thêm sản phẩm mới'}
            </h1>
            <p className="text-sm text-coffee-light">Khai báo thông tin món ăn, hình ảnh và công thức trừ kho tự động</p>
          </div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Left Column - Product info (2 cols) */}
          <div className="md:col-span-2 bg-cream-card p-6 rounded-xl border border-cream-border shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-coffee border-b border-cream-border pb-2">Thông tin cơ bản</h2>

            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-coffee font-medium">Tên sản phẩm <span className="text-rust">*</span></Label>
              <Input
                id="name"
                placeholder="VD: Cà phê phin truyền thống"
                {...register('name')}
                className="bg-cream border-cream-border focus-visible:ring-coffee"
              />
              {errors.name && <p className="text-xs text-rust font-medium">{errors.name.message}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="categoryId" className="text-coffee font-medium">Danh mục <span className="text-rust">*</span></Label>
                <select
                  id="categoryId"
                  {...register('categoryId')}
                  className="w-full bg-cream border border-cream-border text-coffee text-sm rounded-md p-2.5 focus:outline-none focus:ring-1 focus:ring-coffee"
                >
                  <option value="">-- Chọn danh mục --</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {errors.categoryId && <p className="text-xs text-rust font-medium">{errors.categoryId.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="price" className="text-coffee font-medium">Giá bán (VNĐ) <span className="text-rust">*</span></Label>
                <Input
                  id="price"
                  type="number"
                  placeholder="VD: 35000"
                  {...register('price')}
                  className="bg-cream border-cream-border focus-visible:ring-coffee"
                />
                {errors.price && <p className="text-xs text-rust font-medium">{errors.price.message}</p>}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="status" className="text-coffee font-medium">Trạng thái kinh doanh <span className="text-rust">*</span></Label>
              <select
                id="status"
                {...register('status')}
                className="w-full bg-cream border border-cream-border text-coffee text-sm rounded-md p-2.5 focus:outline-none focus:ring-1 focus:ring-coffee"
              >
                <option value="ACTIVE">Hoạt động (ACTIVE) - Bắt buộc có công thức</option>
                <option value="OUT_OF_STOCK">Tạm hết hàng (OUT_OF_STOCK)</option>
                <option value="DISCONTINUED">Ngừng kinh doanh (DISCONTINUED)</option>
              </select>
              {errors.status && <p className="text-xs text-rust font-medium">{errors.status.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-coffee font-medium">Mô tả sản phẩm</Label>
              <textarea
                id="description"
                rows={3}
                placeholder="Mô tả hương vị, nguyên liệu chính hoặc lưu ý đặc biệt..."
                {...register('description')}
                className="w-full bg-cream border border-cream-border text-coffee text-sm rounded-md p-2.5 focus:outline-none focus:ring-1 focus:ring-coffee"
              />
              {errors.description && <p className="text-xs text-rust font-medium">{errors.description.message}</p>}
            </div>
          </div>

          {/* Right Column - Image Upload (1 col) */}
          <div className="bg-cream-card p-6 rounded-xl border border-cream-border shadow-sm space-y-4 flex flex-col">
            <h2 className="text-lg font-bold text-coffee border-b border-cream-border pb-2">Hình ảnh sản phẩm</h2>

            <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-cream-border rounded-xl p-4 bg-cream/30 text-center">
              {previewUrl ? (
                <div className="space-y-3 w-full flex flex-col items-center">
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="w-40 h-40 object-cover rounded-lg border border-cream-border shadow-sm"
                  />
                  <p className="text-xs text-coffee-light">Ảnh đại diện hiện tại</p>
                </div>
              ) : (
                <div className="space-y-2 flex flex-col items-center py-6 text-coffee-light">
                  <ImageIcon className="w-12 h-12 text-coffee-light/50" />
                  <p className="text-xs">Chưa chọn hình ảnh</p>
                </div>
              )}

              <div className="mt-4 w-full">
                <Label htmlFor="image-input" className="cursor-pointer inline-flex items-center justify-center w-full px-4 py-2 bg-coffee/10 hover:bg-coffee/20 text-coffee font-medium text-xs rounded-lg transition-colors gap-2">
                  <Upload className="w-4 h-4" />
                  {previewUrl ? 'Thay đổi ảnh' : 'Tải ảnh lên'}
                </Label>
                <input
                  id="image-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              <p className="text-[11px] text-coffee-light mt-2">
                Định dạng: JPG, PNG, WEBP, GIF (Tối đa 5MB)
              </p>
              {fileError && <p className="text-xs text-rust font-medium mt-1">{fileError}</p>}
            </div>
          </div>
        </div>

        {/* Recipe Management Section */}
        <div className="bg-cream-card p-6 rounded-xl border border-cream-border shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-cream-border pb-3">
            <div>
              <h2 className="text-lg font-bold text-coffee flex items-center gap-2">
                <Calculator className="w-5 h-5 text-amber" />
                Nguyên liệu / Hàng hóa trừ kho cho 1 đơn vị bán
              </h2>
              <p className="text-xs text-coffee-light mt-0.5">
                Khai báo định lượng nguyên liệu tiêu hao khi bán 1 đơn vị món (Vd: 1 ly cà phê = 25g cà phê + 40ml sữa).
              </p>
            </div>
            <Button
              type="button"
              onClick={handleAddRecipeRow}
              className="bg-amber hover:bg-amber-dark text-coffee font-bold text-xs gap-1.5"
            >
              <Plus className="w-4 h-4" /> Thêm nguyên liệu
            </Button>
          </div>

          {recipeItems.length === 0 ? (
            <div className="p-6 text-center border border-dashed border-cream-border rounded-lg bg-cream/20 text-coffee-light text-sm">
              Chưa chọn nguyên liệu trừ kho nào. Bấm &quot;Thêm nguyên liệu&quot; để thiết lập công thức.
            </div>
          ) : (
            <div className="space-y-3">
              {recipeItems.map((item, index) => {
                const selectedIng = masterIngredients.find((m) => String(m.id) === String(item.ingredientId));
                return (
                  <div key={index} className="flex items-center gap-3 bg-cream p-3 rounded-lg border border-cream-border">
                    <div className="flex-1">
                      <select
                        value={item.ingredientId}
                        onChange={(e) => handleRecipeChange(index, 'ingredientId', e.target.value)}
                        className="w-full bg-cream-card border border-cream-border text-coffee text-sm rounded-md p-2 focus:ring-1 focus:ring-coffee"
                      >
                        <option value="">-- Chọn nguyên liệu master --</option>
                        {masterIngredients.map((ing) => (
                          <option key={ing.id} value={ing.id}>
                            {ing.name} ({ing.unit}) - Giá vốn: {ing.costPerUnit}đ/{ing.unit}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="w-36 flex items-center gap-1.5">
                      <Input
                        type="number"
                        step="any"
                        placeholder="Định lượng"
                        value={item.quantityUsed}
                        onChange={(e) => handleRecipeChange(index, 'quantityUsed', e.target.value)}
                        className="bg-cream-card border-cream-border text-sm"
                      />
                      <span className="text-xs font-bold text-coffee min-w-[30px]">
                        {selectedIng ? selectedIng.unit : ''}
                      </span>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveRecipeRow(index)}
                      className="text-rust hover:bg-rust/10 p-2"
                      title="Xóa dòng"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Live COGS Summary */}
          <div className="flex justify-between items-center bg-amber/10 p-3.5 rounded-lg border border-amber/30 text-sm">
            <span className="font-medium text-coffee">Giá vốn ước tính (COGS / đơn vị bán):</span>
            <span className="font-bold text-terracotta text-base">{formatCurrency(estimatedCOGS)}</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/products')}
            className="border-cream-border text-coffee"
          >
            Hủy bỏ
          </Button>
          <Button
            type="submit"
            disabled={createProductMutation.isPending || updateProductMutation.isPending}
            className="bg-coffee hover:bg-coffee/90 text-cream gap-2"
          >
            <Save className="w-4 h-4" />
            {isEditing ? 'Cập nhật sản phẩm' : 'Lưu sản phẩm'}
          </Button>
        </div>
      </form>
    </div>
  );
}
