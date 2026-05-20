/**
 * Notification Routes
 * Handles notification endpoints for all actors
 */

const express = require('express');
const router = express.Router();
const NotificationController = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');

/**
 * GET /api/notifications
 * Fetch notifications for current user
 */
router.get('/', protect, NotificationController.getNotifications);

/**
 * GET /api/notifications/unread-count
 * Get unread notification count
 */
router.get('/unread-count', protect, NotificationController.getUnreadCount);

/**
 * PUT /api/notifications/:id/read
 * Mark notification as read
 */
router.put('/:id/read', protect, NotificationController.markAsRead);

/**
 * DELETE /api/notifications/:id
 * Delete a notification
 */
router.delete('/:id', protect, NotificationController.deleteNotification);

/**
 * POST /api/notifications
 * Create a new notification (internal use)
 */
router.post('/', protect, NotificationController.createNotification);

module.exports = router;
