import express from 'express';
import {
  getUserNotifications,
  getUnreadCount,
  markNotificationRead,
  markNotificationUnread,
  markAllNotificationsRead,
  deleteNotification
} from '../controllers/notification.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

router.use(protect);

// Customer & Admin Notifications Endpoints
router.get('/', getUserNotifications);
router.get('/unread-count', getUnreadCount);
router.patch('/read-all', markAllNotificationsRead);
router.put('/:id/read', markNotificationRead);
router.patch('/:id/read', markNotificationRead);
router.patch('/:id/unread', markNotificationUnread);
router.delete('/:id', deleteNotification);

// Admin Routes Alias Support
router.get('/admin', getUserNotifications);
router.get('/admin/unread-count', getUnreadCount);

export default router;
