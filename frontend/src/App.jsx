import React, { Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';

// Components & Layouts (Keep some critical layouts eager if needed, but we'll lazy load everything for max splitting)
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import AgentRoute from './components/AgentRoute';

import MainLayout from './layouts/MainLayout';
import AdminLayout from './layouts/AdminLayout';
import PageSkeleton from './components/PageSkeleton';

// Customer Pages
import Home from './pages/Home';
const Shop = React.lazy(() => import('./pages/Shop'));
const ProductDetail = React.lazy(() => import('./pages/ProductDetail'));
const Categories = React.lazy(() => import('./pages/Categories'));
const CategoryDetail = React.lazy(() => import('./pages/CategoryDetail'));
const CartPage = React.lazy(() => import('./pages/CartPage'));
const WishlistPage = React.lazy(() => import('./pages/WishlistPage'));
const OrdersPage = React.lazy(() => import('./pages/OrdersPage'));
const OrderDetailPage = React.lazy(() => import('./pages/OrderDetailPage'));
const CheckoutPage = React.lazy(() => import('./pages/CheckoutPage'));
const OrderSuccessPage = React.lazy(() => import('./pages/OrderSuccessPage'));
const About = React.lazy(() => import('./pages/About'));
const Contact = React.lazy(() => import('./pages/Contact'));
const Testimonials = React.lazy(() => import('./pages/Testimonials'));
const Login = React.lazy(() => import('./pages/Login'));
const Register = React.lazy(() => import('./pages/Register'));
const Account = React.lazy(() => import('./pages/Account'));
const NotificationsPage = React.lazy(() => import('./pages/NotificationsPage'));
const NotFoundPage = React.lazy(() => import('./pages/NotFoundPage'));

// Admin Pages & Components
const AdminLogin = React.lazy(() => import('./pages/AdminLogin'));
const AdminDashboard = React.lazy(() => import('./pages/AdminDashboard'));
const CategoryList = React.lazy(() => import('./pages/admin/CategoryList'));
const CategoryForm = React.lazy(() => import('./pages/admin/CategoryForm'));
const AdminProducts = React.lazy(() => import('./pages/admin/AdminProducts'));
const ProductForm = React.lazy(() => import('./pages/admin/ProductForm'));
const AdminOrders = React.lazy(() => import('./pages/admin/AdminOrders'));
const OrderDetail = React.lazy(() => import('./pages/admin/OrderDetail'));
const AdminCustomers = React.lazy(() => import('./pages/admin/AdminCustomers'));
const CustomerDetail = React.lazy(() => import('./pages/admin/CustomerDetail'));
const AdminAgents = React.lazy(() => import('./pages/admin/AdminAgents'));
const AdminPayments = React.lazy(() => import('./pages/admin/AdminPayments'));
const AdminNotifications = React.lazy(() => import('./pages/admin/AdminNotifications'));
const AdminReports = React.lazy(() => import('./pages/admin/AdminReports'));
const AdminSettings = React.lazy(() => import('./pages/admin/AdminSettings'));

// Delivery Agent Pages
const AgentLogin = React.lazy(() => import('./pages/agent/AgentLogin'));
const AgentDashboard = React.lazy(() => import('./pages/agent/AgentDashboard'));
const AgentOrderDetail = React.lazy(() => import('./pages/agent/AgentOrderDetail'));

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <WishlistProvider>
          <Router>
            <Suspense fallback={<PageSkeleton />}>
              <Routes>
                {/* Standalone Admin Login */}
                <Route path="/admin/login" element={<AdminLogin />} />

                {/* Protected Admin Console Routes (Uses AdminLayout) */}
                <Route
                  path="/admin"
                  element={
                    <AdminRoute>
                      <AdminLayout />
                    </AdminRoute>
                  }
                >
                  <Route index element={<Navigate to="/admin/dashboard" replace />} />
                  <Route
                    path="dashboard"
                    element={
                      <AdminRoute module="dashboard">
                        <AdminDashboard />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="products"
                    element={
                      <AdminRoute module="products">
                        <AdminProducts />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="products/new"
                    element={
                      <AdminRoute module="products">
                        <ProductForm />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="products/:id/edit"
                    element={
                      <AdminRoute module="products">
                        <ProductForm />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="categories"
                    element={
                      <AdminRoute module="categories">
                        <CategoryList />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="categories/new"
                    element={
                      <AdminRoute module="categories">
                        <CategoryForm />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="categories/:id/edit"
                    element={
                      <AdminRoute module="categories">
                        <CategoryForm />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="orders"
                    element={
                      <AdminRoute module="orders">
                        <AdminOrders />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="orders/:id"
                    element={
                      <AdminRoute module="orders">
                        <OrderDetail />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="customers"
                    element={
                      <AdminRoute module="customers">
                        <AdminCustomers />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="customers/:id"
                    element={
                      <AdminRoute module="customers">
                        <CustomerDetail />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="agents"
                    element={
                      <AdminRoute module="agents">
                        <AdminAgents />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="payments"
                    element={
                      <AdminRoute module="payments">
                        <AdminPayments />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="notifications"
                    element={
                      <AdminRoute module="notifications">
                        <AdminNotifications />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="reports"
                    element={
                      <AdminRoute module="reports">
                        <AdminReports />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="settings"
                    element={
                      <AdminRoute module="settings">
                        <AdminSettings />
                      </AdminRoute>
                    }
                  />
                </Route>

                {/* Delivery Agent Portal Routes */}
                <Route path="/agent/login" element={<AgentLogin />} />
                <Route
                  path="/agent/dashboard"
                  element={
                    <AgentRoute>
                      <AgentDashboard />
                    </AgentRoute>
                  }
                />
                <Route
                  path="/agent/orders/:id"
                  element={
                    <AgentRoute>
                      <AgentOrderDetail />
                    </AgentRoute>
                  }
                />

                {/* Customer Website Routes (Uses MainLayout) */}
                <Route path="/" element={<MainLayout />}>
                  <Route index element={<Home />} />
                  <Route path="shop" element={<Shop />} />
                  <Route path="product/:slug" element={<ProductDetail />} />
                  <Route path="categories" element={<Categories />} />
                  <Route path="category/:slug" element={<CategoryDetail />} />
                  <Route path="cart" element={<CartPage />} />
                  <Route
                    path="wishlist"
                    element={
                      <ProtectedRoute>
                        <WishlistPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="orders"
                    element={
                      <ProtectedRoute>
                        <OrdersPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="orders/:id"
                    element={
                      <ProtectedRoute>
                        <OrderDetailPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="checkout"
                    element={
                      <ProtectedRoute>
                        <CheckoutPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="order-success"
                    element={
                      <ProtectedRoute>
                        <OrderSuccessPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="order-success/:orderId"
                    element={
                      <ProtectedRoute>
                        <OrderSuccessPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="testimonials" element={<Navigate to="/" replace />} />
                  <Route path="faq" element={<Navigate to="/contact" replace />} />
                  <Route path="about" element={<About />} />
                  <Route path="contact" element={<Contact />} />
                  <Route path="login" element={<Login />} />
                  <Route path="register" element={<Register />} />
                  <Route
                    path="account"
                    element={
                      <ProtectedRoute>
                        <Account />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="notifications"
                    element={
                      <ProtectedRoute>
                        <NotificationsPage />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </Suspense>
          </Router>
        </WishlistProvider>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
