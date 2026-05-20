/**
 * INTEGRATION EXAMPLES
 * 
 * Copy and paste these examples into your existing controllers
 * to activate notifications for different actions
 */

// =========================================================
// EXAMPLE 1: Reclamation Controller - After Creating Reclamation
// =========================================================

const NotificationHelper = require('../utils/notificationHelper');

async createReclamation(req, res) {
  try {
    // ... existing reclamation creation code ...
    
    const newReclamation = await Reclamation.create(reclamationData);
    
    // GET USER INFO FOR NOTIFICATION
    const user = await User.findById(userId);
    
    // TRIGGER NOTIFICATIONS
    await NotificationHelper.onReclamationCreated({
      id: newReclamation.id,
      reference: newReclamation.reference,
      user_id: userId,
      user_email: user.email,
      user_name: `${user.first_name} ${user.last_name}`,
      organization_ids: req.body.organization_ids || [],
      description: newReclamation.description,
      type: newReclamation.type,
      amount: newReclamation.amount
    });

    res.status(201).json({
      success: true,
      data: { reclamation: newReclamation }
    });
  } catch (error) {
    console.error('Error creating reclamation:', error);
    res.status(500).json({ success: false, error: { message: error.message } });
  }
}


// =========================================================
// EXAMPLE 2: Responsable Controller - After Changing Status
// =========================================================

async updateReclamationStatus(req, res) {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    // ... existing status update code ...
    
    const reclamationOrg = await ReclamationOrganization.findById(id);
    const oldStatus = reclamationOrg.status;
    const updated = await ReclamationOrganization.updateStatus(id, status, notes);

    // GET RECLAMATION AND USER INFO
    const reclamation = await Reclamation.findById(reclamationOrg.reclamation_id);
    const user = await User.findById(reclamation.user_id);

    // TRIGGER NOTIFICATIONS
    await NotificationHelper.onReclamationStatusUpdated({
      reclamation_id: reclamationOrg.reclamation_id,
      reclamation_reference: reclamation.reference,
      old_status: oldStatus,
      new_status: status,
      changed_by_type: 'responsable',
      changed_by_id: responsableId,
      comment: notes,
      user_id: reclamation.user_id,
      user_email: user.email,
      user_name: reclamation.client_name
    });

    res.json({ success: true, data: { reclamation: updated } });
  } catch (error) {
    console.error('Error updating status:', error);
    res.status(500).json({ success: false, error: { message: error.message } });
  }
}


// =========================================================
// EXAMPLE 3: Task Controller - After Assigning Task
// =========================================================

async createTask(req, res) {
  try {
    const { title, description, assigned_to_id, reclamation_id } = req.body;

    // ... existing task creation code ...
    
    const newTask = await Task.create(taskData);

    // GET EMPLOYER INFO
    const employer = await Employer.findById(assigned_to_id);

    // TRIGGER NOTIFICATIONS
    await NotificationHelper.onTaskAssigned({
      id: newTask.id,
      title: newTask.title,
      description: newTask.description,
      assigned_to_id: assigned_to_id,
      assigned_to_email: employer.email,
      assigned_to_name: `${employer.first_name} ${employer.last_name}`,
      reclamation_id: reclamation_id,
      created_by_type: 'responsable',
      created_by_id: responsableId
    });

    res.status(201).json({
      success: true,
      data: { task: newTask }
    });
  } catch (error) {
    console.error('Error creating task:', error);
    res.status(500).json({ success: false, error: { message: error.message } });
  }
}


// =========================================================
// EXAMPLE 4: Task Controller - After Completing Task
// =========================================================

async completeTask(req, res) {
  try {
    const { id } = req.params;
    const { completion_notes } = req.body;

    // ... existing task completion code ...
    
    const updatedTask = await Task.update(id, {
      status: 'completed',
      completion_notes: completion_notes,
      completed_at: new Date()
    });

    const task = await Task.findById(id);
    const employer = await Employer.findById(task.assigned_to_id);

    // TRIGGER NOTIFICATIONS
    await NotificationHelper.onTaskCompleted({
      id: task.id,
      title: task.title,
      assigned_to_id: task.assigned_to_id,
      assigned_to_name: `${employer.first_name} ${employer.last_name}`,
      reclamation_id: task.reclamation_id,
      completion_notes: completion_notes
    });

    res.json({ success: true, data: { task: updatedTask } });
  } catch (error) {
    console.error('Error completing task:', error);
    res.status(500).json({ success: false, error: { message: error.message } });
  }
}


// =========================================================
// EXAMPLE 5: Payment Controller - After Payment Completion
// =========================================================

async completePayment(req, res) {
  try {
    const { payment_id } = req.params;
    const { transaction_id, amount } = req.body;

    // ... existing payment completion code ...
    
    const payment = await Payment.findById(payment_id);
    const reclamation = await Reclamation.findById(payment.reclamation_id);
    const user = await User.findById(reclamation.user_id);

    const updatedPayment = await Payment.update(payment_id, {
      status: 'completed',
      transaction_id: transaction_id
    });

    // TRIGGER NOTIFICATIONS
    await NotificationHelper.onPaymentCompleted({
      id: payment.id,
      amount: payment.amount,
      reclamation_id: payment.reclamation_id,
      user_id: reclamation.user_id,
      user_email: user.email,
      user_name: `${user.first_name} ${user.last_name}`,
      transaction_id: transaction_id
    });

    res.json({ success: true, data: { payment: updatedPayment } });
  } catch (error) {
    console.error('Error completing payment:', error);
    res.status(500).json({ success: false, error: { message: error.message } });
  }
}


// =========================================================
// EXAMPLE 6: Message Controller - After Sending Message
// =========================================================

async sendMessage(req, res) {
  try {
    const { reclamation_org_id, message } = req.body;
    const sender_id = req.user.id;
    const sender_type = req.user.type; // 'user', 'responsable', or 'employer'

    // ... existing message creation code ...
    
    const newMessage = await ReclamationMessage.create({
      reclamation_org_id,
      sender_type,
      sender_id,
      message
    });

    // GET SENDER INFO
    let senderModel = sender_type === 'user' ? User : 
                     sender_type === 'responsable' ? Responsable : Employer;
    const sender = await senderModel.findById(sender_id);

    // GET RECLAMATION INFO
    const reclamationOrg = await ReclamationOrganization.findById(reclamation_org_id);
    const reclamation = await Reclamation.findById(reclamationOrg.reclamation_id);

    // TRIGGER NOTIFICATIONS
    await NotificationHelper.onMessageReceived({
      message_id: newMessage.id,
      reclamation_org_id,
      sender_type,
      sender_id,
      sender_name: `${sender.first_name} ${sender.last_name}`,
      message_preview: message.substring(0, 100),
      reclamation_id: reclamationOrg.reclamation_id
    });

    res.status(201).json({
      success: true,
      data: { message: newMessage }
    });
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ success: false, error: { message: error.message } });
  }
}


// =========================================================
// STEP-BY-STEP INTEGRATION CHECKLIST
// =========================================================

/*
1. ✓ Copy NotificationHelper import to top of controller:
   const NotificationHelper = require('../utils/notificationHelper');

2. ✓ After creating/updating entity, gather required data

3. ✓ Call appropriate NotificationHelper method with data object

4. ✓ Ensure all required fields are included in data object

5. ✓ Test by:
   - Performing action in application
   - Opening notification bell in navbar
   - Verifying notification appears with correct formatting

6. ✓ Optional: Integrate with existing email system for email notifications

TIPS:
- Extract model data before calling helper (User, Employer, etc.)
- Include email and name for proper notification content
- Add try-catch around helper calls (non-critical, shouldn't break main flow)
- Test with different actor types to verify formatting works correctly
*/
