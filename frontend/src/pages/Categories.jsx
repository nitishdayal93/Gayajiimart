import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import SEO from '../components/SEO';
import { FiArrowLeft, FiSearch, FiGrid, FiChevronRight, FiFolder } from 'react-icons/fi';

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let isMounted = true;
    const fetchCategories = async () => {
      try {
        const response = await api.get('/categories');
        if (isMounted && response.data.success) {
          setCategories(response.data.data);
        }
      } catch (err) {
        console.error('Error fetching categories page:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchCategories();

    return () => {
      isMounted = false;
    };
  }, []);

  // Filter main categories
  const mainCategories = categories.filter((c) => !c.parentCategory);

  const filteredMainCategories = mainCategories.filter((cat) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase().trim();
    const matchesName = cat.name.toLowerCase().includes(term);
    const matchesSlug = cat.slug.toLowerCase().includes(term);
    // Also check if any subcategory matches search
    const hasMatchingSub = categories.some(
      (sub) => sub.parentCategory && sub.parentCategory._id === cat._id && sub.name.toLowerCase().includes(term)
    );
    return matchesName || matchesSlug || hasMatchingSub;
  });

  return (
    <div className="py-10 bg-gray-50 min-h-[85vh]">
      <SEO
        title="All Categories"
        description="Browse all active shopping categories and subcategories in Gaya Jii Mart."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Breadcrumbs & Header */}
        <div className="mb-6">
          <nav className="flex items-center gap-2 text-xs text-gray-500 font-medium mb-3">
            <Link to="/" className="hover:text-emerald-600">Home</Link>
            <FiChevronRight className="w-3.5 h-3.5 text-gray-400" />
            <span className="text-gray-900 font-bold">All Categories</span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
            Shop by Category
          </h1>
          <p className="text-gray-500 text-xs sm:text-sm mt-1">
            Browse our wide selection of fresh products and local specialties in Gaya
          </p>
        </div>

        {/* Search Bar */}
        <div className="max-w-md mb-8 relative">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
            <FiSearch className="w-4 h-4" />
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search categories & subcategories..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-emerald-500 shadow-xs"
          />
        </div>

        {/* Categories Grid (2 Columns Mobile, 3 Tablet, 4 Desktop) */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-56 bg-gray-100 rounded-2xl animate-pulse"></div>
            ))}
          </div>
        ) : filteredMainCategories.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-3xl border border-gray-200 text-gray-500 text-xs sm:text-sm">
            No categories matching "{search}".
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {filteredMainCategories.map((mainCat) => {
              const subcats = categories.filter(
                (c) => c.parentCategory && c.parentCategory._id === mainCat._id
              );

              return (
                <div
                  key={mainCat._id}
                  className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden hover:border-emerald-300 hover:shadow-md transition-all flex flex-col group"
                >
                  <Link to={`/category/${mainCat.slug}`} className="block relative aspect-4/3 overflow-hidden bg-emerald-50/50">
                    {mainCat.image ? (
                      <img
                        src={mainCat.image}
                        alt={mainCat.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-emerald-100 to-emerald-200 text-emerald-800 font-black text-3xl">
                        {mainCat.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </Link>

                  <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between space-y-2">
                    <div>
                      <Link
                        to={`/category/${mainCat.slug}`}
                        className="font-extrabold text-gray-900 text-xs sm:text-sm hover:text-emerald-600 transition-colors line-clamp-1 block text-center sm:text-left"
                      >
                        {mainCat.name}
                      </Link>

                      {subcats.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1.5 justify-center sm:justify-start">
                          {subcats.slice(0, 3).map((sub) => (
                            <Link
                              key={sub._id}
                              to={`/category/${sub.slug}`}
                              className="px-2 py-0.5 bg-gray-50 hover:bg-emerald-50 text-gray-600 hover:text-emerald-700 rounded-md text-[10px] font-semibold border border-gray-100"
                            >
                              {sub.name}
                            </Link>
                          ))}
                          {subcats.length > 3 && (
                            <span className="text-[9px] text-gray-400 font-bold self-center">
                              +{subcats.length - 3} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <Link
                      to={`/category/${mainCat.slug}`}
                      className="text-[11px] font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 pt-1 border-t border-gray-100 justify-center sm:justify-start"
                    >
                      <span>Explore</span>
                      <FiChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
};

export default Categories;
