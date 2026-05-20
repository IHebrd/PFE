/**
 * Notification Controller
 * Handles all notification operations for all 4 actors
 */

const EmailNotification = require('../models/EmailNotification');
const db = require('../config/database');

class NotificationController {
  /**
   * GET /api/notifications
   * Fetch notifications for current user
   */
  static async getNotifications(req, res) {
    try {
      const { actor_type, actor_id, limit = 20, offset = 0 } = req.query;

      if (!actor_type || !actor_id) {
        return res.status(400).json({
          success: false,
          error: { message: 'actor_type and actor_id are required' }
        });
      }

      const notifications = await EmailNotification.findAll({
        recipient_type: actor_type,
        recipient_id: parseInt(actor_id),
        limit: Math.min(parseInt(limit), 50),
        offset: parseInt(offset)
      });

      res.json({
        success: true,
        data: { notifications }
      });
    } catch (error) {
      console.error('Error fetching notifications:', error);
      res.status(500).json({
        success: false,
        error: { message: 'Failed to fetch notifications' }
      });
    }
  }

  /**
   * GET /api/notifications/unread-count
   * Get count of unread notifications
   */
  static async getUnreadCount(req, res) {
    try {
      const { actor_type, actor_id } = req.query;

      if (!actor_type || !actor_id) {
        return res.status(400).json({
          success: false,
          error: { message: 'actor_type and actor_id are required' }
        });
      }

      const result = await db.query(
        `SELECT COUNT(*) as unread_count 
         FROM emails_notifications 
         WHERE recipient_type = $1 
         AND recipient_id = $2 
         AND status = 'sent'`,
        [actor_type, parseInt(actor_id)]
      );

      const unread_count = parseInt(result.rows[0]?.unread_count || 0);

      res.json({
        success: true,
        data: { unread_count }
      });
    } catch (error) {
      console.error('Error fetching unread count:', error);
      res.status(500).json({
        success: false,
        error: { message: 'Failed to fetch unread count' }
      });
    }
  }

  /**
   * PUT /api/notifications/:id/read
   * Mark notification as read
   */
  static async markAsRead(req, res) {
    try {
      const { id } = req.params;

      const updated = await EmailNotification.updateStatus(id, 'read');

      if (!updated) {
        return res.status(404).json({
          success: false,
          error: { message: 'Notification not found' }
        });
      }

      res.json({
        success: true,
        data: { notification: updated }
      });
    } catch (error) {
      console.error('Error marking notification as read:', error);
      res.status(500).json({
        success: false,
        error: { message: 'Failed to mark notification as read' }
      });
    }
  }

  /**
   * DELETE /api/notifications/:id
   * Delete a notification
   */
  static async deleteNotification(req, res) {
    try {
      const { id } = req.params;

      const deleted = await EmailNotification.delete(id);

      if (!deleted) {
        return res.status(404).json({
          success: false,
          error: { message: 'Notification not found' }
        });
      }

      res.json({
        success: true,
        data: { id }
      });
    } catch (error) {
      console.error('Error deleting notification:', error);
      res.status(500).json({
        success: false,
        error: { message: 'Failed to delete notification' }
      });
    }
  }

  /**
   * POST /api/notifications
   * Create a new notification
   * Internal use - called by other controllers when actions occur
   */
  static async createNotification(req, res) {
    try {
      const {
        recipient_email,
        recipient_type,
        recipient_id,
        action_type,
        subject,
        content,
        reclamation_id,
        task_id
      } = req.body;

      if (!recipient_email || !recipient_type || !action_type || !subject) {
        return res.status(400).json({
          success: false,
          error: { message: 'Missing required fields' }
        });
      }

      const notification = await EmailNotification.create({
        recipient_email,
        recipient_type,
        recipient_id,
        action_type,
        subject,
        content,
        reclamation_id,
        task_id,
        status: 'sent'
      });

      res.status(201).json({
        success: true,
        data: { notification }
      });
    } catch (error) {
      console.error('Error creating notification:', error);
      res.status(500).json({
        success: false,
        error: { message: 'Failed to create notification' }
      });
    }
  }

  /**
   * Helper: Send notifications to multiple recipients
   * Called internally after action (reclamation created, status changed, etc)
   */
  static async sendToMultipleRecipients(recipients, actionData) {
    try {
      const notifications = await Promise.all(
        recipients.map(recipient =>
          EmailNotification.create({
            recipient_email: recipient.email,
            recipient_type: recipient.type,
            recipient_id: recipient.id,
            action_type: actionData.action_type,
            subject: actionData.subject,
            content: actionData.content,
            reclamation_id: actionData.reclamation_id,
            task_id: actionData.task_id,
            status: 'sent'
          })
        )
      );

      return notifications;
    } catch (error) {
      console.error('Error sending notifications to multiple recipients:', error);
      return [];
    }
  }
}

module.exports = NotificationController;
