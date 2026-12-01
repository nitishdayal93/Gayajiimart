import {
  getNotificationsForUser,
  getUnreadCountForUser,
  markNotificationAsRead,
  markNotificationAsUnread,
  markAllNotificationsAsRead,
  deleteNotificationRecord
} from '../services/notification.service.js';
import Notification from '../models/notification.model.js';

/**
 * Get Notifications List with Search, Filters & Pagination
 * GET /api/notifications or GET /api/admin/notifications
 */
export const getUserNotifications = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const { search = '', status = 'all', type = 'all' } = req.query;

    const { notifications, pagination } = await getNotificationsForUser({
      userId: req.user._id,
      role: req.user.role || 'USER',
      page,
      limit,
      search,
      status,
      type
    });

    const unreadCount = await getUnreadCountForUser(req.user._id, req.user.role || 'USER');

    // Summary Counts across database
    const userRole = req.user.role || 'USER';
    const queryBase = {
      $or: [
        { recipient: req.user._id },
        { recipientRole: 'ALL' },
        { recipientRole: 'ADMIN' },
        { recipientRole: userRole }
      ]
    };

    const totalCount = await Notification.countDocuments(queryBase);
    const readCount = await Notification.countDocuments({ ...queryBase, isRead: true });
    const criticalCount = await Notification.countDocuments({ ...queryBase, priority: 'CRITICAL' });

    return res.status(200).json({
      success: true,
      unreadCount,
      summary: {
        totalCount,
        unreadCount,
        readCount,
        criticalCount
      },
      pagination,
      notifications
    });
  } catch (error) {
    console.error('getUserNotifications error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to fetch notifications' });
  }
};

/**
 * Get Unread Notification Count
 * GET /api/notifications/unread-count or GET /api/admin/notifications/unread-count
 */
export const getUnreadCount = async (req, res) => {
  try {
    const unreadCount = await getUnreadCountForUser(req.user._id, req.user.role || 'USER');
    return res.status(200).json({ success: true, unreadCount });
  } catch (error) {
    console.error('getUnreadCount error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to fetch unread count' });
  }
};

/**
 * Mark Single Notification Read
 * PATCH /api/notifications/:id/read or PUT /api/notifications/:id/read
 */
export const markNotificationRead = async (req, res) => {
  try {
    const notification = await markNotificationAsRead(req.params.id, req.user._id);
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }
    return res.status(200).json({ success: true, message: 'Notification marked as read', notification });
  } catch (error) {
    console.error('markNotificationRead error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to update notification' });
  }
};

/**
 * Mark Single Notification Unread
 * PATCH /api/notifications/:id/unread
 */
export const markNotificationUnread = async (req, res) => {
  try {
    const notification = await markNotificationAsUnread(req.params.id, req.user._id);
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }
    return res.status(200).json({ success: true, message: 'Notification marked as unread', notification });
  } catch (error) {
    console.error('markNotificationUnread error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to update notification' });
  }
};

/**
 * Mark All Notifications Read
 * PATCH /api/notifications/read-all or PATCH /api/admin/notifications/read-all
 */
export const markAllNotificationsRead = async (req, res) => {
  try {
    await markAllNotificationsAsRead(req.user._id, req.user.role || 'USER');
    return res.status(200).json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    console.error('markAllNotificationsRead error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to mark all as read' });
  }
};

/**
 * Delete Single Notification
 * DELETE /api/notifications/:id
 */
export const deleteNotification = async (req, res) => {
  try {
    const notification = await deleteNotificationRecord(req.params.id);
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }
    return res.status(200).json({ success: true, message: 'Notification deleted' });
  } catch (error) {
    console.error('deleteNotification error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to delete notification' });
  }
};
