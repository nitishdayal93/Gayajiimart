import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { FiCheck, FiHeart, FiMapPin, FiTruck } from 'react-icons/fi';

const About = () => {
  return (
    <div className="py-12 md:py-16 bg-white">
      <SEO
        title="About Us"
        description="Learn about Gaya Jii Mart — Gaya's premier local online marketplace empowering vendors and delivering fresh essentials."
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100/80 px-3.5 py-1 rounded-full border border-emerald-200">
            About Gaya Jii Mart
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-3 tracking-tight">
            Gaya Ka Apna Dedicated Marketplace
          </h1>
          <p className="text-gray-500 text-xs sm:text-sm mt-2 leading-relaxed">
            Connecting local Gaya sellers with households to deliver groceries, fresh produce, Ramna Tilkut, and everyday items seamlessly.
          </p>
        </div>

        {/* Mission Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200 text-center shadow-2xs hover:shadow-md transition-all">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-4 text-xl font-bold border border-emerald-200">
              <FiHeart />
            </div>
            <h3 className="font-bold text-gray-900 text-base mb-2">Local First</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Empowering local Gaya vendors, merchants, and farmers with an online storefront.
            </p>
          </div>

          <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200 text-center shadow-2xs hover:shadow-md transition-all">
            <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-4 text-xl font-bold border border-amber-200">
              <FiTruck />
            </div>
            <h3 className="font-bold text-gray-900 text-base mb-2">Fast Express Delivery</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Superfast local logistics guaranteeing 2-hour deliveries to every neighborhood in Gaya.
            </p>
          </div>

          <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200 text-center shadow-2xs hover:shadow-md transition-all">
            <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mx-auto mb-4 text-xl font-bold border border-blue-200">
              <FiMapPin />
            </div>
            <h3 className="font-bold text-gray-900 text-base mb-2">Gaya Commitment</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Tailored specifically to the needs, preferences, and tastes of residents in Gaya, Bihar.
            </p>
          </div>
        </div>

        {/* Core Values Banner */}
        <div className="bg-emerald-900 text-white rounded-3xl p-8 sm:p-12 relative overflow-hidden border border-emerald-800 shadow-md">
          <div className="max-w-2xl space-y-4">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Our Promise to You</h2>
            <ul className="space-y-3 text-xs sm:text-sm text-emerald-100 font-medium">
              <li className="flex items-center gap-3">
                <span className="w-5 h-5 rounded-full bg-amber-400 text-gray-900 flex items-center justify-center text-xs font-bold shrink-0"><FiCheck /></span>
                <span>Uncompromised product freshness & quality inspection on every order.</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="w-5 h-5 rounded-full bg-amber-400 text-gray-900 flex items-center justify-center text-xs font-bold shrink-0"><FiCheck /></span>
                <span>Honest, transparent local pricing without hidden surge charges.</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="w-5 h-5 rounded-full bg-amber-400 text-gray-900 flex items-center justify-center text-xs font-bold shrink-0"><FiCheck /></span>
                <span>Responsive local customer care team ready to assist.</span>
              </li>
            </ul>
            <div className="pt-4">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-6 py-3 bg-amber-500 hover:bg-amber-400 text-gray-950 font-bold rounded-xl text-xs sm:text-sm transition-all shadow-md"
              >
                Start Shopping Now
              </Link>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default About;
