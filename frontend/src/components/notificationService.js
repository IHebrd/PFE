/**
 * Notification Service
 * Handles all notification-related operations
 */

const API_BASE = 'http://localhost:5000/api';

// Action type definitions and their metadata
export const ACTION_TYPES = {
  // Reclamation Actions
  RECLAMATION_CREATED: 'reclamation_created',
  RECLAMATION_STATUS_UPDATED: 'reclamation_status_updated',
  RECLAMATION_VALIDATED: 'reclamation_validated',
  RECLAMATION_REJECTED: 'reclamation_rejected',
  RECLAMATION_ARCHIVED: 'reclamation_archived',

  // Task Actions
  TASK_ASSIGNED: 'task_assigned',
  TASK_COMPLETED: 'task_completed',
  TASK_FAILED: 'task_failed',

  // Payment Actions
  PAYMENT_INITIATED: 'payment_initiated',
  PAYMENT_COMPLETED: 'payment_completed',

  // Message Actions
  MESSAGE_RECEIVED: 'message_received',

  // Organization Actions
  ORGANIZATION_ASSIGNED: 'organization_assigned'
};

// Notification templates with dynamic content
export const NOTIFICATION_TEMPLATES = {
  [ACTION_TYPES.RECLAMATION_CREATED]: {
    icon: 'FileText',
    color: '#3b82f6',
    getTitleForUser: (data) => 'Réclamation créée',
    getTitleForAdmin: (data) => `Nouvelle réclamation de ${data.client_name}`,
    getTitleForResponsable: (data) => `Nouvelle réclamation assignée - ${data.reference}`,
    getTitleForEmployer: (data) => `Tâche : ${data.reference} assignée`,
    getDescription: (data) => data.description || 'Voir les détails',
    getMetadata: (data) => ({
      reclamation_id: data.id,
      reference: data.reference,
      type: data.type
    })
  },

  [ACTION_TYPES.RECLAMATION_STATUS_UPDATED]: {
    icon: 'RefreshCw',
    color: '#f59e0b',
    getTitleForUser: (data) => `Votre réclamation est ${data.new_status}`,
    getTitleForAdmin: (data) => `Réclamation ${data.reference} - ${data.new_status}`,
    getTitleForResponsable: (data) => `Mise à jour de statut - ${data.reference}`,
    getTitleForEmployer: (data) => `Tâche mise à jour - ${data.reference}`,
    getDescription: (data) => data.comment || `Nouveau statut: ${data.new_status}`,
    getMetadata: (data) => ({
      reclamation_id: data.reclamation_id,
      old_status: data.old_status,
      new_status: data.new_status
    })
  },

  [ACTION_TYPES.RECLAMATION_VALIDATED]: {
    icon: 'CheckCircle',
    color: '#10b981',
    getTitleForUser: (data) => 'Réclamation validée ✓',
    getTitleForAdmin: (data) => `Réclamation validée - ${data.reference}`,
    getTitleForResponsable: (data) => `Validation complète - ${data.reference}`,
    getTitleForEmployer: (data) => `Réclamation résolue - ${data.reference}`,
    getDescription: (data) => 'Toutes les organisations ont validé',
    getMetadata: (data) => ({
      reclamation_id: data.id,
      validated_at: new Date().toISOString()
    })
  },

  [ACTION_TYPES.RECLAMATION_REJECTED]: {
    icon: 'X',
    color: '#ef4444',
    getTitleForUser: (data) => 'Réclamation rejetée',
    getTitleForAdmin: (data) => `Réclamation rejetée - ${data.reference}`,
    getTitleForResponsable: (data) => `Rejet - ${data.reference}`,
    getTitleForEmployer: (data) => `Tâche annulée - ${data.reference}`,
    getDescription: (data) => data.comment || 'Voir les raisons du rejet',
    getMetadata: (data) => ({
      reclamation_id: data.id,
      reason: data.comment
    })
  },

  [ACTION_TYPES.TASK_ASSIGNED]: {
    icon: 'ClipboardList',
    color: '#8b5cf6',
    getTitleForUser: (data) => 'Tâche créée',
    getTitleForAdmin: (data) => `Tâche assignée - ${data.title}`,
    getTitleForResponsable: (data) => `Tâche créée pour ${data.assigned_to_name}`,
    getTitleForEmployer: (data) => `Vous avez une nouvelle tâche: ${data.title}`,
    getDescription: (data) => data.description || 'Voir les détails de la tâche',
    getMetadata: (data) => ({
      task_id: data.id,
      assigned_to_id: data.assigned_to_id,
      reclamation_id: data.reclamation_id
    })
  },

  [ACTION_TYPES.TASK_COMPLETED]: {
    icon: 'CheckCircle2',
    color: '#10b981',
    getTitleForUser: (data) => 'Tâche complétée',
    getTitleForAdmin: (data) => `Tâche complétée - ${data.title}`,
    getTitleForResponsable: (data) => `${data.assigned_to_name} a terminé la tâche`,
    getTitleForEmployer: (data) => 'Tâche marquée comme complétée',
    getDescription: (data) => data.completion_notes || 'Tâche finalisée',
    getMetadata: (data) => ({
      task_id: data.id,
      completed_at: new Date().toISOString()
    })
  },

  [ACTION_TYPES.PAYMENT_COMPLETED]: {
    icon: 'CreditCard',
    color: '#06b6d4',
    getTitleForUser: (data) => `Paiement reçu: ${data.amount} TND`,
    getTitleForAdmin: (data) => `Paiement complété - ${data.amount} TND`,
    getTitleForResponsable: (data) => `Paiement validé pour ${data.reference}`,
    getTitleForEmployer: (data) => `Compensation reçue - ${data.amount} TND`,
    getDescription: (data) => `Transaction: ${data.transaction_id || 'N/A'}`,
    getMetadata: (data) => ({
      payment_id: data.id,
      amount: data.amount,
      reclamation_id: data.reclamation_id
    })
  },

  [ACTION_TYPES.MESSAGE_RECEIVED]: {
    icon: 'MessageSquare',
    color: '#06b6d4',
    getTitleForUser: (data) => `Nouveau message de ${data.sender_name}`,
    getTitleForAdmin: (data) => `Message sur ${data.reference}`,
    getTitleForResponsable: (data) => `Nouveau message - ${data.reference}`,
    getTitleForEmployer: (data) => `Nouveau message reçu`,
    getDescription: (data) => data.message_preview || 'Voir le message',
    getMetadata: (data) => ({
      message_id: data.id,
      reclamation_org_id: data.reclamation_org_id,
      sender_type: data.sender_type
    })
  }
};

class NotificationService {
  /**
   * Fetch notifications for current user
   */
  static async getNotifications(token, actorType, actorId, limit = 20, offset = 0) {
    try {
      const response = await fetch(
        `${API_BASE}/notifications?actor_type=${actorType}&actor_id=${actorId}&limit=${limit}&offset=${offset}`,
        {
          headers: { 'Authorization': `Bearer ${token}` }
        }
      );

      if (!response.ok) throw new Error('Failed to fetch notifications');
      const data = await response.json();
      return data.data?.notifications || [];
    } catch (error) {
      console.error('Error fetching notifications:', error);
      return [];
    }
  }

  /**
   * Mark notification as read
   */
  static async markAsRead(token, notificationId) {
    try {
      const response = await fetch(`${API_BASE}/notifications/${notificationId}/read`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      return response.ok;
    } catch (error) {
      console.error('Error marking notification as read:', error);
      return false;
    }
  }

  /**
   * Get unread notification count
   */
  static async getUnreadCount(token, actorType, actorId) {
    try {
      const response = await fetch(
        `${API_BASE}/notifications/unread-count?actor_type=${actorType}&actor_id=${actorId}`,
        {
          headers: { 'Authorization': `Bearer ${token}` }
        }
      );

      if (!response.ok) throw new Error('Failed to fetch unread count');
      const data = await response.json();
      return data.data?.unread_count || 0;
    } catch (error) {
      console.error('Error fetching unread count:', error);
      return 0;
    }
  }

  /**
   * Get notification template
   */
  static getTemplate(actionType) {
    return NOTIFICATION_TEMPLATES[actionType] || null;
  }

  /**
   * Format notification based on actor type
   */
  static formatNotification(notification, actorType) {
    let rawContent = notification.content || '';
    let parsedDescription = rawContent;
    let parsedSubject = notification.subject;

    // Parse JSON content if present (common in historical emails)
    if (rawContent && typeof rawContent === 'string' && rawContent.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(rawContent);
        if (parsed.html) {
          const plainText = parsed.html
            .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
            .replace(/<[^>]*>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          parsedDescription = plainText || parsed.subject || '';
        } else if (parsed.text) {
          parsedDescription = parsed.text;
        } else if (parsed.message) {
          parsedDescription = parsed.message;
        } else if (parsed.subject) {
          parsedDescription = parsed.subject;
        }
        
        if (parsed.subject && !parsedSubject) {
          parsedSubject = parsed.subject;
        }
      } catch (e) {
        // Use raw content if parsing fails
      }
    }

    // Truncate parsedDescription if too long
    if (parsedDescription && parsedDescription.length > 150) {
      parsedDescription = parsedDescription.substring(0, 147) + '...';
    }

    // Map database fields to what templates might expect
    const normalizedNotification = {
      ...notification,
      subject: parsedSubject,
      is_read: notification.status === 'read',
      reference: notification.reference || notification.reclamation_reference,
      description: parsedDescription,
      content: parsedDescription
    };

    const template = this.getTemplate(normalizedNotification.action_type);
    
    // Default/fallback values so notification is never blank
    let title = normalizedNotification.subject || 'Notification';
    let description = normalizedNotification.description || '';
    let icon = 'Bell';
    let color = '#6366f1';
    let metadata = {};

    if (template) {
      const titleGetter = template[`getTitleFor${this.capitalizeActorType(actorType)}`];
      if (titleGetter) {
        try {
          title = titleGetter(normalizedNotification) || title;
        } catch (e) {
          console.warn('Error rendering template title, falling back to subject:', e);
        }
      }
      
      if (template.getDescription) {
        try {
          description = template.getDescription(normalizedNotification) || description;
        } catch (e) {
          console.warn('Error rendering template description, falling back to content:', e);
        }
      }
      
      icon = template.icon || icon;
      color = template.color || color;
      
      if (template.getMetadata) {
        try {
          metadata = template.getMetadata(normalizedNotification) || metadata;
        } catch (e) {
          console.warn('Error rendering template metadata:', e);
        }
      }
    }

    return {
      ...normalizedNotification,
      title,
      description,
      icon,
      color,
      metadata
    };
  }

  /**
   * Format all notifications
   */
  static formatNotifications(notifications, actorType) {
    return notifications.map(notif => this.formatNotification(notif, actorType));
  }

  /**
   * Helper: capitalize actor type (user -> User, admin -> Admin)
   */
  static capitalizeActorType(actorType) {
    const map = {
      user: 'User',
      admin: 'Admin',
      responsable: 'Responsable',
      employer: 'Employer'
    };
    return map[actorType] || 'User';
  }

  /**
   * Create notification (backend will call this via API)
   */
  static async createNotification(data) {
    try {
      const response = await fetch(`${API_BASE}/admin/notifications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('adminToken') || localStorage.getItem('responsableToken')}`
        },
        body: JSON.stringify(data)
      });

      if (!response.ok) throw new Error('Failed to create notification');
      return response.json();
    } catch (error) {
      console.error('Error creating notification:', error);
      return null;
    }
  }
}

export default NotificationService;
