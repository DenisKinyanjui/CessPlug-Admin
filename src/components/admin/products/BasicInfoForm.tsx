import React from 'react';
import { Plus, X } from 'lucide-react';
interface Category {
  id: string;
  name: string;
  slug: string;
  customFields?: CustomField[];
}

interface Brand {
  _id: string;
  name: string;
  slug: string;
}

interface CustomField {
  key: string;
  label: string;
  inputType: 'text' | 'number' | 'select' | 'multi-select' | 'boolean' | 'date';
  required?: boolean;
  options?: string[];
  order?: number;
  placeholder?: string;
  description?: string;
}

interface ProductFormData {
  name: string;
  slug: string;
  description: string;
  price: number;
  originalPrice: number;
  category: string;
  brand: string;
  tags: string[];
  images: string[];
  specifications: { [key: string]: any };
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  status: 'active' | 'inactive';
}

interface BasicInfoFormProps {
  formData: ProductFormData;
  categories: Category[];
  brands: Brand[];
  errors: { [key: string]: string };
  loading: boolean;
  onFieldChange: (field: keyof ProductFormData, value: any) => void;
  onCategoryChange: (categoryId: string) => void;
  onCreateCategory: (name: string) => Promise<void>;
  onCreateBrand: (name: string) => Promise<void>;
}

const BasicInfoForm: React.FC<BasicInfoFormProps> = ({
  formData,
  categories,
  brands,
  errors,
  loading,
  onFieldChange,
  onCategoryChange,
  onCreateCategory,
  onCreateBrand
}) => {
  const [catalogModal, setCatalogModal] = React.useState<'category' | 'brand' | null>(null);
  const [catalogName, setCatalogName] = React.useState('');
  const [catalogCreating, setCatalogCreating] = React.useState(false);
  const [catalogError, setCatalogError] = React.useState('');

  const openCatalogModal = (type: 'category' | 'brand') => {
    setCatalogModal(type);
    setCatalogName('');
    setCatalogError('');
  };

  const handleCatalogSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = catalogName.trim();
    if (!name || !catalogModal) return;

    setCatalogCreating(true);
    setCatalogError('');
    try {
      if (catalogModal === 'category') {
        await onCreateCategory(name);
      } else {
        await onCreateBrand(name);
      }
      setCatalogModal(null);
      setCatalogName('');
    } catch (error: any) {
      setCatalogError(
        error.response?.data?.message || error.message || `Failed to create ${catalogModal}`
      );
    } finally {
      setCatalogCreating(false);
    }
  };

  console.log("Categories data:", categories);
  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Basic Information</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Product Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Product Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => onFieldChange('name', e.target.value)}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              errors.name ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Enter product name"
            disabled={loading}
          />
          {errors.name && <p className="text-sm text-red-500 mt-1">{errors.name}</p>}
        </div>

        {/* Slug */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Slug <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={formData.slug}
            onChange={(e) => onFieldChange('slug', e.target.value)}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              errors.slug ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="product-slug"
            disabled={loading}
          />
          {errors.slug && <p className="text-sm text-red-500 mt-1">{errors.slug}</p>}
        </div>

        {/* Price */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Price <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={formData.price}
            onChange={(e) => onFieldChange('price', parseFloat(e.target.value) || 0)}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              errors.price ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="0.00"
            disabled={loading}
          />
          {errors.price && <p className="text-sm text-red-500 mt-1">{errors.price}</p>}
        </div>

        {/* Original Price */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Original Price
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={formData.originalPrice}
            onChange={(e) => onFieldChange('originalPrice', parseFloat(e.target.value) || 0)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="0.00"
            disabled={loading}
          />
        </div>

        {/* Category */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <label className="block text-sm font-medium text-gray-700">
              Category <span className="text-red-500">*</span>
            </label>
            <button
              type="button"
              onClick={() => openCatalogModal('category')}
              disabled={loading || catalogCreating}
              className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-900 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>
          <select
            value={formData.category}
            onChange={(e) => onCategoryChange(e.target.value)}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              errors.category ? 'border-red-500' : 'border-gray-300'
            }`}
            disabled={loading}
          >
            <option value="">Select category</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
          {errors.category && <p className="text-sm text-red-500 mt-1">{errors.category}</p>}
        </div>

        {/* Brand */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <label className="block text-sm font-medium text-gray-700">
              Brand <span className="text-red-500">*</span>
            </label>
            <button
              type="button"
              onClick={() => openCatalogModal('brand')}
              disabled={loading || catalogCreating}
              className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-900 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>
          <select
            value={formData.brand}
            onChange={(e) => onFieldChange('brand', e.target.value)}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              errors.brand ? 'border-red-500' : 'border-gray-300'
            }`}
            disabled={loading}
          >
            <option value="">Select brand</option>
            {brands.map(brand => (
              <option key={brand._id} value={brand._id}>{brand.name}</option>
            ))}
          </select>
          {errors.brand && <p className="text-sm text-red-500 mt-1">{errors.brand}</p>}
        </div>

      </div>

      {/* Description */}
      <div className="mt-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Description
        </label>
        <textarea
          value={formData.description}
          onChange={(e) => onFieldChange('description', e.target.value)}
          rows={4}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="Enter product description"
          disabled={loading}
        />
      </div>

      {catalogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleCatalogSubmit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="catalog-dialog-title"
            className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl"
          >
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 id="catalog-dialog-title" className="text-lg font-semibold text-gray-900">
                Add {catalogModal === 'category' ? 'Category' : 'Brand'}
              </h2>
              <button
                type="button"
                onClick={() => setCatalogModal(null)}
                disabled={catalogCreating}
                className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50"
                aria-label="Close dialog"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <label htmlFor="catalog-name" className="mb-2 block text-sm font-medium text-gray-700">
              Name
            </label>
            <input
              id="catalog-name"
              autoFocus
              type="text"
              value={catalogName}
              onChange={(event) => setCatalogName(event.target.value)}
              maxLength={50}
              required
              disabled={catalogCreating}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            {catalogError && (
              <p role="alert" className="mt-3 text-sm text-red-600">{catalogError}</p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setCatalogModal(null)}
                disabled={catalogCreating}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={catalogCreating || !catalogName.trim()}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {catalogCreating ? 'Adding...' : 'Add'}
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};

export default BasicInfoForm;