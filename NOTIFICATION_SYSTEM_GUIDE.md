# Dynamic Notification System Documentation

## Overview

The notification system is a **fully dynamic, actor-aware** system that automatically formats notification content based on:
1. **Action Type** (what happened)
2. **Actor Type** (who triggered it: user, admin, responsable, employer)
3. **Recipient Type** (who receives it: user, admin, responsable, employer)

## Architecture

### Frontend Components

#### 1. **NotificationCenter Component** (`NotificationCenter.js`)
- Reusable notification UI component
- Works for all 4 actors
- Features:
  - Real-time notification bell with unread count
  - Dynamic modal with formatted notifications
  - Mark as read/Mark all as read functionality
  - Delete notifications
  - 30-second polling for new notifications

**Usage:**
```jsx
import NotificationCenter from './components/NotificationCenter';

<NotificationCenter 
  token={token}
  actorType="admin"  // or "user", "responsable", "employer"
  actorId={userId}
  userEmail={userEmail}
/>
```

#### 2. **Notification Service** (`notificationService.js`)
- Centralized service for all notification operations
- Handles API calls and notification formatting
- Provides action type definitions and templates

**Key Methods:**
```javascript
// Fetch notifications
NotificationService.getNotifications(token, actorType, actorId, limit, offset)

// Get unread count
NotificationService.getUnreadCount(token, actorType, actorId)

// Mark notification as read
NotificationService.markAsRead(token, notificationId)

// Format notifications for specific actor
NotificationService.formatNotification(notification, actorType)
```

**Action Types Available:**
```javascript
RECLAMATION_CREATED
RECLAMATION_STATUS_UPDATED
RECLAMATION_VALIDATED
RECLAMATION_REJECTED
TASK_ASSIGNED
TASK_COMPLETED
TASK_FAILED
PAYMENT_INITIATED
PAYMENT_COMPLETED
MESSAGE_RECEIVED
ORGANIZATION_ASSIGNED
```

### Backend Components

#### 1. **Notification Controller** (`notificationController.js`)
- Handles HTTP requests for notifications
- Gets notifications for actor
- Marks as read
- Deletes notifications

**Endpoints:**
```
GET    /api/notifications?actor_type=user&actor_id=1&limit=20&offset=0
GET    /api/notifications/unread-count?actor_type=admin&actor_id=1
PUT    /api/notifications/:id/read
DELETE /api/notifications/:id
POST   /api/notifications (create notification)
```

#### 2. **Notification Helper** (`notificationHelper.js`)
- Utility functions that trigger notifications when actions occur
- Called from other controllers when important events happen

**Available Methods:**
```javascript
NotificationHelper.onReclamationCreated(reclamationData)
NotificationHelper.onReclamationStatusUpdated(statusData)
NotificationHelper.onTaskAssigned(taskData)
NotificationHelper.onTaskCompleted(taskData)
NotificationHelper.onPaymentCompleted(paymentData)
NotificationHelper.onMessageReceived(messageData)
```

## How to Integrate Notifications

### Step 1: Use NotificationCenter in Navbar
All navbar components already updated:
- `AdminNavbar.js` ✓
- `UserNavbar.js` ✓
- `ResponsableNavbar.js` ✓
- `EmployerNavbar.js` ✓

### Step 2: Trigger Notifications When Actions Occur

**Example: When user creates a reclamation**

In `reclamationController.js`:
```javascript
const NotificationHelper = require('../utils/notificationHelper');

async createReclamation(req, res) {
  // ... create reclamation code ...
  const newReclamation = await Reclamation.create(reclamationData);
  
  // Trigger notifications
  await NotificationHelper.onReclamationCreated({
    id: newReclamation.id,
    reference: newReclamation.reference,
    user_id: userId,
    user_email: userEmail,
    user_name: userName,
    organization_ids: organizationIds,
    description: newReclamation.description,
    type: newReclamation.type,
    amount: newReclamation.amount
  });
  
  res.json({ success: true, data: { reclamation: newReclamation } });
}
```

**Example: When responsable changes status**

In `responsableController.js`:
```javascript
const NotificationHelper = require('../utils/notificationHelper');

async updateReclamationStatus(req, res) {
  const { status, notes } = req.body;
  
  // ... update status code ...
  const updated = await ReclamationOrganization.updateStatus(id, status, notes);
  
  // Trigger notifications
  await NotificationHelper.onReclamationStatusUpdated({
    reclamation_id: reclamation.reclamation_id,
    reclamation_reference: reclamation.reference,
    old_status: oldStatus,
    new_status: status,
    changed_by_type: 'responsable',
    changed_by_id: responsableId,
    comment: notes,
    user_id: reclamation.user_id,
    user_email: reclamation.user_email,
    user_name: reclamation.client_name
  });
  
  res.json({ success: true, data: { reclamation: updated } });
}
```

## How Formatting Works

### Template System

Each action type has a template that defines:
- Icon to display
- Color to use
- Different titles for each actor type
- Description
- Metadata

**Example Template:**
```javascript
[ACTION_TYPES.RECLAMATION_CREATED]: {
  icon: 'FileText',
  color: '#3b82f6',
  
  // Different titles for each actor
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
}
```

### Automatic Formatting

When fetching notifications, they're automatically formatted based on recipient:

```javascript
// Frontend automatically formats
const formattedNotifs = NotificationService.formatNotifications(
  rawNotifications,
  actorType  // "user", "admin", "responsable", "employer"
);

// Result: notification has custom title, description, icon for that actor
```

## Database Schema

Notifications stored in `emails_notifications` table:
```sql
- id: SERIAL PRIMARY KEY
- recipient_email: VARCHAR(100)
- recipient_type: email_recipient_type (user|admin|responsable|employer)
- recipient_id: INTEGER
- action_type: VARCHAR(50) (e.g., 'reclamation_created')
- subject: VARCHAR(255)
- content: TEXT
- status: VARCHAR(20) (sent|read|failed)
- sent_at: TIMESTAMP
- reclamation_id: INTEGER (optional)
- task_id: INTEGER (optional)
```

## Adding New Action Types

To add a new action type:

### 1. Add to `ACTION_TYPES` in `notificationService.js`:
```javascript
NEW_ACTION_TYPE: 'new_action_type'
```

### 2. Add template to `NOTIFICATION_TEMPLATES`:
```javascript
[ACTION_TYPES.NEW_ACTION_TYPE]: {
  icon: 'IconName',
  color: '#color',
  getTitleForUser: (data) => 'Title for user',
  getTitleForAdmin: (data) => 'Title for admin',
  getTitleForResponsable: (data) => 'Title for responsable',
  getTitleForEmployer: (data) => 'Title for employer',
  getDescription: (data) => 'Description text',
  getMetadata: (data) => ({ /* metadata */ })
}
```

### 3. Add helper method in `notificationHelper.js`:
```javascript
static async onNewActionType(actionData) {
  // Send notifications logic
}
```

### 4. Call from relevant controller:
```javascript
const NotificationHelper = require('../utils/notificationHelper');
await NotificationHelper.onNewActionType(actionData);
```

## Features

✅ **Dynamic Content** - Different messages for each actor type  
✅ **Real-time UI** - Bell icon with unread badge  
✅ **Auto-polling** - Updates every 30 seconds  
✅ **Mark as Read** - Single and batch marking  
✅ **Delete Notifications** - Clean up old notifications  
✅ **Responsive Design** - Works on mobile/tablet  
✅ **Icon Support** - 8+ icon types with colors  
✅ **Time Formatting** - "1h ago", "2m ago", etc.  

## Next Steps

1. **Integrate into existing controllers:**
   - Add `NotificationHelper` calls when actions occur
   - Pass relevant data to notification helpers

2. **Test notifications:**
   - Create reclamation → check notifications
   - Change status → verify notifications
   - Create task → check notifications

3. **Customize templates:**
   - Adjust action types as needed
   - Add more specific templates
   - Customize icons and colors

4. **Email Integration (Optional):**
   - Configure Nodemailer in existing system
   - Set up email templates
   - Send emails alongside in-app notifications
