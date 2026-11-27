import React from 'react';
import { X } from 'lucide-react';

interface ProductOptionalDetailsFormProps {
  tags: string[];
  tagInput: string;
  status: 'active' | 'inactive';
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  loading: boolean;
  onFieldChange: (field: 'status' | 'isFeatured' | 'isNewArrival' | 'isBestSeller', value: string | boolean) => void;
  onTagInputChange: (value: string) => void;
  onTagInput: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onRemoveTag: (tagToRemove: string) => void;
}

const ProductOptionalDetailsForm: React.FC<ProductOptionalDetailsFormProps> = ({
  tags,
  tagInput,
  status,
  isFeatured,
  isNewArrival,
  isBestSeller,
  loading,
  onFieldChange,
  onTagInputChange,
  onTagInput,
  onRemoveTag,
}) => (
  <div className="bg-white rounded-lg shadow-sm p-6">
    <h2 className="text-lg font-semibold text-gray-900 mb-4">Optional Details</h2>

    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
      <select
        value={status}
        onChange={(e) => onFieldChange('status', e.target.value as 'active' | 'inactive')}
        className="w-full md:w-1/2 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        disabled={loading}
      >
        <option value="active">Active</option>
        <option value="inactive">Inactive</option>
      </select>
    </div>

    <div className="mt-6">
      <label className="block text-sm font-medium text-gray-700 mb-2">Tags</label>
      <div className="flex flex-wrap gap-2 mb-2">
        {tags.map((tag, index) => (
          <span
            key={`${tag}-${index}`}
            className="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
          >
            {tag}
            <button
              type="button"
              onClick={() => onRemoveTag(tag)}
              className="ml-1 text-blue-600 hover:text-blue-800"
              disabled={loading}
              aria-label={`Remove ${tag} tag`}
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>
      <input
        type="text"
        value={tagInput}
        onChange={(e) => onTagInputChange(e.target.value)}
        onKeyDown={onTagInput}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        placeholder="Type a tag and press Enter"
        disabled={loading}
      />
    </div>

    <div className="mt-6">
      <h3 className="text-md font-medium text-gray-900 mb-4">Product Features</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <label className="flex items-center">
          <input
            type="checkbox"
            checked={isFeatured}
            onChange={(e) => onFieldChange('isFeatured', e.target.checked)}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            disabled={loading}
          />
          <span className="ml-2 text-sm text-gray-900">Featured Product</span>
        </label>
        <label className="flex items-center">
          <input
            type="checkbox"
            checked={isNewArrival}
            onChange={(e) => onFieldChange('isNewArrival', e.target.checked)}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            disabled={loading}
          />
          <span className="ml-2 text-sm text-gray-900">New Arrival</span>
        </label>
        <label className="flex items-center">
          <input
            type="checkbox"
            checked={isBestSeller}
            onChange={(e) => onFieldChange('isBestSeller', e.target.checked)}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            disabled={loading}
          />
          <span className="ml-2 text-sm text-gray-900">Best Seller</span>
        </label>
      </div>
    </div>
  </div>
);

export default ProductOptionalDetailsForm;