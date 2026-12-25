import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  AlertTriangle,
  Settings,
  Loader2,
  Save,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { formatINR, formatQty, getUnitLabelText, handleImageError, resolveImageUrl } from '../../lib/format';
import { StockBadge } from '../../components/common/StatusBadge';
import ProductFormModal from '../../components/admin/ProductFormModal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useToast } from '../../context/ToastContext';
import { useAdminLive } from '../../components/admin/AdminLayout';

export default function AdminInventoryPage() {
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();
  const { refreshTick, loadNotifications } = useAdminLive();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [thresholdKg, setThresholdKg] = useState(5);
  const [thresholdInput, setThresholdInput] = useState('5');
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [stockStatus, setStockStatus] = useState(searchParams.get('stockStatus') || 'all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(null);
  const [savingThreshold, setSavingThreshold] = useState(false);

  const loadInventory = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (category !== 'all') params.set('category', category);
      if (stockStatus !== 'all') params.set('stockStatus', stockStatus);
      const data = await apiRequest(`/admin/products?${params.toString()}`);
      setProducts(data.products || []);
      setCategories(data.categories || []);
      setThresholdKg(data.thresholdKg);
      setThresholdInput(String(data.thresholdKg));
    } catch (err) {
      showToast(err.message || 'Could not load inventory', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, category, stockStatus, showToast]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory, refreshTick]);

  const handleSaveProduct = async (formData, productId) => {
    if (productId) {
      const data = await apiRequest(`/admin/products/${productId}`, {
        method: 'PUT',
        body: formData,
      });
      showToast(data.message);
    } else {
      const data = await apiRequest('/admin/products', {
        method: 'POST',
        body: formData,
      });
      showToast(data.message);
    }
    await loadInventory();
    loadNotifications();
  };

  const handleQuickAvailability = async (product) => {
    try {
      if (!product.isAvailable && product.stockKg <= 0) {
        showToast('Restock quantity above 0 kg before marking available.', 'info');
        return;
      }
      await apiRequest(`/admin/products/${product.id}/stock`, {
        method: 'PATCH',
        body: { isAvailable: !product.isAvailable },
      });
      showToast(`${product.name} marked ${!product.isAvailable ? 'available' : 'unavailable'}.`);
      loadInventory();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleQuickStockAdjust = async (product, delta) => {
    const nextStock = Math.max(0, Math.round((product.stockKg + delta) * 100) / 100);
    try {
      await apiRequest(`/admin/products/${product.id}/stock`, {
        method: 'PATCH',
        body: { stockKg: nextStock },
      });
      loadInventory();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    if (!deletingProduct) return;
    try {
      const data = await apiRequest(`/admin/products/${deletingProduct.id}`, {
        method: 'DELETE',
      });
      showToast(data.message);
      setDeletingProduct(null);
      loadInventory();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveThreshold = async (e) => {
    e.preventDefault();
    setSavingThreshold(true);
    try {
      const data = await apiRequest('/admin/settings/threshold', {
        method: 'PUT',
        body: { thresholdKg: Number(thresholdInput) },
      });
      setThresholdKg(data.thresholdKg);
      showToast(data.message);
      loadInventory();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingThreshold(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Inventory Management
          </h1>
          <p className="text-sm text-slate-500">
            Add fruits &amp; snacks, upload photos, update prices &amp; stock, and manage availability.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingProduct(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800"
        >
          <Plus className="h-4 w-4" /> Add New Product
        </button>
      </div>

      {/* Filters + Threshold Config */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-8">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search fruit name or category..."
              className="admin-input pl-9"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="admin-input w-auto"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={stockStatus}
            onChange={(e) => setStockStatus(e.target.value)}
            className="admin-input w-auto"
          >
            <option value="all">All Stock Status</option>
            <option value="in">In Stock</option>
            <option value="low">Low Stock (≤ {thresholdKg} kg)</option>
            <option value="out">Out of Stock / Hidden</option>
          </select>
        </div>

        <form
          onSubmit={handleSaveThreshold}
          className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4"
        >
          <Settings className="h-4 w-4 shrink-0 text-amber-600" />
          <div className="flex-1">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Low-Stock Alert Threshold (kg)
            </label>
            <input
              type="number"
              min="1"
              step="0.5"
              value={thresholdInput}
              onChange={(e) => setThresholdInput(e.target.value)}
              className="mt-0.5 w-20 rounded border border-slate-300 px-2 py-1 text-xs font-bold text-slate-900"
            />
          </div>
          <button
            type="submit"
            disabled={savingThreshold}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            <Save className="h-3.5 w-3.5" /> Save
          </button>
        </form>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-7 w-7 animate-spin text-emerald-700" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Price</th>
                  <th className="px-4 py-3.5">Stock Qty</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Available</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-xs text-slate-400">
                      No products match your filter criteria.
                    </td>
                  </tr>
                ) : (
                  products.map((product) => {
                    const highlightLow = product.isLowStock || !product.inStock;
                    return (
                      <tr
                        key={product.id}
                        className={`transition ${
                          product.stockKg <= 0
                            ? 'bg-rose-50/50'
                            : product.isLowStock
                            ? 'bg-amber-50/50'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={resolveImageUrl(product.imageUrl, product.unitLabel)}
                              alt={product.name}
                              className="h-11 w-11 rounded-lg object-cover border border-slate-200"
                              onError={(e) => handleImageError(e, product.unitLabel)}
                            />
                            <div>
                              <p className="flex items-center gap-1.5 font-bold text-slate-900">
                                {product.name}
                                {highlightLow && (
                                  <AlertTriangle
                                    className={`h-3.5 w-3.5 ${
                                      product.stockKg <= 0 ? 'text-rose-500' : 'text-amber-500'
                                    }`}
                                  />
                                )}
                              </p>
                              <p className="text-[11px] text-slate-500">{product.origin || 'Fresh harvest'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-slate-600">
                          {product.category}
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-900">
                          {formatINR(product.pricePerKg)}
                          <span className="ml-1 text-[10px] font-medium text-slate-500">
                            /{getUnitLabelText(product.unitLabel)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-1.5 py-1">
                            <button
                              type="button"
                              onClick={() => handleQuickStockAdjust(product, -1)}
                              className="h-5 w-5 rounded bg-slate-100 text-xs font-bold text-slate-700 hover:bg-slate-200"
                            >
                              -
                            </button>
                            <span className="min-w-[58px] text-center text-xs font-bold text-slate-900">
                              {formatQty(product.stockKg, product.unitLabel)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuickStockAdjust(product, 5)}
                              className="h-5 w-5 rounded bg-emerald-100 text-xs font-bold text-emerald-800 hover:bg-emerald-200"
                              title="Add 5 kg"
                            >
                              +5
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <StockBadge
                            inStock={product.inStock}
                            isLowStock={product.isLowStock}
                            stockKg={product.stockKg}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleQuickAvailability(product)}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                              product.isAvailable && product.stockKg > 0
                                ? 'bg-emerald-600'
                                : 'bg-slate-300'
                            }`}
                            title="Toggle availability"
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                                product.isAvailable && product.stockKg > 0
                                  ? 'translate-x-6'
                                  : 'translate-x-1'
                              }`}
                            />
                          </button>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProduct(product);
                                setModalOpen(true);
                              }}
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:border-emerald-300 hover:text-emerald-700"
                              title="Edit product"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingProduct(product)}
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:border-rose-300 hover:text-rose-600"
                              title="Delete product"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ProductFormModal
        open={modalOpen}
        product={editingProduct}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveProduct}
      />

      <ConfirmDialog
        open={Boolean(deletingProduct)}
        title={`Delete ${deletingProduct?.name}?`}
        message="This removes the fruit from your active catalog. Existing historical orders will still keep the product snapshot safely."
        confirmLabel="Delete Fruit"
        onConfirm={handleDelete}
        onCancel={() => setDeletingProduct(null)}
      />
    </div>
  );
}
