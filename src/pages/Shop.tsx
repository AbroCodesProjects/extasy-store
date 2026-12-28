import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { categories } from '../data/products';
import { ProductCard } from '../components/ProductCard';
import type { Category, Size, SortOption, Product } from '../types';
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import { api } from '../lib/api';
import { mapApiProduct } from '../lib/products';
import { formatNaira } from '../lib/format';

const ALL_SIZES: Size[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFilters, setMobileFilters] = useState(false);
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [priceMax, setPriceMax] = useState<number | null>(null);

  useEffect(() => {
    api
      .getProducts()
      .then((rows) => setCatalog(rows.map(mapApiProduct)))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const initialCategory = searchParams.get('category') as Category | null;
  const filterNew = searchParams.get('filter') === 'new';

  const [selectedCategories, setSelectedCategories] = useState<Category[]>(
    initialCategory ? [initialCategory] : []
  );
  const [selectedSizes, setSelectedSizes] = useState<Size[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [sort, setSort] = useState<SortOption>('featured');
  const maxCatalogPrice = Math.max(100000, Math.ceil(Math.max(0, ...catalog.map((p) => p.price)) / 100000) * 100000);

  const ALL_COLORS = useMemo(
    () => Array.from(new Set(catalog.flatMap((p) => p.colors.map((c) => c.name)))),
    [catalog]
  );

  const filtered = useMemo(() => {
    let list = [...catalog];
    if (filterNew) list = list.filter((p) => p.isNew);
    if (selectedCategories.length) list = list.filter((p) => selectedCategories.includes(p.category));
    if (selectedSizes.length) list = list.filter((p) => p.sizes.some((s) => selectedSizes.includes(s)));
    if (selectedColors.length) list = list.filter((p) => p.colors.some((c) => selectedColors.includes(c.name)));
    if (priceMax !== null) list = list.filter((p) => p.price <= priceMax);
    switch (sort) {
      case 'newest':
        list = [...list.filter((p) => p.isNew), ...list.filter((p) => !p.isNew)];
        break;
      case 'price-asc':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        list.sort((a, b) => b.price - a.price);
        break;
      default:
        list.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
    }
    return list;
  }, [catalog, selectedCategories, selectedSizes, selectedColors, sort, priceMax, filterNew]);

  const toggleCategory = (cat: Category) =>
    setSelectedCategories((prev) => (prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]));
  const toggleSize = (size: Size) =>
    setSelectedSizes((prev) => (prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]));
  const toggleColor = (color: string) =>
    setSelectedColors((prev) => (prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color]));
  const clearFilters = () => {
    setSelectedCategories([]);
    setSelectedSizes([]);
    setSelectedColors([]);
    setPriceMax(null);
    setSearchParams({});
  };

  const FilterPanel = () => (
    <div className="space-y-8">
      <div>
        <h3 className="text-xs font-semibold tracking-widest uppercase mb-3">Category</h3>
        <div className="space-y-2">
          {categories.map((cat) => (
            <label key={cat.id} className="flex items-center gap-2 cursor-pointer text-sm">
              <input type="checkbox" checked={selectedCategories.includes(cat.id)} onChange={() => toggleCategory(cat.id)} className="rounded border-[#E5E7EB] text-[#C2410C] focus:ring-[#C2410C]" />
              {cat.name}
            </label>
          ))}
        </div>
      </div>
      <div>
        <h3 className="text-xs font-semibold tracking-widest uppercase mb-3">Size</h3>
        <div className="flex flex-wrap gap-2">
          {ALL_SIZES.map((size) => (
            <button key={size} onClick={() => toggleSize(size)} className={`min-w-[40px] h-9 px-2 text-xs border transition-colors ${selectedSizes.includes(size) ? 'bg-[#111111] text-white border-[#111111]' : 'border-[#E5E7EB] hover:border-[#111111]'}`}>
              {size}
            </button>
          ))}
        </div>
      </div>
      <div>
        <h3 className="text-xs font-semibold tracking-widest uppercase mb-3">Color</h3>
        <div className="space-y-2">
          {ALL_COLORS.map((color) => (
            <label key={color} className="flex items-center gap-2 cursor-pointer text-sm">
              <input type="checkbox" checked={selectedColors.includes(color)} onChange={() => toggleColor(color)} className="rounded border-[#E5E7EB] text-[#C2410C] focus:ring-[#C2410C]" />
              {color}
            </label>
          ))}
        </div>
      </div>
      <div>
        <h3 className="text-xs font-semibold tracking-widest uppercase mb-3">Price up to {formatNaira(priceMax ?? maxCatalogPrice)}</h3>
        <input type="range" min={0} max={maxCatalogPrice} step={10000} value={priceMax ?? maxCatalogPrice} onChange={(e) => setPriceMax(Number(e.target.value))} className="w-full accent-[#C2410C]" />
      </div>
      <button onClick={clearFilters} className="text-sm text-[#6B7280] underline underline-offset-2 hover:text-[#111111]">Clear all filters</button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <div className="flex items-end justify-between mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">{filterNew ? 'New Arrivals' : 'Shop All'}</h1>
          <p className="text-sm text-[#6B7280] mt-1">{loading ? 'Loading…' : `${filtered.length} products`}</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setMobileFilters(true)} className="lg:hidden flex items-center gap-1.5 text-sm border border-[#E5E7EB] px-3 py-2">
            <SlidersHorizontal size={14} /> Filters
          </button>
          <div className="relative">
            <select value={sort} onChange={(e) => setSort(e.target.value as SortOption)} className="appearance-none text-sm border border-[#E5E7EB] pl-3 pr-8 py-2 bg-white focus:outline-none focus:border-[#111111]">
              <option value="featured">Featured</option>
              <option value="newest">Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
            <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-[#6B7280]" />
          </div>
        </div>
      </div>

      <div className="flex gap-10">
        <aside className="hidden lg:block w-56 flex-shrink-0"><FilterPanel /></aside>
        <div className="flex-1">
          {error && <p className="mb-6 text-sm text-red-700">{error}</p>}
          {filtered.length === 0 && !loading ? (
            <div className="text-center py-20 text-[#6B7280]">
              <p>{error ? 'Products could not be loaded.' : 'No products match your filters.'}</p>
              <button onClick={clearFilters} className="mt-3 text-sm underline">Clear filters</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
              {filtered.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>

      {mobileFilters && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileFilters(false)} />
          <div className="absolute bottom-0 left-0 right-0 max-h-[85vh] bg-white rounded-t-2xl overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-sm font-semibold tracking-widest uppercase">Filters</h2>
              <button onClick={() => setMobileFilters(false)}><X size={20} /></button>
            </div>
            <FilterPanel />
            <button onClick={() => setMobileFilters(false)} className="mt-8 w-full bg-[#111111] text-white py-3.5 text-sm font-medium">
              Show {filtered.length} products
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
