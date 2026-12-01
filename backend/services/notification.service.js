import Notification from '../models/notification.model.js';
import { emitToAdmin, emitToUser } from './socket.service.js';

/**
 * Reusable Helper: Create & Save Notification and Emit Real-Time Socket Event
 * @param {Object} data
 * @returns {Promise<Object>} Created Notification document
 */
export const createNotification = async (data) => {
  try {
    const notification = await Notification.create({
      recipient: data.recipient || null,
      recipientRole: data.recipientRole || (data.recipient ? 'USER' : 'ADMIN'),
      type: data.type || 'SYSTEM',
      title: data.title,
      message: data.message,
      link: data.link || '',
      entityType: data.entityType || 'SYSTEM',
      entityId: data.entityId ? String(data.entityId) : '',
      priority: data.priority || 'NORMAL',
      metadata: data.metadata || {},
      isRead: false
    });

    // Emit Real-Time Socket.io Event
    if (notification.recipient) {
      emitToUser(notification.recipient, 'notification', notification);
    } else {
      emitToAdmin('notification', notification);
    }

    return notification;
  } catch (error) {
    console.error('createNotification Error:', error);
    throw error;
  }
};

/**
 * Admin Notification Shortcut Helper
 */
export const createAdminNotification = async ({
  recipientRole = 'ADMIN',
  type = 'SYSTEM',
  title,
  message,
  link = '',
  entityType = 'SYSTEM',
  entityId = '',
  priority = 'NORMAL',
  metadata = {}
}) => {
  return createNotification({
    recipient: null,
    recipientRole,
    type,
    title,
    message,
    link,
    entityType,
    entityId,
    priority,
    metadata
  });
};

/**
 * Get Notifications Query Builder for User / Admin
 */
export const getNotificationsForUser = async ({
  userId,
  role = 'USER',
  page = 1,
  limit = 20,
  search = '',
  status = 'all',
  type = 'all'
}) => {
  const skip = (page - 1) * limit;

  const isAdminRole = ['admin', 'SUPER_ADMIN', 'ADMIN', 'PRODUCT_MANAGER', 'ORDER_MANAGER', 'DELIVERY_MANAGER'].includes(role);
  const roleQueries = isAdminRole
    ? [{ recipientRole: 'ADMIN' }, { recipientRole: role }]
    : [{ recipientRole: 'USER' }, { recipientRole: 'CUSTOMER' }];

  // Construct query: matches specific recipient ID OR matches role-scoped recipientRole
  const query = {
    $or: [
      { recipient: userId },
      { recipientRole: 'ALL' },
      ...roleQueries
    ]
  };

  // Search filter
  if (search && search.trim() !== '') {
    const searchRegex = new RegExp(search.trim(), 'i');
    query.$and = [
      {
        $or: [{ title: searchRegex }, { message: searchRegex }]
      }
    ];
  }

  // Status Filter (unread vs read)
  if (status === 'unread') {
    query.isRead = false;
  } else if (status === 'read') {
    query.isRead = true;
  }

  // Type Filter
  if (type && type !== 'all') {
    query.type = type.toUpperCase();
  }

  const total = await Notification.countDocuments(query);
  const totalPages = Math.ceil(total / limit) || 1;

  const notifications = await Notification.find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  return {
    notifications,
    pagination: {
      page,
      limit,
      total,
      totalPages
    }
  };
};

/**
 * Get Unread Count for User / Admin
 */
export const getUnreadCountForUser = async (userId, role = 'USER') => {
  const isAdminRole = ['admin', 'SUPER_ADMIN', 'ADMIN', 'PRODUCT_MANAGER', 'ORDER_MANAGER', 'DELIVERY_MANAGER'].includes(role);
  const roleQueries = isAdminRole
    ? [{ recipientRole: 'ADMIN' }, { recipientRole: role }]
    : [{ recipientRole: 'USER' }, { recipientRole: 'CUSTOMER' }];

  const query = {
    $or: [
      { recipient: userId },
      { recipientRole: 'ALL' },
      ...roleQueries
    ],
    isRead: false
  };

  return await Notification.countDocuments(query);
};

/**
 * Mark Single Notification Read
 */
export const markNotificationAsRead = async (id, userId) => {
  const notification = await Notification.findById(id);
  if (!notification) return null;

  notification.isRead = true;
  notification.readAt = new Date();
  await notification.save();
  return notification;
};

/**
 * Mark Single Notification Unread
 */
export const markNotificationAsUnread = async (id, userId) => {
  const notification = await Notification.findById(id);
  if (!notification) return null;

  notification.isRead = false;
  notification.readAt = null;
  await notification.save();
  return notification;
};

/**
 * Mark All Notifications as Read for User / Admin
 */
export const markAllNotificationsAsRead = async (userId, role = 'USER') => {
  const isAdminRole = ['admin', 'SUPER_ADMIN', 'ADMIN', 'PRODUCT_MANAGER', 'ORDER_MANAGER', 'DELIVERY_MANAGER'].includes(role);
  const roleQueries = isAdminRole
    ? [{ recipientRole: 'ADMIN' }, { recipientRole: role }]
    : [{ recipientRole: 'USER' }, { recipientRole: 'CUSTOMER' }];

  const query = {
    $or: [
      { recipient: userId },
      { recipientRole: 'ALL' },
      ...roleQueries
    ],
    isRead: false
  };

  await Notification.updateMany(query, {
    $set: { isRead: true, readAt: new Date() }
  });
};

/**
 * Delete Single Notification
 */
export const deleteNotificationRecord = async (id) => {
  return await Notification.findByIdAndDelete(id);
};
