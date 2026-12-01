import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import SEO from '../components/SEO';
import ProductCard from '../components/ProductCard';
import api from '../services/api';
import { FiFilter, FiX, FiSearch, FiSliders, FiCheck } from 'react-icons/fi';

function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  // Filters State
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // Debounced filters
  const debouncedSearch = useDebounce(search, 400);
  const debouncedMinPrice = useDebounce(minPrice, 400);
  const debouncedMaxPrice = useDebounce(maxPrice, 400);

  // Load Categories once
  useEffect(() => {
    let isMounted = true;
    api
      .get('/categories')
      .then((res) => {
        if (!isMounted) return;
        const list = res.data.categories || res.data.data || [];
        setCategories(list.filter((c) => !c.parentCategory));
      })
      .catch((err) => {
        console.error('Failed to load categories:', err);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // Sync state when URL searchParams change
  useEffect(() => {
    const urlCat = searchParams.get('category') || '';
    const urlSearch = searchParams.get('search') || '';
    const urlMin = searchParams.get('minPrice') || '';
    const urlMax = searchParams.get('maxPrice') || '';
    const urlSort = searchParams.get('sort') || 'newest';

    setSelectedCategory(urlCat);
    setSearch(urlSearch);
    setMinPrice(urlMin);
    setMaxPrice(urlMax);
    setSort(urlSort);
    setPage(1);
  }, [searchParams]);

  // Fetch Products whenever filters, sort or page change
  useEffect(() => {
    let isMounted = true;
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams();

        if (debouncedSearch) params.append('search', debouncedSearch);
        if (selectedCategory) params.append('category', selectedCategory);
        if (debouncedMinPrice) params.append('minPrice', debouncedMinPrice);
        if (debouncedMaxPrice) params.append('maxPrice', debouncedMaxPrice);
        if (sort) params.append('sort', sort);
        params.append('page', page);
        params.append('limit', 12);

        const res = await api.get(`/products?${params.toString()}`);
        if (isMounted && res.data.success) {
          setProducts(res.data.products || []);
          setTotal(res.data.total || 0);
          setPages(res.data.pages || 1);
        }
      } catch (err) {
        console.error('Fetch products error:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchProducts();
    return () => {
      isMounted = false;
    };
  }, [selectedCategory, debouncedMinPrice, debouncedMaxPrice, sort, page, debouncedSearch]);

  const handleCategorySelect = (categorySlug) => {
    setSelectedCategory(categorySlug);
    setPage(1);

    const nextParams = new URLSearchParams(searchParams);
    if (categorySlug) {
      nextParams.set('category', categorySlug);
    } else {
      nextParams.delete('category');
    }
    setSearchParams(nextParams);
  };

  const clearAllFilters = () => {
    setSelectedCategory('');
    setMinPrice('');
    setMaxPrice('');
    setSort('newest');
    setSearch('');
    setPage(1);
    setSearchParams({});
  };

  const isCategoryActive = (c) => {
    if (!selectedCategory) return false;
    const sel = selectedCategory.trim().toLowerCase();
    return (
      sel === (c.slug || '').toLowerCase() ||
      sel === (c.name || '').toLowerCase() ||
      sel === String(c._id)
    );
  };

  const getHeaderTitle = () => {
    if (selectedCategory) {
      const matched = categories.find((c) => isCategoryActive(c));
      return matched ? matched.name : selectedCategory;
    }
    const q = searchParams.get('search');
    if (q) return `Search: "${q}"`;
    return 'All Products in Gaya';
  };

  const hasActiveFilters = Boolean(selectedCategory || minPrice || maxPrice || search);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <SEO
        title={`${getHeaderTitle()} - Gaya Jii Mart`}
        description="Browse all products, groceries, electronics, and daily essentials with express delivery."
      />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[#E7B0DE]/50">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#400849] tracking-tight uppercase">
            {getHeaderTitle()}
          </h1>
          <p className="text-xs text-[#400849]/70 mt-0.5 font-medium">
            Showing {products.length} of {total} products available for 2-hr delivery
          </p>
        </div>

        {/* Top Controls */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsMobileFilterOpen(true)}
            className="md:hidden flex items-center gap-1.5 px-3 py-1.5 border border-[#E7B0DE] rounded-xl text-xs font-bold text-[#400849] bg-white shadow-2xs hover:bg-[#F8EEF6]"
          >
            <FiFilter className="w-3.5 h-3.5 text-[#FF5A0A]" />
            Filters {hasActiveFilters && <span className="w-2 h-2 rounded-full bg-[#FF5A0A]"></span>}
          </button>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#400849]/70 font-bold hidden sm:inline">Sort by:</span>
            <select
              value={sort}
              onChange={(e) => {
                const val = e.target.value;
                setSort(val);
                const nextParams = new URLSearchParams(searchParams);
                if (val && val !== 'newest') {
                  nextParams.set('sort', val);
                } else {
                  nextParams.delete('sort');
                }
                setSearchParams(nextParams);
              }}
              className="px-3 py-1.5 bg-white border border-[#E7B0DE] rounded-xl text-xs font-bold text-[#400849] focus:outline-none focus:border-[#400849] shadow-2xs cursor-pointer"
            >
              <option value="newest">Newest Arrivals</option>
              <option value="price_low">Price: Low to High</option>
              <option value="price_high">Price: High to Low</option>
              <option value="popularity">Popularity & Rating</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5 pt-5">
        
        {/* Sidebar Filters (Desktop) */}
        <aside className="hidden md:block space-y-5 bg-white p-4 rounded-2xl border border-[#E7B0DE]/70 shadow-2xs h-fit sticky top-24">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#E7B0DE]/30">
            <h3 className="font-black text-[#400849] text-sm flex items-center gap-2 uppercase tracking-wide">
              <FiSliders className="text-[#FF5A0A]" /> Filters
            </h3>
            {hasActiveFilters && (
              <button
                onClick={clearAllFilters}
                className="text-xs text-[#FF5A0A] font-black hover:underline cursor-pointer"
              >
                Clear All
              </button>
            )}
          </div>

          {/* Category Filter */}
          <div>
            <h4 className="text-[11px] font-black text-[#400849]/60 uppercase tracking-wider mb-2">Departments</h4>
            <div className="space-y-1 max-h-72 overflow-y-auto pr-1 text-xs custom-scrollbar">
              <button
                type="button"
                onClick={() => handleCategorySelect('')}
                className={`w-full text-left px-3 py-2 rounded-xl transition-all text-xs font-bold flex items-center justify-between cursor-pointer ${
                  !selectedCategory
                    ? 'bg-[#400849] text-white font-black shadow-xs'
                    : 'text-[#400849] hover:bg-[#F8EEF6]'
                }`}
              >
                <span>All Departments</span>
                {!selectedCategory && <FiCheck className="w-3.5 h-3.5 text-[#E7B0DE]" />}
              </button>
              {categories.map((c) => {
                const active = isCategoryActive(c);
                return (
                  <button
                    key={c._id}
                    type="button"
                    onClick={() => handleCategorySelect(c.slug || c.name)}
                    className={`w-full text-left px-3 py-2 rounded-xl transition-all text-xs font-bold flex items-center justify-between cursor-pointer ${
                      active
                        ? 'bg-[#400849] text-white font-black shadow-xs'
                        : 'text-[#400849] hover:bg-[#F8EEF6]'
                    }`}
                  >
                    <span className="truncate">{c.name}</span>
                    {active && <FiCheck className="w-3.5 h-3.5 text-[#E7B0DE] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Price Range Filter */}
          <div className="pt-3 border-t border-[#E7B0DE]/30">
            <h4 className="text-[11px] font-black text-[#400849]/60 uppercase tracking-wider mb-2">Price Range (₹)</h4>
            <div className="flex gap-2 items-center">
              <input
                type="number"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-[#E7B0DE] rounded-xl text-xs font-bold text-[#400849] focus:outline-none focus:border-[#400849]"
              />
              <span className="text-[#400849]/40">-</span>
              <input
                type="number"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-[#E7B0DE] rounded-xl text-xs font-bold text-[#400849] focus:outline-none focus:border-[#400849]"
              />
            </div>
          </div>
        </aside>

        {/* Product Cards Container */}
        <main className="md:col-span-3">
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-white/60 animate-pulse rounded-2xl h-64 border border-[#E7B0DE]/40"></div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white border border-[#E7B0DE]/70 rounded-2xl p-8 sm:p-12 text-center">
              <FiSearch className="w-10 h-10 text-[#E7B0DE] mx-auto mb-2.5" />
              <h3 className="text-sm sm:text-base font-bold text-[#400849]">No products found</h3>
              <p className="text-xs text-[#400849]/70 mt-1">Try adjusting your filters or category selection.</p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-3 px-5 py-2 bg-[#FF5A0A] text-white text-xs font-black rounded-xl hover:bg-[#E04D05] transition shadow-md active:scale-95 cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {products.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>

              {/* Pagination */}
              {pages > 1 && (
                <div className="flex justify-center items-center gap-2 mt-10">
                  <button
                    disabled={page === 1}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="px-4 py-2 border border-[#E7B0DE] bg-white rounded-xl text-xs font-bold text-[#400849] hover:bg-[#F8EEF6] disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  <span className="text-xs font-black text-[#400849] px-3">
                    Page {page} of {pages}
                  </span>
                  <button
                    disabled={page === pages}
                    onClick={() => {
                      setPage((p) => Math.min(pages, p + 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="px-4 py-2 border border-[#E7B0DE] bg-white rounded-xl text-xs font-bold text-[#400849] hover:bg-[#F8EEF6] disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile Filters Slide-over / Modal */}
      {isMobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => setIsMobileFilterOpen(false)}
          />
          <div className="relative ml-auto w-full max-w-xs bg-white h-full shadow-2xl p-5 flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-[#E7B0DE]/40">
                <h3 className="font-black text-[#400849] text-sm flex items-center gap-2 uppercase">
                  <FiSliders className="text-[#FF5A0A]" /> Filters
                </h3>
                <button
                  type="button"
                  onClick={() => setIsMobileFilterOpen(false)}
                  className="p-1 rounded-lg text-[#400849] hover:bg-[#F8EEF6]"
                >
                  <FiX className="w-5 h-5" />
                </button>
              </div>

              {/* Mobile Departments */}
              <div className="mt-4">
                <h4 className="text-[11px] font-black text-[#400849]/60 uppercase tracking-wider mb-2">Departments</h4>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      handleCategorySelect('');
                      setIsMobileFilterOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between ${
                      !selectedCategory
                        ? 'bg-[#400849] text-white font-black'
                        : 'text-[#400849] hover:bg-[#F8EEF6]'
                    }`}
                  >
                    <span>All Departments</span>
                    {!selectedCategory && <FiCheck className="w-3.5 h-3.5 text-[#E7B0DE]" />}
                  </button>
                  {categories.map((c) => {
                    const active = isCategoryActive(c);
                    return (
                      <button
                        key={c._id}
                        type="button"
                        onClick={() => {
                          handleCategorySelect(c.slug || c.name);
                          setIsMobileFilterOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between ${
                          active
                            ? 'bg-[#400849] text-white font-black'
                            : 'text-[#400849] hover:bg-[#F8EEF6]'
                        }`}
                      >
                        <span className="truncate">{c.name}</span>
                        {active && <FiCheck className="w-3.5 h-3.5 text-[#E7B0DE] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mobile Price Range */}
              <div className="mt-5 pt-4 border-t border-[#E7B0DE]/40">
                <h4 className="text-[11px] font-black text-[#400849]/60 uppercase tracking-wider mb-2">Price Range (₹)</h4>
                <div className="flex gap-2 items-center">
                  <input
                    type="number"
                    placeholder="Min"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-[#E7B0DE] rounded-xl text-xs font-bold text-[#400849]"
                  />
                  <span className="text-[#400849]/40">-</span>
                  <input
                    type="number"
                    placeholder="Max"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-[#E7B0DE] rounded-xl text-xs font-bold text-[#400849]"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E7B0DE]/40 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  clearAllFilters();
                  setIsMobileFilterOpen(false);
                }}
                className="flex-1 py-2 text-xs font-bold text-[#400849] border border-[#E7B0DE] rounded-xl hover:bg-[#F8EEF6]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setIsMobileFilterOpen(false)}
                className="flex-1 py-2 text-xs font-bold text-white bg-[#FF5A0A] rounded-xl hover:bg-[#E04D05]"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Shop;
