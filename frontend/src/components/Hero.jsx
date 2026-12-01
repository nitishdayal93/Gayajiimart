import { Link } from 'react-router-dom';
import {
  FiArrowRight,
  FiCheckCircle,
  FiTruck,
  FiShield,
  FiShoppingBag,
  FiAward,
  FiClock,
  FiHeart
} from 'react-icons/fi';

const Hero = () => {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#E7B0DE] via-[#E2A4D8] to-[#D895CD] text-[#400849] py-8 sm:py-12 lg:py-16 border-b border-[#D895CD]">
      {/* Subtle modern geometric texture */}
      <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#400849_1.5px,transparent_1.5px)] [background-size:24px_24px] pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Hero Text Content */}
          <div className="lg:col-span-7 space-y-4 sm:space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/80 border border-[#400849]/20 text-xs text-[#400849] font-bold shadow-xs backdrop-blur-xs">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF5A0A] animate-pulse"></span>
              <span className="tracking-wide">DELIVERING ACROSS GAYA • 2-HOUR EXPRESS SERVICE</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.08] text-[#400849] uppercase">
              Gaya Ka Apna <br className="hidden sm:inline" />
              <span className="text-[#FF5A0A] drop-shadow-xs">Online Mart</span>
            </h1>

            <p className="text-sm sm:text-base text-[#400849]/90 max-w-xl font-medium leading-relaxed mx-auto lg:mx-0">
              Farm-fresh vegetables, daily atta, dal, cooking essentials, and Gaya's authentic Ramna Tilkut delivered straight to your door in 2 hours!
            </p>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 pt-2">
              <Link
                to="/shop"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-[#FF5A0A] hover:bg-[#E04D05] text-white font-black rounded-xl shadow-lg transition-all text-sm tracking-wide active:scale-95"
              >
                <span>SHOP EVERYDAY ESSENTIALS</span>
                <FiArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/categories"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-[#400849] hover:bg-[#2A0530] text-white font-bold rounded-xl shadow-md transition-all text-sm tracking-wide active:scale-95"
              >
                <span>Browse Departments</span>
              </Link>
            </div>

            {/* Quick Highlights Strip */}
            <div className="pt-6 border-t border-[#400849]/20 grid grid-cols-3 gap-2 sm:gap-4 text-xs text-[#400849]">
              <div className="flex items-center gap-2 justify-center lg:justify-start">
                <FiTruck className="text-[#FF5A0A] w-5 h-5 shrink-0" />
                <span className="font-extrabold text-[11px] sm:text-xs">2-Hr Delivery</span>
              </div>
              <div className="flex items-center gap-2 justify-center lg:justify-start">
                <FiCheckCircle className="text-[#FF5A0A] w-5 h-5 shrink-0" />
                <span className="font-extrabold text-[11px] sm:text-xs">100% Fresh</span>
              </div>
              <div className="flex items-center gap-2 justify-center lg:justify-start">
                <FiShield className="text-[#FF5A0A] w-5 h-5 shrink-0" />
                <span className="font-extrabold text-[11px] sm:text-xs">Cash on Delivery</span>
              </div>
            </div>
          </div>

          {/* Right Hero Visual Feature Tiles */}
          <div className="lg:col-span-5 relative">
            <div className="bg-[#400849] p-5 sm:p-7 rounded-3xl border border-[#400849] shadow-2xl space-y-4 text-white">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <span className="text-xs font-black text-[#E7B0DE] uppercase tracking-wider">Today's Specialties</span>
                <span className="text-[10px] font-black text-white bg-[#FF5A0A] px-2.5 py-0.5 rounded-full shadow-2xs">
                  DIRECT FROM MANDI
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Link
                  to="/category/fresh-vegetables"
                  className="bg-white/10 hover:bg-white/15 p-3.5 rounded-2xl border border-white/10 transition-all text-left group"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#E7B0DE] text-[#400849] flex items-center justify-center font-bold text-sm mb-2 group-hover:scale-105 transition-transform">
                    <FiCheckCircle className="w-5 h-5 text-[#400849]" />
                  </div>
                  <h3 className="font-bold text-white text-xs sm:text-sm leading-tight">Fresh Vegetables</h3>
                  <p className="text-[10px] text-[#E7B0DE] mt-0.5">Potatoes, tomatoes & greens</p>
                </Link>

                <Link
                  to="/category/organic-groceries"
                  className="bg-white/10 hover:bg-white/15 p-3.5 rounded-2xl border border-white/10 transition-all text-left group"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#FF5A0A] text-white flex items-center justify-center font-bold text-sm mb-2 group-hover:scale-105 transition-transform">
                    <FiShoppingBag className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="font-bold text-white text-xs sm:text-sm leading-tight">Daily Pantry</h3>
                  <p className="text-[10px] text-[#E7B0DE] mt-0.5">Atta, Basmati rice & dal</p>
                </Link>

                <Link
                  to="/category/dairy-and-authentic-sweets"
                  className="bg-white/10 hover:bg-white/15 p-3.5 rounded-2xl border border-white/10 transition-all text-left group"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#E7B0DE] text-[#400849] flex items-center justify-center font-bold text-sm mb-2 group-hover:scale-105 transition-transform">
                    <FiAward className="w-5 h-5 text-[#FF5A0A]" />
                  </div>
                  <h3 className="font-bold text-white text-xs sm:text-sm leading-tight">Ramna Tilkut</h3>
                  <p className="text-[10px] text-[#E7B0DE] mt-0.5">Authentic Gaya special</p>
                </Link>

                <Link
                  to="/category/dairy-and-authentic-sweets"
                  className="bg-white/10 hover:bg-white/15 p-3.5 rounded-2xl border border-white/10 transition-all text-left group"
                >
                  <div className="w-9 h-9 rounded-xl bg-white/20 text-[#E7B0DE] flex items-center justify-center font-bold text-sm mb-2 group-hover:scale-105 transition-transform">
                    <FiClock className="w-5 h-5 text-[#E7B0DE]" />
                  </div>
                  <h3 className="font-bold text-white text-xs sm:text-sm leading-tight">Milk & Bakery</h3>
                  <p className="text-[10px] text-[#E7B0DE] mt-0.5">Morning dairy staples</p>
                </Link>
              </div>

              {/* Local Priority Footer inside card */}
              <div className="bg-black/20 p-3 rounded-xl border border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FiHeart className="text-[#FF5A0A] w-4 h-4 shrink-0" />
                  <span className="text-[11px] font-bold text-white">Gaya Ka Bharosemand Mart</span>
                </div>
                <span className="text-[10px] font-black text-[#E7B0DE]">823001 - 823005</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};

export default Hero;