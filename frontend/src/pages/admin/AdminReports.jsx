import { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminStatCard from '../../components/admin/AdminStatCard';
import AdminLoadingState from '../../components/admin/AdminLoadingState';
import {
  FiDownload,
  FiTrendingUp,
  FiShoppingBag,
  FiDollarSign,
  FiUsers,
  FiUserPlus,
  FiCheckCircle,
  FiClock,
  FiXCircle,
  FiCreditCard,
  FiAlertTriangle,
  FiBox,
  FiCornerUpLeft,
  FiCalendar,
  FiRefreshCw
} from 'react-icons/fi';

const AdminReports = () => {
  const [loading, setLoading] = useState(true);
  const [downloadingCsv, setDownloadingCsv] = useState(false);
  const [error, setError] = useState(null);

  // Filters state
  const [period, setPeriod] = useState('30days');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [appliedCustomDates, setAppliedCustomDates] = useState({ start: '', end: '' });

  // Data state
  const [reportData, setReportData] = useState({
    sales: { grossRevenue: 0, netRevenue: 0, totalOrders: 0, averageOrderValue: 0 },
    orders: { totalOrders: 0, delivered: 0, processing: 0, cancelled: 0 },
    products: { topSelling: [], lowStockCount: 0, outOfStockCount: 0 },
    customers: { totalCustomers: 0, newCustomers: 0 },
    payments: { successfulPayments: 0, failedPayments: 0, codOrders: 0, totalRefunded: 0 },
    dailyTrend: []
  });

  // Active chart hover tooltip state
  const [hoveredDataPoint, setHoveredDataPoint] = useState(null);

  const fetchReportsData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = { period };
      if (period === 'custom') {
        if (appliedCustomDates.start) params.startDate = appliedCustomDates.start;
        if (appliedCustomDates.end) params.endDate = appliedCustomDates.end;
      }

      const res = await api.get('/admin/reports/overview', { params });
      if (res.data.success) {
        setReportData(res.data.data);
      } else {
        setError(res.data.message || 'Failed to load report analytics');
      }
    } catch (err) {
      console.error('Error fetching admin reports:', err);
      setError(err.response?.data?.message || 'Unable to fetch report data from server');
    } finally {
      setLoading(false);
    }
  }, [period, appliedCustomDates]);

  useEffect(() => {
    fetchReportsData();
  }, [fetchReportsData]);

  const handleCustomDateSubmit = (e) => {
    e.preventDefault();
    if (!startDate && !endDate) return;
    setAppliedCustomDates({ start: startDate, end: endDate });
  };

  const handleExportCSV = async () => {
    try {
      setDownloadingCsv(true);
      const params = new URLSearchParams({ period });
      if (period === 'custom') {
        if (appliedCustomDates.start) params.append('startDate', appliedCustomDates.start);
        if (appliedCustomDates.end) params.append('endDate', appliedCustomDates.end);
      }

      const token = localStorage.getItem('token');
      const response = await fetch(`${import.meta.env.VITE_API_URL}/admin/reports/export?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Failed to download CSV');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `GayaJiiMart_Sales_Report_${period}_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('CSV Export Error:', err);
      alert('Failed to download CSV report');
    } finally {
      setDownloadingCsv(false);
    }
  };

  if (loading && !reportData.dailyTrend.length) {
    return <AdminLoadingState message="Calculating Gaya Jii Mart sales & order analytics..." />;
  }

  const { sales, orders, products, customers, payments, dailyTrend } = reportData;

  // Max value calculation for SVG trend chart normalization
  const maxRevenue = Math.max(...dailyTrend.map((d) => d.revenue), 100);
  const maxOrders = Math.max(...dailyTrend.map((d) => d.orders), 5);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <AdminPageHeader
        title="Store Reports & Analytics"
        description="Real MongoDB performance metrics: total revenue, order statuses, top selling products, payment breakdowns, and daily sales trends."
        actionLabel={downloadingCsv ? 'Preparing CSV...' : 'Download CSV Report'}
        actionIcon={FiDownload}
        onAction={handleExportCSV}
      />

      {/* Date Period Filter Bar */}
      <div className="bg-white border border-gray-200 shadow-2xs rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          {/* Quick Period Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1 flex items-center gap-1">
              <FiCalendar className="w-3.5 h-3.5" /> Date Range:
            </span>
            {[
              { id: 'today', label: 'Today' },
              { id: '7days', label: 'Last 7 Days' },
              { id: '30days', label: 'Last 30 Days' },
              { id: 'month', label: 'This Month' },
              { id: 'custom', label: 'Custom Range' }
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setPeriod(p.id);
                  if (p.id !== 'custom') {
                    setAppliedCustomDates({ start: '', end: '' });
                  }
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  period === p.id
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-50 border border-gray-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Refresh Button */}
          <button
            onClick={fetchReportsData}
            className="p-2 rounded-xl border border-gray-200 bg-slate-50 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0"
            title="Refresh analytics data"
          >
            <FiRefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Custom Date Form (Visible when 'custom' selected) */}
        {period === 'custom' && (
          <form onSubmit={handleCustomDateSubmit} className="pt-3 border-t border-gray-100 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-600">From:</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-slate-50 border border-gray-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-slate-900"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-600">To:</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-slate-50 border border-gray-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-slate-900"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl transition-colors shadow-2xs"
            >
              Apply Custom Range
            </button>
          </form>
        )}
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-2xl text-xs font-semibold">
          ⚠️ {error}
        </div>
      )}

      {/* 1. Primary Metrics Overview Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard
          title="Total Net Revenue"
          value={`₹${sales.netRevenue.toLocaleString('en-IN')}`}
          icon={FiTrendingUp}
          color="emerald"
          subtitle={`Gross ₹${sales.grossRevenue.toLocaleString('en-IN')} (less refunds)`}
        />
        <AdminStatCard
          title="Total Orders"
          value={sales.totalOrders}
          icon={FiShoppingBag}
          color="amber"
          subtitle={`${orders.delivered} delivered orders`}
        />
        <AdminStatCard
          title="Average Order Value"
          value={`₹${sales.averageOrderValue.toLocaleString('en-IN')}`}
          icon={FiDollarSign}
          color="indigo"
          subtitle="Revenue per non-cancelled order"
        />
        <AdminStatCard
          title="Registered Customers"
          value={customers.totalCustomers}
          icon={FiUsers}
          color="sky"
          subtitle={`+${customers.newCustomers} new in this period`}
        />
      </div>

      {/* 2. Revenue & Orders Daily Trend SVG Chart */}
      <div className="bg-white border border-gray-200 shadow-2xs rounded-3xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FiTrendingUp className="text-amber-500 w-5 h-5" /> Daily Revenue & Order Volume Trend
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Daily revenue breakdown (bars) and order count (line graph) for the selected period
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-slate-700">
              <span className="w-3 h-3 rounded-xs bg-amber-400 inline-block"></span> Revenue (₹)
            </span>
            <span className="flex items-center gap-1.5 text-slate-700">
              <span className="w-3 h-3 rounded-full bg-slate-900 inline-block"></span> Orders Count
            </span>
          </div>
        </div>

        {/* SVG Chart Container */}
        {dailyTrend.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs font-semibold">
            No sales activity recorded for this date range.
          </div>
        ) : (
          <div className="relative pt-6 pb-2">
            {/* Tooltip Overlay */}
            {hoveredDataPoint && (
              <div className="absolute top-0 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-xs py-1.5 px-3 rounded-xl shadow-lg z-10 pointer-events-none flex items-center gap-3">
                <span className="font-bold text-amber-400">{hoveredDataPoint.label}</span>
                <span>Revenue: ₹{hoveredDataPoint.revenue.toLocaleString('en-IN')}</span>
                <span>Orders: {hoveredDataPoint.orders}</span>
              </div>
            )}

            {/* SVG Visualizer */}
            <div className="w-full overflow-x-auto">
              <svg viewBox={`0 0 ${Math.max(dailyTrend.length * 40, 600)} 200`} className="w-full h-48 min-w-[550px] overflow-visible">
                {/* Background Grid Lines */}
                {[0, 50, 100, 150].map((y) => (
                  <line key={y} x1="0" y1={y} x2={Math.max(dailyTrend.length * 40, 600)} y2={y} stroke="#f1f5f9" strokeWidth="1" />
                ))}

                {/* Revenue Bars & Interactive Hotspots */}
                {dailyTrend.map((d, index) => {
                  const width = Math.max(dailyTrend.length * 40, 600);
                  const step = width / dailyTrend.length;
                  const x = index * step + step / 4;
                  const barWidth = Math.max(step / 2, 8);
                  const barHeight = (d.revenue / maxRevenue) * 150;
                  const y = 170 - barHeight;

                  return (
                    <g key={`bar-${index}`}>
                      {/* Bar */}
                      <rect
                        x={x}
                        y={y}
                        width={barWidth}
                        height={Math.max(barHeight, 3)}
                        rx="4"
                        className="fill-amber-400 hover:fill-amber-500 transition-colors cursor-pointer"
                        onMouseEnter={() => setHoveredDataPoint(d)}
                        onMouseLeave={() => setHoveredDataPoint(null)}
                      />
                      {/* X-axis Label */}
                      {(dailyTrend.length <= 15 || index % Math.ceil(dailyTrend.length / 12) === 0) && (
                        <text x={x + barWidth / 2} y="192" fontSize="10" fontWeight="600" fill="#64748b" textAnchor="middle">
                          {d.label}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Orders Trend Line */}
                <path
                  d={dailyTrend
                    .map((d, index) => {
                      const width = Math.max(dailyTrend.length * 40, 600);
                      const step = width / dailyTrend.length;
                      const x = index * step + step / 2;
                      const y = 170 - (d.orders / maxOrders) * 150;
                      return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
                    })
                    .join(' ')}
                  fill="none"
                  stroke="#0f172a"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Orders Trend Dots */}
                {dailyTrend.map((d, index) => {
                  const width = Math.max(dailyTrend.length * 40, 600);
                  const step = width / dailyTrend.length;
                  const x = index * step + step / 2;
                  const y = 170 - (d.orders / maxOrders) * 150;
                  return (
                    <circle
                      key={`dot-${index}`}
                      cx={x}
                      cy={y}
                      r="4"
                      className="fill-slate-900 stroke-white stroke-2 cursor-pointer hover:r-6 transition-all"
                      onMouseEnter={() => setHoveredDataPoint(d)}
                      onMouseLeave={() => setHoveredDataPoint(null)}
                    />
                  );
                })}
              </svg>
            </div>
          </div>
        )}
      </div>

      {/* 3. Secondary Breakdown Grid: Orders, Payments & Stock Status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Order Status Breakdown */}
        <div className="bg-white border border-gray-200 shadow-2xs rounded-3xl p-5 space-y-4">
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-gray-100 pb-3">
            <FiShoppingBag className="text-amber-500 w-4 h-4" /> Order Status Breakdown
          </h4>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-2xl bg-emerald-50/70 border border-emerald-100 text-xs">
              <span className="font-semibold text-emerald-800 flex items-center gap-2">
                <FiCheckCircle className="text-emerald-600 w-4 h-4" /> Delivered Orders
              </span>
              <span className="font-bold text-emerald-900 text-sm">{orders.delivered}</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-2xl bg-amber-50/70 border border-amber-100 text-xs">
              <span className="font-semibold text-amber-800 flex items-center gap-2">
                <FiClock className="text-amber-600 w-4 h-4" /> Processing / In-Transit
              </span>
              <span className="font-bold text-amber-900 text-sm">{orders.processing}</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-2xl bg-rose-50/70 border border-rose-100 text-xs">
              <span className="font-semibold text-rose-800 flex items-center gap-2">
                <FiXCircle className="text-rose-600 w-4 h-4" /> Cancelled Orders
              </span>
              <span className="font-bold text-rose-900 text-sm">{orders.cancelled}</span>
            </div>
          </div>
        </div>

        {/* Payments & Refunds Summary */}
        <div className="bg-white border border-gray-200 shadow-2xs rounded-3xl p-5 space-y-4">
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-gray-100 pb-3">
            <FiCreditCard className="text-emerald-500 w-4 h-4" /> Payment Methods & Refunds
          </h4>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-gray-100 text-xs">
              <span className="font-semibold text-slate-700 flex items-center gap-2">
                <FiCheckCircle className="text-emerald-500 w-4 h-4" /> Successful Transactions
              </span>
              <span className="font-bold text-slate-900 text-sm">{payments.successfulPayments}</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-gray-100 text-xs">
              <span className="font-semibold text-slate-700 flex items-center gap-2">
                <FiDollarSign className="text-sky-500 w-4 h-4" /> Cash on Delivery (COD)
              </span>
              <span className="font-bold text-slate-900 text-sm">{payments.codOrders}</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-2xl bg-rose-50/70 border border-rose-100 text-xs">
              <span className="font-semibold text-rose-800 flex items-center gap-2">
                <FiCornerUpLeft className="text-rose-600 w-4 h-4" /> Total Refunded Amount
              </span>
              <span className="font-bold text-rose-900 text-sm">₹{payments.totalRefunded.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {/* Inventory Stock Alerts */}
        <div className="bg-white border border-gray-200 shadow-2xs rounded-3xl p-5 space-y-4">
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-gray-100 pb-3">
            <FiBox className="text-rose-500 w-4 h-4" /> Catalog Inventory Status
          </h4>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-2xl bg-amber-50/70 border border-amber-100 text-xs">
              <span className="font-semibold text-amber-800 flex items-center gap-2">
                <FiAlertTriangle className="text-amber-600 w-4 h-4" /> Low Stock Items (&le;10)
              </span>
              <span className="font-bold text-amber-900 text-sm">{products.lowStockCount}</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-2xl bg-rose-50/70 border border-rose-100 text-xs">
              <span className="font-semibold text-rose-800 flex items-center gap-2">
                <FiXCircle className="text-rose-600 w-4 h-4" /> Out of Stock Items (0)
              </span>
              <span className="font-bold text-rose-900 text-sm">{products.outOfStockCount}</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-2xl bg-indigo-50/70 border border-indigo-100 text-xs">
              <span className="font-semibold text-indigo-800 flex items-center gap-2">
                <FiUserPlus className="text-indigo-600 w-4 h-4" /> New Customer Signups
              </span>
              <span className="font-bold text-indigo-900 text-sm">+{customers.newCustomers}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Top Selling Products List */}
      <div className="bg-white border border-gray-200 shadow-2xs rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FiShoppingBag className="text-emerald-500 w-5 h-5" /> Top Selling Products
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Highest performing items by sales quantity in this period
            </p>
          </div>
        </div>

        {products.topSelling.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs font-semibold">
            No product sales recorded for this date range.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700 border-collapse">
              <thead>
                <tr className="border-b border-gray-100 bg-slate-50/80 text-slate-500 font-bold uppercase tracking-wider">
                  <th className="py-3 px-4 rounded-l-xl">Rank</th>
                  <th className="py-3 px-4">Product Name</th>
                  <th className="py-3 px-4">Unit Price</th>
                  <th className="py-3 px-4 text-center">Units Sold</th>
                  <th className="py-3 px-4 text-right rounded-r-xl">Total Sales</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {products.topSelling.map((prod, index) => (
                  <tr key={prod._id || index} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4">
                      <span className={`w-6 h-6 rounded-full inline-flex items-center justify-center font-bold text-xs ${
                        index === 0 ? 'bg-amber-100 text-amber-800' : index === 1 ? 'bg-slate-200 text-slate-800' : index === 2 ? 'bg-orange-100 text-orange-800' : 'bg-slate-100 text-slate-600'
                      }`}>
                        #{index + 1}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={prod.image || 'https://via.placeholder.com/40'}
                          alt={prod.name}
                          className="w-10 h-10 object-cover rounded-lg border border-gray-200 bg-slate-50"
                        />
                        <span className="font-bold text-slate-900 text-sm line-clamp-1">{prod.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">₹{prod.price?.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2.5 py-1 rounded-full bg-slate-100 font-bold text-slate-800">
                        {prod.totalSold} units
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-emerald-600 text-sm">
                      ₹{prod.totalRevenue?.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminReports;
