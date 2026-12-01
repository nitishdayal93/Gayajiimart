import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import ProductCard from '../components/ProductCard';
import HomeProductSection from '../components/HomeProductSection';
import WhyUs from '../components/WhyUs';
import api from '../services/api';
import {
  FiArrowRight,
  FiShield,
  FiTruck,
  FiClock,
  FiShoppingBag,
  FiAward,
  FiStar,
  FiCheckCircle,
  FiGrid,
  FiTag,
  FiMapPin,
  FiHeart,
  FiZap
} from 'react-icons/fi';

const Home = () => {
  const [categories, setCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [veggieProducts, setVeggieProducts] = useState([]);
  const [fruitProducts, setFruitProducts] = useState([]);
  const [dairyProducts, setDairyProducts] = useState([]);
  const [groceryProducts, setGroceryProducts] = useState([]);
  const [electricalProducts, setElectricalProducts] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const fetchHomeData = async () => {
      try {
        setLoading(true);
        const [
          catRes,
          featuredRes,
          veggieRes,
          fruitRes,
          dairyRes,
          groceryRes,
          elecRes,
          newRes
        ] = await Promise.all([
          api.get('/categories').catch(() => ({ data: { data: [] } })),
          api.get('/products?isFeatured=true&limit=8').catch(() => ({ data: { products: [] } })),
          api.get('/products?category=fresh-vegetables&limit=8').catch(() => ({ data: { products: [] } })),
          api.get('/products?category=fresh-fruits&limit=8').catch(() => ({ data: { products: [] } })),
          api.get('/products?category=dairy-and-authentic-sweets&limit=8').catch(() => ({ data: { products: [] } })),
          api.get('/products?category=organic-groceries&limit=8').catch(() => ({ data: { products: [] } })),
          api.get('/products?category=electrical-items&limit=8').catch(() => ({ data: { products: [] } })),
          api.get('/products?sort=newest&limit=8').catch(() => ({ data: { products: [] } }))
        ]);

        if (isMounted) {
          const fetchedCats = catRes.data.data || catRes.data.categories || [];
          setCategories(fetchedCats.filter((c) => !c.parentCategory));
          setFeaturedProducts(featuredRes.data.products || []);
          setVeggieProducts(veggieRes.data.products || []);
          setFruitProducts(fruitRes.data.products || []);
          setDairyProducts(dairyRes.data.products || []);
          setGroceryProducts(groceryRes.data.products || []);
          setElectricalProducts(elecRes.data.products || []);
          setNewArrivals(newRes.data.products || []);
        }
      } catch (err) {
        console.error('Home data load error:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchHomeData();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="space-y-10 sm:space-y-14 pb-20 lg:pb-16 bg-gray-50/50">
      <SEO
        title="Gaya Jii Mart - Pure, Fresh & Natural Delivered at Your Doorstep"
        description="Shop 100% farm-fresh vegetables, fruits, famous Ramna Tilkut, dairy sweets, groceries and electrical essentials online at Gaya Jii Mart with express 2-hour delivery across Gaya, Bihar."
      />

      {/* Schema.org Organization & WebSite JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "GroceryStore",
                "@id": "https://gayajiimart.com/#organization",
                "name": "Gaya Jii Mart",
                "url": "https://gayajiimart.com",
                "description": "Gaya's premier online grocery and everyday marketplace with fast express delivery in Gaya, Bihar.",
                "telephone": "+91-9128000000",
                "address": {
                  "@type": "PostalAddress",
                  "streetAddress": "GB Road",
                  "addressLocality": "Gaya",
                  "addressRegion": "Bihar",
                  "postalCode": "823001",
                  "addressCountry": "IN"
                },
                "priceRange": "₹"
              },
              {
                "@type": "WebSite",
                "@id": "https://gayajiimart.com/#website",
                "url": "https://gayajiimart.com",
                "name": "Gaya Jii Mart",
                "publisher": {
                  "@id": "https://gayajiimart.com/#organization"
                },
                "potentialAction": {
                  "@type": "SearchAction",
                  "target": "https://gayajiimart.com/shop?search={search_term_string}",
                  "query-input": "required name=search_term_string"
                }
              }
            ]
          })
        }}
      />

      {/* 100% Full-Width Fixed Hero Banner Section (Deep Eggplant Violet Palette with Natural Produce) */}
      <section className="w-full relative overflow-hidden bg-gradient-to-r from-[#2B0532] via-[#400849] to-[#1E0323] text-white border-b border-[#E7B0DE]/20 shadow-sm">
        
        {/* Full-bleed background visual: Fresh Fruits & Vegetables arrangement on right */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {/* Ambient lighting glows: Soft orchid + warm natural sunlight to make produce shine */}
          <div className="absolute top-0 right-0 w-full sm:w-3/4 h-full bg-[radial-gradient(ellipse_at_top_right,rgba(231,176,222,0.22),transparent_70%)]"></div>
          <div className="absolute bottom-0 right-0 w-3/4 h-3/4 bg-[radial-gradient(ellipse_at_bottom_right,rgba(255,140,50,0.14),transparent_65%)]"></div>

          {/* High-res fresh fruit & vegetable composition aligned to right */}
          <img
            src="https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=1800&q=85"
            alt="Pure, Fresh and Natural fruits and vegetables in Gaya"
            className="w-full h-full object-cover object-right sm:object-[center_right] opacity-85 sm:opacity-95 filter saturate-120 contrast-105"
          />

          {/* Seamless gradient fade from left to right matching the Deep Eggplant Violet brand */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#2B0532] via-[#400849]/95 to-transparent sm:via-[#400849]/85 sm:w-3/5"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#1E0323]/75 via-transparent to-transparent"></div>
        </div>

        {/* Inner Content Constrained for Elegant Reading */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 lg:py-20 relative z-10 flex items-center min-h-[340px] sm:min-h-[420px] lg:min-h-[460px]">
          <div className="max-w-2xl sm:max-w-3xl lg:max-w-4xl space-y-4 sm:space-y-5">
            
            {/* Express Mandi Tag */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#2E0535]/85 border border-[#CA94D3]/35 text-[11px] sm:text-xs font-bold text-[#E7B0DE] backdrop-blur-xs shadow-xs">
              <span className="w-2 h-2 rounded-full bg-[#FF5A0A] animate-pulse"></span>
              <span className="tracking-wide">DIRECT FROM MANDI • 2-HOUR EXPRESS DELIVERY IN GAYA</span>
            </div>

            {/* Main Title matching Brand Palette */}
            <h1 className="text-3xl sm:text-4xl md:text-[46px] lg:text-[54px] font-extrabold tracking-tight leading-[1.14] text-white">
              <span className="block drop-shadow-xs">Pure, Fresh and Natural</span>
              <span className="relative inline-block mt-1 sm:mt-2 px-3 sm:px-4 py-0.5 sm:py-1 whitespace-normal sm:whitespace-nowrap">
                {/* Organic Paint Brush Stroke SVG Background in Deep Violet Tone */}
                <svg
                  className="absolute -inset-x-3 sm:-inset-x-6 -inset-y-1 sm:-inset-y-1.5 w-[calc(100%+24px)] sm:w-[calc(100%+48px)] h-[calc(100%+8px)] sm:h-[calc(100%+12px)] -z-10 pointer-events-none drop-shadow-xs"
                  viewBox="0 0 650 80"
                  preserveAspectRatio="none"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* Base Textured Brush Body */}
                  <path
                    d="M16,22 C42,15 105,18 195,16 C310,14 435,17 530,15 C580,14 612,18 628,24 C638,28 644,34 642,42 C637,51 620,57 590,62 C530,71 435,68 310,70 C185,72 90,69 40,72 C22,73 12,67 7,59 C1,50 3,40 7,32 C11,26 12,22 16,22 Z"
                    fill="#5C0E68"
                    fillOpacity="0.96"
                  />
                  {/* Top Edge Bristle Streak */}
                  <path
                    d="M26,17 C130,11 280,13 430,12 C530,11 595,15 622,20 C598,18 475,15 365,15 C250,16 125,14 36,20 Z"
                    fill="#7D198E"
                    fillOpacity="0.75"
                  />
                  {/* Feathered Right Bristle Streaks (extending naturally) */}
                  <path
                    d="M618,26 C632,28 644,32 649,36 C640,38 626,35 614,32 Z"
                    fill="#6A1478"
                  />
                  <path
                    d="M610,40 C626,42 638,46 645,50 C635,50 622,47 608,44 Z"
                    fill="#520B5E"
                  />
                  <path
                    d="M624,34 C636,36 646,40 650,44 C642,44 632,41 620,38 Z"
                    fill="#761786"
                    fillOpacity="0.8"
                  />
                  {/* Left Edge Bristle Entry */}
                  <path
                    d="M12,28 C6,32 2,39 3,47 C8,43 10,36 14,31 Z"
                    fill="#43074D"
                    fillOpacity="0.8"
                  />
                  <path
                    d="M18,22 C11,26 8,32 9,38 C12,34 14,28 19,25 Z"
                    fill="#651173"
                    fillOpacity="0.7"
                  />
                </svg>

                <span className="relative z-10 text-[#FFF5FD] drop-shadow-xs">
                  delivered at your Doorstep.
                </span>
              </span>
            </h1>

            {/* Subtitle */}
            <p className="text-xs sm:text-sm lg:text-base text-[#F1DCED]/95 font-medium leading-relaxed max-w-xl">
              Farm-fresh vegetables, seasonal fruits, organic groceries, and famous Gaya Ramna Tilkut & sweets delivered in 2 hours.
            </p>

            {/* Action Buttons matching Signal Orange Brand */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to="/shop"
                className="px-7 py-3.5 bg-[#FF5A0A] hover:bg-[#E64800] text-white font-bold rounded-full shadow-lg shadow-[#FF5A0A]/35 transition-all flex items-center gap-2 text-xs sm:text-sm active:scale-95 border border-white/20 group cursor-pointer"
              >
                <FiShoppingBag className="w-4 h-4 text-white" />
                <span>Explore Shop</span>
                <FiArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>

              <div className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-black/30 border border-white/15 text-xs font-bold text-white/95 backdrop-blur-xs shadow-xs">
                <span className="w-2 h-2 rounded-full bg-[#86EFAC] animate-pulse"></span>
                <span>100+ Fresh & Natural Products</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Shop By Category Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <FiGrid className="text-[#FF5A0A] w-5 h-5" />
            <h2 className="text-lg sm:text-xl font-black text-[#400849] uppercase tracking-wide">
              Shop by Category
            </h2>
          </div>
          <Link
            to="/categories"
            className="text-xs font-bold text-[#FF5A0A] hover:underline flex items-center gap-1"
          >
            <span>View All</span>
            <FiArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {loading && categories.length === 0 ? (
            [...Array(5)].map((_, i) => (
              <div
                key={i}
                className="bg-white/80 rounded-2xl border border-[#E7B0DE]/50 p-3.5 flex flex-col items-center animate-pulse"
              >
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#F1DCED] mb-2.5"></div>
                <div className="w-24 h-3.5 bg-[#F1DCED] rounded-md"></div>
                <div className="w-14 h-2.5 bg-[#F8EEF6] rounded-md mt-1.5"></div>
              </div>
            ))
          ) : (
            categories.map((cat) => (
              <Link
                key={cat._id}
                to={`/category/${cat.slug}`}
                className="bg-white rounded-2xl border border-[#E7B0DE]/70 p-3.5 flex flex-col items-center text-center hover:border-[#FF5A0A] hover:shadow-md transition-all group active:scale-95"
              >
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-[#F8EEF6] flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
                  {cat.image ? (
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <span className="text-xl font-black text-[#400849]">
                      {cat.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <h3 className="text-xs sm:text-sm font-bold text-[#400849] group-hover:text-[#FF5A0A] line-clamp-1 leading-snug">
                  {cat.name}
                </h3>
                <span className="text-[10px] text-[#400849]/60 font-semibold mt-0.5">Explore →</span>
              </Link>
            ))
          )}
        </div>
      </section>

      {/* Featured Products Group */}
      <HomeProductSection
        title="Featured in Gaya"
        subtitle="Handpicked essentials ordered most by Gaya households"
        viewAllLink="/shop"
        products={featuredProducts}
        loading={loading}
        icon={<FiAward className="w-4 h-4 text-[#FF5A0A]" />}
      />

      {/* Dairy & Authentic Sweets Section (Gaya Heritage Special) */}
      {dairyProducts.length > 0 && (
        <HomeProductSection
          title="Dairy & Authentic Gaya Sweets"
          subtitle="World-famous Ramna Tilkut, Vishnupad Kesar Peda, Silao Khaja & Desi Ghee"
          viewAllLink="/category/dairy-and-authentic-sweets"
          products={dairyProducts}
          loading={loading}
          icon={<FiStar className="w-4 h-4 text-[#FF5A0A]" />}
        />
      )}

      {/* Fresh Vegetables Section */}
      {veggieProducts.length > 0 && (
        <HomeProductSection
          title="Farm-Fresh Vegetables"
          subtitle="Directly sourced from local Mandi farmers around Gaya"
          viewAllLink="/category/fresh-vegetables"
          products={veggieProducts}
          loading={loading}
          icon={<FiCheckCircle className="w-4 h-4 text-[#FF5A0A]" />}
        />
      )}

      {/* Fresh Fruits Section */}
      {fruitProducts.length > 0 && (
        <HomeProductSection
          title="Seasonal Fresh Fruits"
          subtitle="Sweet Shimla apples, Robusta bananas, Nagpur oranges & fresh grapes"
          viewAllLink="/category/fresh-fruits"
          products={fruitProducts}
          loading={loading}
          icon={<FiShoppingBag className="w-4 h-4 text-[#FF5A0A]" />}
        />
      )}

      {/* Organic Groceries Section */}
      {groceryProducts.length > 0 && (
        <HomeProductSection
          title="Organic Groceries & Pantry Essentials"
          subtitle="MP Sharbati Chakki Atta, Unpolished Arhar Dal, Basmati Rice & Kachi Ghani Oil"
          viewAllLink="/category/organic-groceries"
          products={groceryProducts}
          loading={loading}
          icon={<FiShoppingBag className="w-4 h-4 text-[#FF5A0A]" />}
        />
      )}

      {/* Electrical & Home Essentials Section */}
      {electricalProducts.length > 0 && (
        <HomeProductSection
          title="Electrical Items & Home Accessories"
          subtitle="Philips LED bulbs, Havells extension boards, Syska lights & switches"
          viewAllLink="/category/electrical-items"
          products={electricalProducts}
          loading={loading}
          icon={<FiZap className="w-4 h-4 text-[#FF5A0A]" />}
        />
      )}

      {/* New Arrivals Section */}
      {newArrivals.length > 0 && (
        <HomeProductSection
          title="New Arrivals in Store"
          subtitle="Latest products added to our Gaya inventory"
          viewAllLink="/shop?sort=newest"
          products={newArrivals}
          loading={loading}
          icon={<FiClock className="w-4 h-4 text-[#FF5A0A]" />}
        />
      )}

      {/* Why Shop With Us Trust Component */}
      <WhyUs />

      {/* Gaya City Delivery Coverage Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-[#400849] via-[#35073D] to-[#25042B] text-white rounded-3xl p-6 sm:p-8 border border-[#E7B0DE]/30 shadow-lg flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white font-bold text-xs border border-white/15">
              <FiMapPin className="text-[#FF5A0A]" />
              <span>Express Delivery Across All Major Areas in Gaya</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tight">
              Delivering to AP Colony, Chand Chaura, Rampur, GB Road & Bodh Gaya
            </h3>
            <p className="text-xs sm:text-sm text-[#E7B0DE] font-medium leading-relaxed">
              Order daily fresh groceries, dairy, authentic sweets & essentials. Enjoy 2-hour doorstep delivery with easy Cash on Delivery & UPI payments.
            </p>
          </div>
          <Link
            to="/shop"
            className="px-7 py-3.5 bg-[#FF5A0A] hover:bg-[#E04D05] text-white font-black rounded-2xl shadow-xl transition-all shrink-0 active:scale-95 text-xs sm:text-sm flex items-center gap-2"
          >
            <span>Start Shopping Now</span>
            <FiArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

    </div>
  );
};

export default Home;
