import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Loader2, X } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import ProductCard from '../../components/customer/ProductCard';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const search = searchParams.get('search') || '';
  const section = searchParams.get('section') || '';
  const category = searchParams.get('category') || 'All';
  const sort = searchParams.get('sort') || 'featured';
  const inStockOnly = searchParams.get('inStockOnly') === 'true';

  const [localSearch, setLocalSearch] = useState(search);

  useEffect(() => {
    setLocalSearch(search);
  }, [search]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (section) params.set('section', section);
    if (category && category !== 'All') params.set('category', category);
    if (sort) params.set('sort', sort);
    if (inStockOnly) params.set('inStockOnly', 'true');

    apiRequest(`/products?${params.toString()}`)
      .then((data) => {
        if (!active) return;
        setProducts(data.products || []);
        setCategories(data.categories || []);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, section, category, sort, inStockOnly]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'All' || value === 'false') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key === 'category' && value && value !== 'All') {
      next.delete('section');
    }
    if (key === 'section' && value) {
      next.delete('category');
    }
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParam('search', localSearch.trim());
  };

  const clearFilters = () => {
    setLocalSearch('');
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-r from-fresh-50 via-cream-100 to-sun-50 p-7 border border-fresh-100">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-fresh-600">
          Daily Harvest Catalog
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-fresh-950 sm:text-4xl">
          {section === 'snacks'
            ? 'Snacks Collection'
            : section === 'fruits'
            ? 'Fresh Fruits'
            : 'Fresh Fruits & Snacks'}
        </h1>
        <p className="mt-2 max-w-xl text-sm text-slate-600">
          Browse handpicked fruits and homemade snacks (most snacks ₹50, Round Sesame Chips ₹60). Expected delivery at <strong>5:00 PM</strong>.
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="mt-8 flex flex-col gap-4 rounded-3xl border border-fresh-100 bg-white p-4 shadow-card lg:flex-row lg:items-center lg:justify-between">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => {
              setLocalSearch(e.target.value);
              if (e.target.value === '') updateParam('search', '');
            }}
            placeholder="Search fruits, snacks, sweets..."
            className="input-field rounded-full pl-10 pr-20"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-fresh-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-fresh-700"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-slate-400" />
            <select
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="rounded-full border border-slate-200 bg-cream-50 px-4 py-2 text-xs font-semibold text-slate-700 focus:border-fresh-500 focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-cream-50 px-4 py-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => updateParam('inStockOnly', String(e.target.checked))}
              className="h-3.5 w-3.5 rounded accent-fresh-600"
            />
            In Stock Only
          </label>

          {(search || section || category !== 'All' || inStockOnly) && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              <X className="h-3.5 w-3.5" /> Reset
            </button>
          )}
        </div>
      </div>

      {/* Category Pills */}
      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={clearFilters}
          className={`rounded-full px-4 py-2 text-xs font-bold transition ${
            category === 'All' && !section
              ? 'bg-fresh-600 text-white shadow-sm'
              : 'border border-fresh-100 bg-white text-slate-700 hover:bg-fresh-50'
          }`}
        >
          All Items
        </button>
        <button
          type="button"
          onClick={() => updateParam('section', 'fruits')}
          className={`rounded-full px-4 py-2 text-xs font-bold transition ${
            section === 'fruits'
              ? 'bg-fresh-600 text-white shadow-sm'
              : 'border border-fresh-100 bg-white text-slate-700 hover:bg-fresh-50'
          }`}
        >
          All Fruits
        </button>
        <button
          type="button"
          onClick={() => updateParam('section', 'snacks')}
          className={`rounded-full px-4 py-2 text-xs font-bold transition ${
            section === 'snacks'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'border border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100'
          }`}
        >
          All Snacks
        </button>
        {categories.map((cat) => (
          <button
            key={cat.name}
            type="button"
            onClick={() => updateParam('category', cat.name)}
            className={`rounded-full px-4 py-2 text-xs font-bold transition ${
              category.toLowerCase() === cat.name.toLowerCase()
                ? 'bg-fresh-600 text-white shadow-sm'
                : 'border border-fresh-100 bg-white text-slate-700 hover:bg-fresh-50'
            }`}
          >
            {cat.name} ({cat.count})
          </button>
        ))}
      </div>

      {/* Results */}
      <div className="mt-6 flex items-center justify-between text-xs font-medium text-slate-500">
        <span>Showing {products.length} item(s)</span>
      </div>

      {loading ? (
        <div className="flex justify-center py-24">
          <Loader2 className="h-8 w-8 animate-spin text-fresh-600" />
        </div>
      ) : products.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-fresh-100 bg-white p-14 text-center shadow-card">
          <p className="font-display text-2xl font-bold text-slate-800">No items found</p>
          <p className="mt-2 text-sm text-slate-500">
            Try clearing your search term or selecting a different category.
          </p>
          <button type="button" onClick={clearFilters} className="btn-primary mt-5">
            Show All Items
          </button>
        </div>
      ) : (
        <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
