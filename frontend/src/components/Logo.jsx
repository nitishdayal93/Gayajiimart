import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Authentic Brand Logo for Gaya Jii Mart
 * Features the official farmer mascot holding fresh produce basket + brand typography.
 */
export default function Logo({
  variant = 'light', // 'light' (for light/orchid backgrounds) or 'dark' (for deep eggplant backgrounds)
  size = 'md',       // 'sm', 'md', 'lg', 'xl'
  showTagline = true,
  showText = true,
  to = '/',
  className = ''
}) {
  const isDark = variant === 'dark';

  const iconSizes = {
    sm: 'w-8 h-8 sm:w-9 sm:h-9',
    md: 'w-10 h-10 sm:w-12 sm:h-12',
    lg: 'w-14 h-14 sm:w-16 sm:h-16',
    xl: 'w-20 h-20 sm:w-24 sm:h-24'
  };

  const titleSizes = {
    sm: 'text-base',
    md: 'text-lg sm:text-xl',
    lg: 'text-xl sm:text-2xl',
    xl: 'text-2xl sm:text-3xl'
  };

  const taglineSizes = {
    sm: 'text-[9px]',
    md: 'text-[10px] sm:text-[11px]',
    lg: 'text-xs',
    xl: 'text-sm'
  };

  const content = (
    <div className={`inline-flex items-center gap-2.5 sm:gap-3 select-none ${className}`}>
      {/* Official Mascot Logo Emblem */}
      <div className={`${iconSizes[size]} relative flex items-center justify-center shrink-0`}>
        <img
          src="/logo.png"
          alt="Gaya Jii Mart Official Logo"
          className="w-full h-full object-contain rounded-full shadow-xs hover:scale-105 transition-transform"
          loading="eager"
        />
      </div>

      {/* Brand Typography */}
      {showText && (
        <div className="flex items-center gap-1.5 leading-none">
          <span
            className={`font-black tracking-tight ${titleSizes[size]} ${
              isDark ? 'text-white' : 'text-[#400849]'
            }`}
          >
            Gaya Jii
          </span>
          <span className="px-1.5 py-0.5 rounded-md bg-[#FF5A0A] text-white font-black text-[10px] sm:text-xs tracking-wider uppercase shadow-2xs">
            MART
          </span>
        </div>
      )}
    </div>
  );

  if (!to) return content;

  return (
    <Link to={to} className="group inline-flex focus:outline-none">
      {content}
    </Link>
  );
}
