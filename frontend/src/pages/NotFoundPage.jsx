import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { FiAlertTriangle, FiHome, FiShoppingBag, FiSearch } from 'react-icons/fi';

export default function NotFoundPage() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16 bg-gray-50/50">
      <SEO title="404 — Page Not Found | Gaya Jii Mart" noindex={true} />
      
      <div className="max-w-md w-full text-center bg-white p-8 sm:p-10 rounded-3xl border border-gray-200 shadow-xl space-y-6">
        <div className="w-20 h-20 mx-auto bg-amber-100 text-amber-600 rounded-full flex items-center justify-center text-4xl shadow-inner">
          <FiAlertTriangle />
        </div>
        
        <div className="space-y-2">
          <span className="text-xs font-black uppercase tracking-widest text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            Error 404
          </span>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight">
            Page Not Found
          </h1>
          <p className="text-sm text-gray-600 leading-relaxed">
            Oops! The page you are looking for might have been removed, had its name changed, or is temporarily unavailable.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link
            to="/"
            className="flex-1 py-3 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 text-sm"
          >
            <FiHome className="w-4 h-4" />
            <span>Go to Home</span>
          </Link>
          
          <Link
            to="/shop"
            className="flex-1 py-3 px-4 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold rounded-xl transition-all flex items-center justify-center gap-2 text-sm border border-gray-300"
          >
            <FiShoppingBag className="w-4 h-4 text-emerald-600" />
            <span>Browse Shop</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
