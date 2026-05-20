# 📋 Notification System - Quick Reference Card

## Files at a Glance

```
FRONTEND
├── NotificationCenter.js          ← Main UI component
├── notificationService.js          ← Service & templates
└── *Navbar.js (×4)                 ← Updated with NotificationCenter

BACKEND
├── notificationController.js        ← HTTP handlers
├── notificationRoutes.js            ← Endpoints
├── notificationHelper.js            ← Triggers notifications
└── routes/index.js                 ← Register routes

DOCS
├── NOTIFICATION_SYSTEM_GUIDE.md
├── NOTIFICATION_SYSTEM_SUMMARY.md
├── NOTIFICATION_SYSTEM_ARCHITECTURE.md
├── NOTIFICATION_INTEGRATION_EXAMPLES.js
└── IMPLEMENTATION_CHECKLIST.md
```

## One-Minute Overview

**Problem**: How to show different notification messages to 4 different actor types?

**Solution**: Template-based formatting

**Flow**:
```
Action → Backend triggers notification → Stores in DB → Frontend fetches 
→ Formats based on actor type → Displays custom message
```

**Result**: Same action, 4 different notification messages

## Copy-Paste Integration Template

```javascript
// 1. Import at top of controller
const NotificationHelper = require('../utils/notificationHelper');

// 2. After creating/updating entity
const newReclamation = await Reclamation.create(data);

// 3. Get user data
const user = await User.findById(userId);

// 4. Trigger notification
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

// Done! ✓
```

## Available NotificationHelper Methods

| Method | Called When |
|--------|------------|
| `onReclamationCreated()` | User creates reclamation |
| `onReclamationStatusUpdated()` | Status changes |
| `onTaskAssigned()` | Task assigned to employer |
| `onTaskCompleted()` | Task marked complete |
| `onPaymentCompleted()` | Payment processed |
| `onMessageReceived()` | New message sent |

## What Each Actor Sees

### Same Action: "Reclamation Created"

```
ADMIN:
  "Nouvelle réclamation de John Doe"
  → Alert that new complaint filed

USER (John Doe):
  "Réclamation créée"
  → Confirmation their complaint was received

RESPONSABLE:
  "Nouvelle réclamation assignée - REC-001"
  → Notification to handle it

EMPLOYER:
  "Tâche : REC-001 assignée"
  → New work task assigned
```

## Frontend Usage

```javascript
// In any navbar component:
import NotificationCenter from './NotificationCenter';

<NotificationCenter 
  token={localStorage.getItem('adminToken')}
  actorType="admin"
  actorId={adminUser.id}
  userEmail={adminUser.email}
/>
```

That's it! The component:
- Shows bell icon ✓
- Fetches notifications ✓
- Formats them ✓
- Displays modal ✓
- Handles marks/deletes ✓

## Action Types Available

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

## Database Info

**Table**: `emails_notifications` (already exists)

**Key fields**:
- `recipient_type` - Who receives (user/admin/responsable/employer)
- `recipient_id` - Their ID
- `action_type` - What happened
- `subject` - Email subject (also displayed)
- `status` - sent/read/failed

## API Endpoints

```bash
# Get notifications
curl -H "Authorization: Bearer TOKEN" \
  http://localhost:5000/api/notifications?actor_type=admin&actor_id=1

# Mark as read
curl -X PUT -H "Authorization: Bearer TOKEN" \
  http://localhost:5000/api/notifications/5/read

# Delete
curl -X DELETE -H "Authorization: Bearer TOKEN" \
  http://localhost:5000/api/notifications/5
```

## Customizing Messages

Edit `NOTIFICATION_TEMPLATES` in `notificationService.js`:

```javascript
[ACTION_TYPES.RECLAMATION_CREATED]: {
  icon: 'FileText',
  color: '#3b82f6',
  
  // Change these for different messages:
  getTitleForAdmin: (data) => `Custom title: ${data.reference}`,
  getTitleForUser: (data) => 'Custom user title',
  getTitleForResponsable: (data) => 'Custom resp title',
  getTitleForEmployer: (data) => 'Custom emp title',
  
  getDescription: (data) => 'Custom description',
  getMetadata: (data) => ({ /* metadata */ })
}
```

## Testing Checklist

- [ ] Click notification bell → see modal
- [ ] Create reclamation → notification appears
- [ ] Mark as read → unread badge decreases
- [ ] Delete notification → removed from list
- [ ] Switch actor type → different messages
- [ ] Refresh page → notifications persist
- [ ] Modal closes on background click
- [ ] "See all" link navigates correctly

## Common Issues & Fixes

| Issue | Fix |
|-------|-----|
| Notifications not appearing | Check NotificationHelper is called |
| Bell shows, but no modal | Check token is valid |
| Messages same for all actors | Check formatNotifications() is called |
| Unread badge stuck | Check markAsRead() endpoint |
| Modal not responsive | Check CSS media queries |

## Next Integration Steps

1. **Find controllers where actions occur:**
   - `reclamationController.js` - Add 2 helpers
   - `taskController.js` - Add 2 helpers
   - `paymentController.js` - Add 1 helper
   - `messageController.js` - Add 1 helper

2. **Copy NotificationHelper calls:**
   - Use examples from `NOTIFICATION_INTEGRATION_EXAMPLES.js`
   - Paste after action is saved to DB

3. **Test:**
   - Perform action
   - Check bell icon
   - Verify message is correct for your role

4. **Deploy:**
   - All changes are backward compatible
   - No breaking changes
   - Can roll back easily

## Files to Read

**For implementation**: `NOTIFICATION_INTEGRATION_EXAMPLES.js`

**For API details**: `NOTIFICATION_SYSTEM_GUIDE.md`

**For architecture**: `NOTIFICATION_SYSTEM_ARCHITECTURE.md`

**For checklist**: `IMPLEMENTATION_CHECKLIST.md`

---

**That's everything you need to know!** 🚀

Start with: Copy one method from `NOTIFICATION_INTEGRATION_EXAMPLES.js` into a controller
