import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { FiArrowRight, FiGrid } from 'react-icons/fi';

const CategoryPreview = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const fetchCategories = async () => {
      try {
        const response = await api.get('/categories');
        if (isMounted && response.data.success) {
          // Show top active main categories (parentCategory === null)
          const mainCategories = response.data.data.filter((c) => !c.parentCategory);
          setCategories(mainCategories.slice(0, 12)); // Display top 12
        }
      } catch (err) {
        console.error('Error fetching preview categories:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchCategories();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section className="py-10 sm:py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 sm:mb-10 gap-3">
          <div>
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
              Browse Collections
            </span>
            <h2 className="text-xl sm:text-3xl font-extrabold text-gray-900 mt-2">
              Explore Popular Categories
            </h2>
            <p className="text-gray-600 text-xs sm:text-sm mt-1">
              Shop everyday essentials across Gaya, Bihar
            </p>
          </div>
          <Link
            to="/categories"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-600 hover:text-emerald-700 transition-colors group min-h-[36px]"
          >
            <span>View All Categories</span>
            <FiArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {/* Dynamic Category Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-100 rounded-2xl animate-pulse"></div>
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="p-8 text-center bg-gray-50 rounded-2xl border border-gray-100 text-xs text-gray-500">
            No active categories available.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
            {categories.map((cat) => (
              <Link
                key={cat._id}
                to={`/category/${cat.slug}`}
                className="group p-4 sm:p-5 rounded-xl sm:rounded-2xl border border-gray-200 hover:border-emerald-300 hover:shadow-md transition-all duration-200 bg-white flex flex-col justify-between min-h-[130px] sm:min-h-[145px] active:scale-[0.98]"
              >
                <div className="flex justify-between items-start">
                  {cat.image ? (
                    <img src={cat.image} alt={cat.name} className="w-10 h-10 rounded-xl object-cover" />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 font-bold flex items-center justify-center text-lg border border-emerald-100">
                      {cat.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <FiGrid className="text-gray-300 group-hover:text-emerald-500 transition-colors" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-xs sm:text-sm group-hover:text-emerald-600 transition-colors leading-tight">
                    {cat.name}
                  </h3>
                  <p className="text-[10px] text-gray-400 font-medium mt-1 truncate">
                    /{cat.slug}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}

      </div>
    </section>
  );
};

export default CategoryPreview;
