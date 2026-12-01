import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import MobileBottomNav from '../components/MobileBottomNav';
import SEO from '../components/SEO';
import StructuredData from '../components/StructuredData';
import CartDrawer from '../components/CartDrawer';

const MainLayout = () => {
  return (
    <div className="flex flex-col min-h-screen bg-gray-50 text-gray-900 overflow-x-clip w-full">
      <SEO />
      <StructuredData />
      <Navbar />
      <main className="flex-grow pb-20 lg:pb-0">
        <Outlet />
      </main>
      <Footer />
      <MobileBottomNav />
      <CartDrawer />
    </div>
  );
};

export default MainLayout;
