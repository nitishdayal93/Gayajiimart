import { Link } from 'react-router-dom';
import ProductCard from './ProductCard';
import { FiArrowRight } from 'react-icons/fi';

const HomeProductSection = ({ title, subtitle, viewAllLink, products = [], loading = false, icon }) => {
  if (!loading && products.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Section Header */}
      <div className="flex items-end justify-between mb-4 pb-2 border-b border-[#E7B0DE]/40">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-[#400849] flex items-center gap-2 tracking-tight uppercase">
            {icon && (
              <span className="w-7 h-7 rounded-lg bg-[#F8EEF6] text-[#FF5A0A] flex items-center justify-center text-sm border border-[#E7B0DE]">
                {icon}
              </span>
            )}
            <span>{title}</span>
          </h2>
          {subtitle && (
            <p className="text-xs text-[#400849]/70 mt-0.5 font-medium">{subtitle}</p>
          )}
        </div>

        {viewAllLink && (
          <Link
            to={viewAllLink}
            className="text-xs font-black text-[#FF5A0A] hover:text-[#E04D05] flex items-center gap-1 shrink-0 pb-0.5"
          >
            <span>See All</span>
            <FiArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {/* Loading Skeletons */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white/60 animate-pulse rounded-2xl h-64 border border-[#E7B0DE]/40"></div>
          ))}
        </div>
      ) : (
        /* Product Cards Grid */
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
};

export default HomeProductSection;