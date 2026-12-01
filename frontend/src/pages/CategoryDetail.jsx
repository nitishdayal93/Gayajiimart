import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import SEO from '../components/SEO';
import ProductCard from '../components/ProductCard';
import { FiChevronRight, FiFolder, FiPackage, FiArrowLeft, FiAlertCircle, FiShoppingBag, FiSliders } from 'react-icons/fi';

const CategoryDetail = () => {
  const { slug } = useParams();
  const [category, setCategory] = useState(null);
  const [products, setProducts] = useState([]);
  const [loadingCategory, setLoadingCategory] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Pagination & Sorting State
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Reset page synchronously when category slug changes to prevent double API fetches
  const [prevSlug, setPrevSlug] = useState(slug);
  if (slug !== prevSlug) {
    setPrevSlug(slug);
    setPage(1);
  }

  // Fetch Category Info
  useEffect(() => {
    const fetchCategoryDetails = async () => {
      setLoadingCategory(true);
      setErrorMsg('');
      try {
        const response = await api.get(`/categories/${slug}`);
        if (response.data.success) {
          const catData = response.data.data;
          setCategory(catData);

          // Generate Schema.org BreadcrumbList Structured Data
          const breadcrumbsList = [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://gayajiimart.com/' },
            { '@type': 'ListItem', position: 2, name: 'Categories', item: 'https://gayajiimart.com/categories' },
          ];

          if (catData.parentCategory) {
            breadcrumbsList.push({
              '@type': 'ListItem',
              position: 3,
              name: catData.parentCategory.name,
              item: `https://gayajiimart.com/category/${catData.parentCategory.slug}`,
            });
            breadcrumbsList.push({
              '@type': 'ListItem',
              position: 4,
              name: catData.name,
              item: `https://gayajiimart.com/category/${catData.slug}`,
            });
          } else {
            breadcrumbsList.push({
              '@type': 'ListItem',
              position: 3,
              name: catData.name,
              item: `https://gayajiimart.com/category/${catData.slug}`,
            });
          }

          const schemaScript = document.createElement('script');
          schemaScript.type = 'application/ld+json';
          schemaScript.id = 'breadcrumb-json-ld';
          schemaScript.text = JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: breadcrumbsList,
          });

          const existingScript = document.getElementById('breadcrumb-json-ld');
          if (existingScript) existingScript.remove();
          document.head.appendChild(schemaScript);
        }
      } catch (err) {
        setErrorMsg(err.response?.data?.message || 'Category not found');
      } finally {
        setLoadingCategory(false);
      }
    };

    fetchCategoryDetails();

    return () => {
      const script = document.getElementById('breadcrumb-json-ld');
      if (script) script.remove();
    };
  }, [slug]);

  // Fetch Category Products
  useEffect(() => {
    if (!slug) return;
    const fetchCategoryProducts = async () => {
      setLoadingProducts(true);
      try {
        const response = await api.get(`/products`, {
          params: {
            category: slug,
            sort,
            page,
            limit: 12
          }
        });
        if (response.data.success) {
          setProducts(response.data.products || []);
          setTotal(response.data.total || 0);
          setPages(response.data.pages || 1);
        }
      } catch (err) {
        console.error('Error fetching category products:', err);
      } finally {
        setLoadingProducts(false);
      }
    };

    fetchCategoryProducts();
  }, [slug, sort, page]);

  if (loadingCategory) {
    return (
      <div className="py-10 bg-gray-50 min-h-[85vh] animate-pulse">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="space-y-3">
            <div className="w-44 h-3.5 bg-gray-200 rounded-full"></div>
            <div className="w-64 h-8 bg-gray-200 rounded-xl"></div>
            <div className="w-96 max-w-full h-4 bg-gray-100 rounded-md"></div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-200 p-3 space-y-3">
                <div className="w-full h-40 bg-gray-100 rounded-xl"></div>
                <div className="w-3/4 h-4 bg-gray-200 rounded-md"></div>
                <div className="w-1/2 h-3 bg-gray-100 rounded-md"></div>
                <div className="flex justify-between items-center pt-1">
                  <div className="w-16 h-5 bg-gray-200 rounded-md"></div>
                  <div className="w-16 h-8 bg-gray-100 rounded-xl"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (errorMsg || !category) {
    return (
      <div className="py-20 px-4 max-w-7xl mx-auto text-center min-h-[60vh] flex flex-col items-center justify-center">
        <SEO title="Category Not Found" description="The requested category could not be found." />
        <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4 text-2xl">
          <FiAlertCircle />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Category Not Found</h1>
        <p className="text-gray-600 text-xs sm:text-sm max-w-md mb-6">
          The category you are looking for does not exist or has been disabled.
        </p>
        <Link
          to="/categories"
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-600 text-white font-semibold rounded-xl text-xs hover:bg-emerald-700 transition-all shadow-sm"
        >
          <FiArrowLeft />
          <span>Browse All Categories</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="py-8 bg-gray-50 min-h-[85vh]">
      <SEO
        title={category.name}
        description={category.description || `Explore ${category.name} products and subcategories online at Gaya Jii Mart.`}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Breadcrumbs Navigation */}
        <nav className="flex items-center gap-2 text-xs text-gray-500 mb-6 flex-wrap" aria-label="Breadcrumb">
          <Link to="/" className="hover:text-emerald-600 transition-colors">Home</Link>
          <FiChevronRight className="w-3 h-3 text-gray-400 shrink-0" />
          <Link to="/categories" className="hover:text-emerald-600 transition-colors">Categories</Link>
          {category.parentCategory && (
            <>
              <FiChevronRight className="w-3 h-3 text-gray-400 shrink-0" />
              <Link to={`/category/${category.parentCategory.slug}`} className="hover:text-emerald-600 transition-colors">
                {category.parentCategory.name}
              </Link>
            </>
          )}
          <FiChevronRight className="w-3 h-3 text-gray-400 shrink-0" />
          <span className="font-bold text-gray-900 truncate">{category.name}</span>
        </nav>

        {/* Category Banner Card */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-xs mb-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">
              Department
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
              {category.name}
            </h1>
            {category.description && (
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                {category.description}
              </p>
            )}
          </div>

          {category.image && (
            <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl bg-gray-100 border border-gray-200 overflow-hidden shrink-0 shadow-xs">
              <img src={category.image} alt={category.name} className="w-full h-full object-cover" />
            </div>
          )}
        </div>

        {/* Subcategories Section */}
        {category.subcategories && category.subcategories.length > 0 && (
          <div className="mb-10">
            <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <FiFolder className="text-emerald-600" />
              <span>Subcategories in {category.name}</span>
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {category.subcategories.map((sub) => (
                <Link
                  key={sub._id}
                  to={`/category/${sub.slug}`}
                  className="bg-white p-4 rounded-2xl border border-gray-200 hover:border-emerald-300 hover:shadow-md transition-all flex flex-col justify-between min-h-[100px] active:scale-[0.98]"
                >
                  <h3 className="font-bold text-gray-900 text-xs sm:text-sm hover:text-emerald-600 transition-colors">
                    {sub.name}
                  </h3>
                  <span className="text-[10px] text-emerald-600 font-semibold mt-2 inline-flex items-center gap-1">
                    Explore <FiChevronRight className="w-3 h-3" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Products Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-gray-200">
          <div>
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <FiShoppingBag className="text-emerald-600" />
              <span>Products in {category.name}</span>
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Showing {products.length} of {total} products available in Gaya
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 font-medium">Sort:</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-semibold text-gray-800 focus:outline-none focus:border-emerald-600"
            >
              <option value="newest">Newest Arrivals</option>
              <option value="price_low">Price: Low to High</option>
              <option value="price_high">Price: High to Low</option>
              <option value="popularity">Popularity & Rating</option>
            </select>
          </div>
        </div>

        {/* Product Cards Grid */}
        {loadingProducts ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-gray-200 animate-pulse rounded-2xl h-80"></div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-200 p-12 text-center shadow-xs">
            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">
              <FiPackage />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">No products available in this category.</h3>
            <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto leading-relaxed mb-6">
              There are currently no active products in <strong className="text-gray-800">{category.name}</strong>. Please check back soon or browse other categories.
            </p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-600 text-white font-bold rounded-xl text-xs hover:bg-emerald-700 transition-colors shadow-xs"
            >
              <FiShoppingBag />
              <span>Explore All Products</span>
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>

            {/* Server Pagination */}
            {pages > 1 && (
              <div className="flex justify-center items-center gap-2 mt-10">
                <button
                  disabled={page === 1}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold disabled:opacity-50 hover:bg-gray-100 transition-colors"
                >
                  Previous
                </button>
                <span className="text-xs font-bold text-gray-700 px-3">
                  Page {page} of {pages}
                </span>
                <button
                  disabled={page === pages}
                  onClick={() => setPage(p => Math.min(pages, p + 1))}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold disabled:opacity-50 hover:bg-gray-100 transition-colors"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}

      </div>
    </div>
  );
};

export default CategoryDetail;
