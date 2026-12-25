import { useEffect, useRef, useState } from 'react';
import { X, Upload, Loader2 } from 'lucide-react';
import { resolveImageUrl } from '../../lib/format';

const DEFAULT_CATEGORIES = [
  'Traditional Snacks',
  'Mixtures & Nuts',
  'Homemade Sweets',
  'Orchard Classics',
  'Tropical Favorites',
  'Citrus Fresh',
  'Berries & Vines',
  'Melons & Hydration',
  'Everyday Staples',
];

export default function ProductFormModal({ open, product, onClose, onSave }) {
  const [form, setForm] = useState({
    name: '',
    description: '',
    category: DEFAULT_CATEGORIES[0],
    pricePerKg: '',
    stockKg: '',
    unitLabel: 'kg',
    origin: '',
    imageUrl: '',
    isAvailable: true,
    isFeatured: false,
  });
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    if (product) {
      setForm({
        name: product.name || '',
        description: product.description || '',
        category: product.category || DEFAULT_CATEGORIES[0],
        pricePerKg: String(product.pricePerKg ?? ''),
        stockKg: String(product.stockKg ?? ''),
        unitLabel: product.unitLabel || 'kg',
        origin: product.origin || '',
        imageUrl: product.imageUrl || '',
        isAvailable: product.isAvailable !== false,
        isFeatured: Boolean(product.isFeatured),
      });
      setPreview(resolveImageUrl(product.imageUrl));
    } else {
      setForm({
        name: '',
        description: '',
        category: DEFAULT_CATEGORIES[0],
        pricePerKg: '',
        stockKg: '',
        unitLabel: 'kg',
        origin: '',
        imageUrl: '',
        isAvailable: true,
        isFeatured: false,
      });
      setPreview('');
    }
    setImageFile(null);
    setError('');
  }, [open, product]);

  if (!open) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be 5 MB or smaller.');
      return;
    }
    setImageFile(file);
    setPreview(URL.createObjectURL(file));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('name', form.name);
      fd.append('description', form.description);
      fd.append('category', form.category);
      fd.append('pricePerKg', form.pricePerKg);
      fd.append('stockKg', form.stockKg);
      fd.append('unitLabel', form.unitLabel);
      fd.append('origin', form.origin);
      fd.append('isAvailable', String(form.isAvailable));
      fd.append('isFeatured', String(form.isFeatured));
      if (imageFile) {
        fd.append('image', imageFile);
      } else if (form.imageUrl) {
        fd.append('imageUrl', form.imageUrl);
      }
      await onSave(fd, product?.id);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[105] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="animate-fade-up flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-extrabold text-slate-900">
            {product ? `Edit ${product.name}` : 'Add New Product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          {/* Image Upload */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Product Image (Cloudinary / Upload)
            </label>
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                {preview ? (
                  <img src={preview} alt="Preview" className="h-full w-full object-cover" />
                ) : (
                  <Upload className="h-6 w-6 text-slate-400" />
                )}
              </div>
              <div className="flex-1 space-y-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Upload className="h-3.5 w-3.5" /> Upload Image File
                </button>
                <input
                  type="text"
                  value={form.imageUrl}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, imageUrl: e.target.value }));
                    if (!imageFile) setPreview(e.target.value);
                  }}
                  placeholder="...or paste an image URL"
                  className="admin-input py-1.5 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Product Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Round Sesame Chips"
                className="admin-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Unit Type *</label>
              <select
                value={form.unitLabel}
                onChange={(e) => setForm((p) => ({ ...p, unitLabel: e.target.value }))}
                className="admin-input"
              >
                <option value="kg">Per kg (Fruits)</option>
                <option value="pack">Per pack (Snacks)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Category *</label>
              <input
                list="fb-categories"
                required
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="admin-input"
              />
              <datalist id="fb-categories">
                {DEFAULT_CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Price per {form.unitLabel === 'pack' ? 'pack' : 'kg'} (₹) *
              </label>
              <input
                type="number"
                step="0.5"
                min="1"
                required
                value={form.pricePerKg}
                onChange={(e) => setForm((p) => ({ ...p, pricePerKg: e.target.value }))}
                placeholder={form.unitLabel === 'pack' ? '50' : '180'}
                className="admin-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Available Stock ({form.unitLabel === 'pack' ? 'packs' : 'kg'}) *
              </label>
              <input
                type="number"
                step={form.unitLabel === 'pack' ? '1' : '0.5'}
                min="0"
                required
                value={form.stockKg}
                onChange={(e) => setForm((p) => ({ ...p, stockKg: e.target.value }))}
                placeholder="25"
                className="admin-input"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Origin / Farm</label>
            <input
              type="text"
              value={form.origin}
              onChange={(e) => setForm((p) => ({ ...p, origin: e.target.value }))}
              placeholder="e.g. Ratnagiri, Maharashtra"
              className="admin-input"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Description *</label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Short, appetizing description for customers..."
              className="admin-input resize-none"
            />
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={form.isAvailable}
                onChange={(e) => setForm((p) => ({ ...p, isAvailable: e.target.checked }))}
                className="h-4 w-4 rounded accent-emerald-600"
              />
              Available for purchase
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setForm((p) => ({ ...p, isFeatured: e.target.checked }))}
                className="h-4 w-4 rounded accent-amber-500"
              />
              Feature on homepage
            </label>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-5 py-2 text-xs font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {product ? 'Save Changes' : 'Add Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
