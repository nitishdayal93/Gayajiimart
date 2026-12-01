import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Logo from './Logo';
import { FiMail, FiPhone, FiMapPin, FiFacebook, FiInstagram, FiTwitter, FiYoutube, FiShield, FiTruck, FiRefreshCw } from 'react-icons/fi';
import api from '../services/api';

const Footer = () => {
  const [socialLinks, setSocialLinks] = useState({
    facebook: '',
    instagram: '',
    twitter: '',
    youtube: ''
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await api.get('/settings/public');
        if (res.data?.success && res.data?.data?.socialLinks) {
          setSocialLinks(res.data.data.socialLinks);
        }
      } catch (error) {
        console.error('Error fetching public settings for footer:', error);
      }
    };
    fetchSettings();
  }, []);

  return (
    <footer className="bg-[#400849] text-white pt-12 sm:pt-16 pb-12 border-t border-[#400849]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Top Trust Badges Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pb-12 mb-12 border-b border-white/10">
          <div className="flex items-center gap-4 bg-white/5 p-4 rounded-2xl border border-[#E7B0DE]/20 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-[#FF5A0A]/20 text-[#FF5A0A] flex items-center justify-center text-xl shrink-0">
              <FiTruck />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-white">Express 2-Hr Delivery</h4>
              <p className="text-[11px] text-[#E7B0DE] mt-0.5">Across Gaya, Bodh Gaya & Manpur</p>
            </div>
          </div>

          <div className="flex items-center gap-4 bg-white/5 p-4 rounded-2xl border border-[#E7B0DE]/20 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-[#FF5A0A]/20 text-[#FF5A0A] flex items-center justify-center text-xl shrink-0">
              <FiShield />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-white">100% Quality Assurance</h4>
              <p className="text-[11px] text-[#E7B0DE] mt-0.5">Sourced fresh directly from local partners</p>
            </div>
          </div>

          <div className="flex items-center gap-4 bg-white/5 p-4 rounded-2xl border border-[#E7B0DE]/20 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-[#FF5A0A]/20 text-[#FF5A0A] flex items-center justify-center text-xl shrink-0">
              <FiRefreshCw />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-white">Cash on Delivery</h4>
              <p className="text-[11px] text-[#E7B0DE] mt-0.5">Pay safely after verifying your items</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-10 pb-10 sm:pb-12 border-b border-white/10">
          
          {/* Brand Info */}
          <div className="sm:col-span-2 space-y-3.5">
            <Logo variant="dark" size="md" />

            <p className="text-xs text-[#E7B0DE] leading-relaxed max-w-sm mt-2">
              Your trusted local marketplace delivering daily groceries, Ramna Tilkut, fresh vegetables, dairy, and household essentials directly to your doorstep in Gaya, Bihar.
            </p>

            {/* Social Links */}
            <div className="flex items-center gap-2 pt-1">
              {socialLinks.facebook && (
                <a href={socialLinks.facebook} target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-xl bg-white/10 hover:bg-[#FF5A0A] text-white flex items-center justify-center transition-colors shadow-2xs" aria-label="Facebook">
                  <FiFacebook className="w-4 h-4" />
                </a>
              )}
              {socialLinks.instagram && (
                <a href={socialLinks.instagram} target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-xl bg-white/10 hover:bg-[#FF5A0A] text-white flex items-center justify-center transition-colors shadow-2xs" aria-label="Instagram">
                  <FiInstagram className="w-4 h-4" />
                </a>
              )}
              {socialLinks.twitter && (
                <a href={socialLinks.twitter} target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-xl bg-white/10 hover:bg-[#FF5A0A] text-white flex items-center justify-center transition-colors shadow-2xs" aria-label="Twitter">
                  <FiTwitter className="w-4 h-4" />
                </a>
              )}
              {socialLinks.youtube && (
                <a href={socialLinks.youtube} target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-xl bg-white/10 hover:bg-[#FF5A0A] text-white flex items-center justify-center transition-colors shadow-2xs" aria-label="YouTube">
                  <FiYoutube className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-white uppercase tracking-wider">Quick Navigation</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/" className="text-[#E7B0DE] hover:text-[#FF5A0A] transition-colors py-0.5 inline-block">Home</Link>
              </li>
              <li>
                <Link to="/shop" className="text-[#E7B0DE] hover:text-[#FF5A0A] transition-colors py-0.5 inline-block">Shop Catalog</Link>
              </li>
              <li>
                <Link to="/categories" className="text-[#E7B0DE] hover:text-[#FF5A0A] transition-colors py-0.5 inline-block">All Categories</Link>
              </li>
              <li>
                <Link to="/about" className="text-[#E7B0DE] hover:text-[#FF5A0A] transition-colors py-0.5 inline-block">About Us</Link>
              </li>
              <li>
                <Link to="/contact" className="text-[#E7B0DE] hover:text-[#FF5A0A] transition-colors py-0.5 inline-block">Contact Support</Link>
              </li>
            </ul>
          </div>

          {/* Customer Support */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-white uppercase tracking-wider">Customer Care</h4>
            <ul className="space-y-2.5 text-xs text-[#E7B0DE]">
              <li className="flex items-center gap-2">
                <FiPhone className="text-[#FF5A0A] shrink-0" />
                <span>+91 98765 43210</span>
              </li>
              <li className="flex items-center gap-2">
                <FiMail className="text-[#FF5A0A] shrink-0" />
                <span className="truncate">support@gayajiimart.com</span>
              </li>
              <li className="flex items-start gap-2">
                <FiMapPin className="text-[#FF5A0A] shrink-0 mt-0.5" />
                <span>Tower Chowk & Main Road, Gaya, Bihar - 823001</span>
              </li>
            </ul>
          </div>

          {/* Delivery Areas */}
          <div className="space-y-3 sm:col-span-2 lg:col-span-1">
            <h4 className="text-xs font-black text-white uppercase tracking-wider">Served PIN Codes</h4>
            <div className="bg-white/5 p-3.5 rounded-xl border border-[#E7B0DE]/20 text-xs text-[#E7B0DE] space-y-1.5">
              <p className="font-bold text-[#FF5A0A]">Gaya Local Service Areas</p>
              <p className="text-[11px] text-[#E7B0DE]/80 leading-relaxed">
                823001 (Ramna), 823002 (Chowk), 823003 (Bodh Gaya), 823004 (Manpur), 823005 (AP Colony)
              </p>
            </div>
          </div>

        </div>

        {/* Bottom Copyright */}
        <div className="pt-6 sm:pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-[#E7B0DE]/60 gap-3 text-center sm:text-left">
          <p>© 2026 Gaya Jii Mart. All rights reserved.</p>
          <div className="flex flex-wrap justify-center gap-4 text-[11px]">
            <span className="hover:text-[#FF5A0A] transition-colors cursor-pointer">Privacy Policy</span>
            <span className="hover:text-[#FF5A0A] transition-colors cursor-pointer">Terms of Service</span>
            <span className="hover:text-[#FF5A0A] transition-colors cursor-pointer">Refund Policy</span>
          </div>
        </div>

      </div>
    </footer>
  );
};

export default Footer;