import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import AdminPageHeader from '../components/admin/AdminPageHeader';
import AdminStatCard from '../components/admin/AdminStatCard';
import AdminLoadingState from '../components/admin/AdminLoadingState';
import AdminErrorState from '../components/admin/AdminErrorState';
import AdminEmptyState from '../components/admin/AdminEmptyState';
import {
  FiShoppingBag,
  FiBox,
  FiUsers,
  FiDollarSign,
  FiAlertTriangle,
  FiPlus,
  FiArrowRight,
  FiClock,
  FiTruck,
  FiCheckCircle,
  FiCalendar
} from 'react-icons/fi';

const AdminDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [range, setRange] = useState('30days');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardStats();
  }, [range]);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get(`/admin/dashboard?range=${range}`);
      if (res.data.success) {
        setStats(res.data.stats);
        setRecentOrders(res.data.recentOrders || []);
        setLowStockProducts(res.data.lowStockProducts || []);
      } else {
        setError(res.data.message || 'Failed to load dashboard data');
      }
    } catch (err) {
      console.error('Fetch dashboard error:', err);
      setError('Unable to connect to server. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  // Time-based greeting helper
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  if (loading) {
    return <AdminLoadingState message="Fetching live store overview..." />;
  }

  if (error) {
    return (
      <AdminErrorState
        title="Unable to load dashboard data"
        message={error}
        onRetry={fetchDashboardStats}
      />
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* 1. Header with Greeting & Date Filter */}
      <AdminPageHeader
        title={`${getGreeting()}, ${user?.name?.split(' ')[0] || 'Admin'}`}
        description="Here's an overview of your store's live activity and performance."
      >
        <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-gray-200 shadow-2xs">
          <FiCalendar className="w-4 h-4 text-slate-500" />
          <span className="text-xs font-semibold text-slate-600">Range:</span>
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="text-xs font-bold text-slate-900 bg-transparent focus:outline-none cursor-pointer"
          >
            <option value="today">Today</option>
            <option value="7days">Last 7 Days</option>
            <option value="30days">Last 30 Days</option>
            <option value="thisMonth">This Month</option>
          </select>
        </div>
      </AdminPageHeader>

      {/* 2. Overview Stat Cards */}
      <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard
          label="Today's Orders"
          value={stats?.todayOrdersCount || 0}
          icon={FiBox}
          accent="blue"
          note="Orders placed today"
        />
        <AdminStatCard
          label="Today's Revenue"
          value={`₹${(stats?.todayRevenue || 0).toLocaleString('en-IN')}`}
          icon={FiDollarSign}
          accent="emerald"
          note={`Paid/Confirmed (${range})`}
        />
        <AdminStatCard
          label="Total Customers"
          value={stats?.totalCustomers || 0}
          icon={FiUsers}
          accent="slate"
          note="Registered shoppers"
        />
        <AdminStatCard
          label="Low Stock Items"
          value={stats?.lowStockCount || 0}
          icon={FiAlertTriangle}
          accent={stats?.lowStockCount > 0 ? 'rose' : 'emerald'}
          note="Items ≤ 5 units"
          onClick={() => navigate('/admin/products')}
        />
      </div>

      {/* 3. Orders Needing Attention Section */}
      <div className="bg-white rounded-3xl border border-gray-200 p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <FiClock className="text-amber-500" />
            <span>Orders Needing Attention</span>
          </h2>
          <Link to="/admin/orders" className="text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1">
            <span>View All</span>
            <FiArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Link
            to="/admin/orders?status=Pending"
            className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 hover:bg-amber-100/80 transition flex items-center justify-between"
          >
            <div>
              <p className="text-xs font-bold text-amber-900">Pending Orders</p>
              <p className="text-2xl font-extrabold text-amber-900 mt-1">{stats?.pendingOrdersCount || 0}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-200/80 text-amber-800 flex items-center justify-center font-bold text-lg">
              <FiClock />
            </div>
          </Link>

          <Link
            to="/admin/orders?status=Processing"
            className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80 hover:bg-blue-100/80 transition flex items-center justify-between"
          >
            <div>
              <p className="text-xs font-bold text-blue-900">Processing Orders</p>
              <p className="text-2xl font-extrabold text-blue-900 mt-1">{stats?.processingOrdersCount || 0}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-200/80 text-blue-800 flex items-center justify-center font-bold text-lg">
              <FiBox />
            </div>
          </Link>

          <Link
            to="/admin/orders?status=Out for Delivery"
            className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 hover:bg-emerald-100/80 transition flex items-center justify-between"
          >
            <div>
              <p className="text-xs font-bold text-emerald-900">Out for Delivery</p>
              <p className="text-2xl font-extrabold text-emerald-900 mt-1">{stats?.outForDeliveryOrdersCount || 0}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-200/80 text-emerald-800 flex items-center justify-center font-bold text-lg">
              <FiTruck />
            </div>
          </Link>
        </div>
      </div>

      {/* 4. Quick Actions */}
      <div className="bg-white rounded-3xl border border-gray-200 p-5 shadow-2xs space-y-3">
        <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link
            to="/admin/products"
            className="p-3 bg-slate-50 border border-slate-200 rounded-2xl hover:bg-slate-100 transition flex items-center gap-2.5"
          >
            <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center text-sm font-bold shrink-0">
              <FiPlus />
            </div>
            <span className="text-xs font-bold text-slate-900">Add Product</span>
          </Link>

          <Link
            to="/admin/categories/new"
            className="p-3 bg-slate-50 border border-slate-200 rounded-2xl hover:bg-slate-100 transition flex items-center gap-2.5"
          >
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center text-sm font-bold shrink-0">
              <FiPlus />
            </div>
            <span className="text-xs font-bold text-slate-900">Add Category</span>
          </Link>

          <Link
            to="/admin/orders"
            className="p-3 bg-slate-50 border border-slate-200 rounded-2xl hover:bg-slate-100 transition flex items-center gap-2.5"
          >
            <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center text-sm font-bold shrink-0">
              <FiBox />
            </div>
            <span className="text-xs font-bold text-slate-900">View Orders</span>
          </Link>

          <Link
            to="/admin/agents"
            className="p-3 bg-slate-50 border border-slate-200 rounded-2xl hover:bg-slate-100 transition flex items-center gap-2.5"
          >
            <div className="w-8 h-8 rounded-xl bg-amber-600 text-white flex items-center justify-center text-sm font-bold shrink-0">
              <FiTruck />
            </div>
            <span className="text-xs font-bold text-slate-900">Delivery Agents</span>
          </Link>
        </div>
      </div>

      {/* 5. Main 2-Column Section: Recent Orders & Low Stock Products */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Orders (2 Columns on Desktop) */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-gray-200 p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Recent Orders</h2>
              <p className="text-xs text-slate-500">Latest customer transactions</p>
            </div>
            <Link to="/admin/orders" className="text-xs font-bold text-emerald-700 hover:underline">
              View All Orders →
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <AdminEmptyState title="No orders yet" message="Customer orders will appear here as soon as they are placed." />
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 text-slate-500 uppercase font-bold bg-slate-50/70">
                      <th className="p-3">Order ID</th>
                      <th className="p-3">Customer</th>
                      <th className="p-3">Date</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {recentOrders.map((ord) => {
                      const statusStyle =
                        ord.orderStatus === 'Delivered'
                          ? 'bg-emerald-100 text-emerald-800'
                          : ord.orderStatus === 'Cancelled'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800';

                      return (
                        <tr key={ord._id} className="hover:bg-slate-50/60 transition">
                          <td className="p-3 font-mono font-bold text-slate-900">#{ord.orderId}</td>
                          <td className="p-3 font-semibold text-slate-800">
                            {ord.shippingAddress?.fullName || ord.user?.name || 'Customer'}
                          </td>
                          <td className="p-3 text-slate-500">{new Date(ord.createdAt).toLocaleDateString()}</td>
                          <td className="p-3">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${statusStyle}`}>
                              {ord.orderStatus}
                            </span>
                          </td>
                          <td className="p-3 font-extrabold text-slate-900">₹{ord.totalAmount}</td>
                          <td className="p-3 text-right">
                            <Link
                              to="/admin/orders"
                              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-bold transition"
                            >
                              View
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Compact Cards View */}
              <div className="md:hidden space-y-3">
                {recentOrders.map((ord) => (
                  <div key={ord._id} className="p-3.5 bg-slate-50/80 border border-gray-200 rounded-2xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-extrabold text-xs text-slate-900">#{ord.orderId}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        {ord.orderStatus}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">
                        {ord.shippingAddress?.fullName || ord.user?.name || 'Customer'}
                      </span>
                      <span className="font-extrabold text-slate-900">₹{ord.totalAmount}</span>
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t border-gray-200/60 text-[10px] text-slate-500">
                      <span>{new Date(ord.createdAt).toLocaleDateString()}</span>
                      <Link to="/admin/orders" className="font-bold text-emerald-700 hover:underline">
                        View Details →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Low Stock Products Widget (1 Column on Desktop) */}
        <div className="bg-white rounded-3xl border border-gray-200 p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Low Stock Alert</h2>
              <p className="text-xs text-slate-500">Products needing restock</p>
            </div>
            <Link to="/admin/products" className="text-xs font-bold text-slate-700 hover:underline">
              Products →
            </Link>
          </div>

          {lowStockProducts.length === 0 ? (
            <AdminEmptyState
              title="All products stocked"
              message="No products are currently below their low stock threshold."
            />
          ) : (
            <div className="space-y-3">
              {lowStockProducts.map((prod) => (
                <div key={prod._id} className="p-3 bg-slate-50 border border-gray-200 rounded-2xl flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 truncate">{prod.name}</p>
                    <p className="text-[10px] text-slate-500 font-mono">SKU: {prod.sku}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="px-2 py-0.5 bg-rose-100 text-rose-800 text-[10px] font-extrabold rounded-full block">
                      {prod.stockQuantity} left
                    </span>
                    <Link
                      to={`/admin/products/${prod._id}/edit`}
                      className="text-[10px] font-bold text-emerald-700 hover:underline mt-1 inline-block"
                    >
                      Update Stock
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
