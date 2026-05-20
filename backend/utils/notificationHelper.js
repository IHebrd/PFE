/**
 * Notification Helper
 * Utility functions for triggering notifications when user actions occur
 */

const EmailNotification = require('../models/EmailNotification');

class NotificationHelper {
  /**
   * Trigger notification when user creates a reclamation
   * Notify: Admin, relevant Responsables, relevant Employers
   */
  static async onReclamationCreated(reclamationData) {
    try {
      const {
        id,
        reference,
        user_id,
        user_email,
        user_name,
        organization_ids,
        description,
        type,
        amount
      } = reclamationData;

      // Fetch admin users
      const db = require('../config/database');
      const admins = await db.query('SELECT id, email FROM admin');
      
      // Create notifications for admins
      for (const admin of admins.rows) {
        await EmailNotification.create({
          recipient_email: admin.email,
          recipient_type: 'admin',
          recipient_id: admin.id,
          action_type: 'reclamation_created',
          subject: `Nouvelle réclamation: ${reference}`,
          content: `${user_name} a créé une réclamation. Montant: ${amount} TND`,
          reclamation_id: id,
          status: 'sent'
        });
      }

      // Notify relevant responsables and employers through organizations
      if (organization_ids && organization_ids.length > 0) {
        const orgs = await db.query(
          'SELECT id, responsable_id FROM organizations WHERE id = ANY($1)',
          [organization_ids]
        );

        for (const org of orgs.rows) {
          if (org.responsable_id) {
            const responsable = await db.query(
              'SELECT id, email FROM responsable WHERE id = $1',
              [org.responsable_id]
            );
            
            if (responsable.rows.length > 0) {
              await EmailNotification.create({
                recipient_email: responsable.rows[0].email,
                recipient_type: 'responsable',
                recipient_id: responsable.rows[0].id,
                action_type: 'reclamation_created',
                subject: `Nouvelle réclamation assignée: ${reference}`,
                content: description,
                reclamation_id: id,
                status: 'sent'
              });
            }
          }
        }
      }

      return true;
    } catch (error) {
      console.error('Error triggering reclamation_created notification:', error);
      return false;
    }
  }

  /**
   * Trigger notification when reclamation status is updated
   * Notify: User, Admin, Responsables, Employers
   */
  static async onReclamationStatusUpdated(statusData) {
    try {
      const {
        reclamation_id,
        reclamation_reference,
        old_status,
        new_status,
        changed_by_type,
        changed_by_id,
        comment,
        user_id,
        user_email,
        user_name
      } = statusData;

      const db = require('../config/database');

      // Notify the user who created the reclamation
      if (user_id && user_email) {
        await EmailNotification.create({
          recipient_email: user_email,
          recipient_type: 'user',
          recipient_id: user_id,
          action_type: 'reclamation_status_updated',
          subject: `Votre réclamation ${reclamation_reference} - Mise à jour de statut`,
          content: `Statut: ${old_status} → ${new_status}. ${comment || ''}`,
          reclamation_id,
          status: 'sent'
        });
      }

      // Notify admins
      const admins = await db.query('SELECT id, email FROM admin');
      for (const admin of admins.rows) {
        await EmailNotification.create({
          recipient_email: admin.email,
          recipient_type: 'admin',
          recipient_id: admin.id,
          action_type: 'reclamation_status_updated',
          subject: `Réclamation ${reclamation_reference} - ${new_status}`,
          content: comment || `Changement de statut: ${old_status} → ${new_status}`,
          reclamation_id,
          status: 'sent'
        });
      }

      return true;
    } catch (error) {
      console.error('Error triggering reclamation_status_updated notification:', error);
      return false;
    }
  }

  /**
   * Trigger notification when task is assigned
   * Notify: Employer, Admin, Responsable
   */
  static async onTaskAssigned(taskData) {
    try {
      const {
        id,
        title,
        description,
        assigned_to_id,
        assigned_to_email,
        assigned_to_name,
        reclamation_id,
        reclamation_reference,
        created_by_type,
        created_by_id
      } = taskData;

      const db = require('../config/database');

      // Notify employer
      if (assigned_to_email) {
        await EmailNotification.create({
          recipient_email: assigned_to_email,
          recipient_type: 'employer',
          recipient_id: assigned_to_id,
          action_type: 'task_assigned',
          subject: `Nouvelle tâche: ${title}`,
          content: description,
          task_id: id,
          reclamation_id,
          status: 'sent'
        });
      }

      // Notify admins
      const admins = await db.query('SELECT id, email FROM admin');
      for (const admin of admins.rows) {
        await EmailNotification.create({
          recipient_email: admin.email,
          recipient_type: 'admin',
          recipient_id: admin.id,
          action_type: 'task_assigned',
          subject: `Tâche assignée: ${title}`,
          content: `Assignée à ${assigned_to_name}`,
          task_id: id,
          reclamation_id,
          status: 'sent'
        });
      }

      return true;
    } catch (error) {
      console.error('Error triggering task_assigned notification:', error);
      return false;
    }
  }

  /**
   * Trigger notification when task is completed
   * Notify: Responsable, Admin
   */
  static async onTaskCompleted(taskData) {
    try {
      const {
        id,
        title,
        assigned_to_id,
        assigned_to_name,
        reclamation_id,
        reclamation_reference,
        completion_notes
      } = taskData;

      const db = require('../config/database');

      // Notify admins
      const admins = await db.query('SELECT id, email FROM admin');
      for (const admin of admins.rows) {
        await EmailNotification.create({
          recipient_email: admin.email,
          recipient_type: 'admin',
          recipient_id: admin.id,
          action_type: 'task_completed',
          subject: `Tâche complétée: ${title}`,
          content: `Par ${assigned_to_name}. ${completion_notes || ''}`,
          task_id: id,
          reclamation_id,
          status: 'sent'
        });
      }

      // Notify responsables
      const responsables = await db.query('SELECT id, email FROM responsable');
      for (const resp of responsables.rows) {
        await EmailNotification.create({
          recipient_email: resp.email,
          recipient_type: 'responsable',
          recipient_id: resp.id,
          action_type: 'task_completed',
          subject: `Tâche complétée: ${title}`,
          content: completion_notes || 'Tâche finalisée',
          task_id: id,
          reclamation_id,
          status: 'sent'
        });
      }

      return true;
    } catch (error) {
      console.error('Error triggering task_completed notification:', error);
      return false;
    }
  }

  /**
   * Trigger notification when payment is completed
   * Notify: User, Admin, Responsable, Employer
   */
  static async onPaymentCompleted(paymentData) {
    try {
      const {
        id,
        amount,
        reclamation_id,
        user_id,
        user_email,
        user_name,
        transaction_id
      } = paymentData;

      const db = require('../config/database');

      // Notify user
      if (user_email) {
        await EmailNotification.create({
          recipient_email: user_email,
          recipient_type: 'user',
          recipient_id: user_id,
          action_type: 'payment_completed',
          subject: `Paiement reçu: ${amount} TND`,
          content: `Transaction ID: ${transaction_id}`,
          reclamation_id,
          status: 'sent'
        });
      }

      // Notify admins
      const admins = await db.query('SELECT id, email FROM admin');
      for (const admin of admins.rows) {
        await EmailNotification.create({
          recipient_email: admin.email,
          recipient_type: 'admin',
          recipient_id: admin.id,
          action_type: 'payment_completed',
          subject: `Paiement complété - ${amount} TND`,
          content: `De ${user_name}`,
          reclamation_id,
          status: 'sent'
        });
      }

      return true;
    } catch (error) {
      console.error('Error triggering payment_completed notification:', error);
      return false;
    }
  }

  /**
   * Trigger notification for new message
   * Notify: Relevant parties (depends on who sent the message)
   */
  static async onMessageReceived(messageData) {
    try {
      const {
        message_id,
        reclamation_org_id,
        sender_type,
        sender_id,
        sender_name,
        message_preview,
        reclamation_id
      } = messageData;

      const db = require('../config/database');

      // Determine recipients based on sender type
      let recipients = [];

      if (sender_type === 'user') {
        // Notify responsables, admins
        const admins = await db.query('SELECT id, email FROM admin');
        recipients = admins.rows.map(r => ({
          email: r.email,
          type: 'admin',
          id: r.id
        }));
      } else if (sender_type === 'responsable') {
        // Notify user
        const reclamation = await db.query(
          'SELECT user_id FROM reclamations WHERE id = $1',
          [reclamation_id]
        );
        if (reclamation.rows.length > 0) {
          const user = await db.query(
            'SELECT id, email FROM "user" WHERE id = $1',
            [reclamation.rows[0].user_id]
          );
          if (user.rows.length > 0) {
            recipients.push({
              email: user.rows[0].email,
              type: 'user',
              id: user.rows[0].id
            });
          }
        }
      } else if (sender_type === 'employer') {
        // Notify admin and responsables
        const admins = await db.query('SELECT id, email FROM admin');
        recipients = admins.rows.map(r => ({
          email: r.email,
          type: 'admin',
          id: r.id
        }));
      }

      // Send notifications
      for (const recipient of recipients) {
        await EmailNotification.create({
          recipient_email: recipient.email,
          recipient_type: recipient.type,
          recipient_id: recipient.id,
          action_type: 'message_received',
          subject: `Nouveau message de ${sender_name}`,
          content: message_preview,
          reclamation_id,
          status: 'sent'
        });
      }

      return true;
    } catch (error) {
      console.error('Error triggering message_received notification:', error);
      return false;
    }
  }
}

module.exports = NotificationHelper;
