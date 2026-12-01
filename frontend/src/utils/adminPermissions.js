/**
 * Centralized Permission System for Gaya Jii Mart Admin Panel
 * Compatible with backend roles: SUPER_ADMIN, ADMIN, admin, PRODUCT_MANAGER, ORDER_MANAGER, DELIVERY_MANAGER
 */

export const ADMIN_ROLES = [
  'SUPER_ADMIN',
  'ADMIN',
  'admin',
  'PRODUCT_MANAGER',
  'ORDER_MANAGER',
  'DELIVERY_MANAGER',
];

export const PERMISSIONS = {
  dashboard: ['SUPER_ADMIN', 'ADMIN', 'admin', 'PRODUCT_MANAGER', 'ORDER_MANAGER', 'DELIVERY_MANAGER'],
  products: ['SUPER_ADMIN', 'ADMIN', 'admin', 'PRODUCT_MANAGER'],
  categories: ['SUPER_ADMIN', 'ADMIN', 'admin', 'PRODUCT_MANAGER'],
  orders: ['SUPER_ADMIN', 'ADMIN', 'admin', 'ORDER_MANAGER'],
  customers: ['SUPER_ADMIN', 'ADMIN', 'admin', 'ORDER_MANAGER'],
  agents: ['SUPER_ADMIN', 'ADMIN', 'admin', 'DELIVERY_MANAGER'],
  payments: ['SUPER_ADMIN', 'ADMIN', 'admin', 'ORDER_MANAGER'],
  notifications: ['SUPER_ADMIN', 'ADMIN', 'admin', 'PRODUCT_MANAGER', 'ORDER_MANAGER', 'DELIVERY_MANAGER'],
  reports: ['SUPER_ADMIN', 'ADMIN', 'admin'],
  settings: ['SUPER_ADMIN', 'ADMIN', 'admin'],
};

export const hasPermission = (userRole, moduleKey) => {
  if (!userRole) return false;
  const allowedRoles = PERMISSIONS[moduleKey];
  if (!allowedRoles) return true; // Default allow if unmapped
  return allowedRoles.includes(userRole);
};

export const getRoleLabel = (role) => {
  switch (role) {
    case 'SUPER_ADMIN':
      return 'Super Admin';
    case 'ADMIN':
    case 'admin':
      return 'Store Administrator';
    case 'PRODUCT_MANAGER':
      return 'Product Manager';
    case 'ORDER_MANAGER':
      return 'Order Manager';
    case 'DELIVERY_MANAGER':
      return 'Delivery Manager';
    default:
      return 'Administrator';
  }
};
