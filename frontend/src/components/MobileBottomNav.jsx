import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { FiHome, FiGrid, FiShoppingBag, FiShoppingCart, FiUser } from 'react-icons/fi';

const MobileBottomNav = () => {
  const { user } = useAuth();
  const { totalItemsCount } = useCart();

  return (
    <div className="fixed bottom-0 inset-x-0 bg-white border-t border-[#E7B0DE]/70 z-40 lg:hidden shadow-lg">
      <div className="grid grid-cols-5 h-14 max-w-md mx-auto">
        
        {/* 1. Home */}
        <NavLink
          to="/"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
              isActive ? 'text-[#FF5A0A]' : 'text-[#400849]/70 hover:text-[#400849]'
            }`
          }
        >
          <FiHome className="w-5 h-5" />
          <span>Home</span>
        </NavLink>

        {/* 2. Categories */}
        <NavLink
          to="/categories"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
              isActive ? 'text-[#FF5A0A]' : 'text-[#400849]/70 hover:text-[#400849]'
            }`
          }
        >
          <FiGrid className="w-5 h-5" />
          <span>Categories</span>
        </NavLink>

        {/* 3. My Orders (Current & Past Orders) */}
        <NavLink
          to="/orders"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
              isActive ? 'text-[#FF5A0A]' : 'text-[#400849]/70 hover:text-[#400849]'
            }`
          }
        >
          <FiShoppingBag className="w-5 h-5" />
          <span>Orders</span>
        </NavLink>

        {/* 4. Cart Page with Live Badge */}
        <NavLink
          to="/cart"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors relative ${
              isActive ? 'text-[#FF5A0A]' : 'text-[#400849]/70 hover:text-[#400849]'
            }`
          }
        >
          <div className="relative">
            <FiShoppingCart className="w-5 h-5" />
            {totalItemsCount > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-[#FF5A0A] text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                {totalItemsCount}
              </span>
            )}
          </div>
          <span>Cart ({totalItemsCount})</span>
        </NavLink>

        {/* 5. Account / Login */}
        <NavLink
          to={user ? '/account' : '/login'}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
              isActive ? 'text-[#FF5A0A]' : 'text-[#400849]/70 hover:text-[#400849]'
            }`
          }
        >
          <FiUser className="w-5 h-5" />
          <span>{user ? 'Account' : 'Login'}</span>
        </NavLink>

      </div>
    </div>
  );
};

export default MobileBottomNav;