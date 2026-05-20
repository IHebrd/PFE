# Notification System Architecture Diagram

## System Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                          USER ACTION                                 │
│         (Create Reclamation, Change Status, etc.)                   │
└────────────────┬────────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      CONTROLLER                                      │
│  (reclamationController, taskController, etc.)                      │
│                                                                      │
│  1. Handle action                                                    │
│  2. Create/Update entity                                            │
│  3. Gather data (user, email, ids, etc.)                           │
│  4. Call NotificationHelper                                         │
└────────────────┬────────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────────┐
│              NotificationHelper (Backend Service)                    │
│                                                                      │
│  onReclamationCreated(data)                                         │
│  onReclamationStatusUpdated(data)                                   │
│  onTaskAssigned(data)                                               │
│  onPaymentCompleted(data)                                           │
│  etc.                                                                │
└────────────────┬────────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────────┐
│         Determine Recipients & Create Notifications                 │
│                                                                      │
│  - Query: Who should be notified?                                   │
│    * Admin users (always)                                           │
│    * Responsables (if assigned)                                     │
│    * Employers (if task assigned)                                   │
│    * Users (if relevant)                                            │
│  - For each recipient:                                              │
│    * Create record in emails_notifications table                   │
│    * Store: action_type, subject, content, recipient_type         │
└────────────────┬────────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────────┐
│            DATABASE - emails_notifications                          │
│                                                                      │
│  ┌───────────────────────────────────────────────────────────────┐ │
│  │ id | recipient_email | recipient_type | action_type | status │ │
│  │──────────────────────────────────────────────────────────────│ │
│  │ 1  | admin@test.com   | admin         | recl_created | sent  │ │
│  │ 2  | resp@test.com    | responsable   | recl_created | sent  │ │
│  │ 3  | user@test.com    | user          | status_upd   | sent  │ │
│  └───────────────────────────────────────────────────────────────┘ │
└────────────────┬────────────────────────────────────────────────────┘
                 │
                 ▼ (Frontend polls every 30 seconds)
┌─────────────────────────────────────────────────────────────────────┐
│      NotificationService.getNotifications() [Frontend]              │
│                                                                      │
│  Fetch from API:                                                    │
│  GET /api/notifications?actor_type=admin&actor_id=1                │
└────────────────┬────────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────────┐
│    NotificationService.formatNotifications() [Frontend]             │
│                                                                      │
│  For each notification:                                             │
│  1. Get action_type (e.g., "reclamation_created")                 │
│  2. Get template from NOTIFICATION_TEMPLATES                       │
│  3. Get title for actor_type:                                      │
│     template.getTitleForAdmin(data)  ←─ DYNAMIC!                  │
│     template.getTitleForUser(data)   ←─ DIFFERENT MESSAGE         │
│     template.getTitleForResponsable(data)                          │
│  4. Get icon and color from template                               │
│  5. Return formatted notification object                           │
└────────────────┬────────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────────┐
│          NotificationCenter Component [Frontend UI]                 │
│                                                                      │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  🔔 (3)  [Unread Badge]                                     │  │
│  │                                                               │  │
│  │  ┌──────────────────────────────────────────────────────────┐  │
│  │  │ Notifications                                   [✕]      │  │
│  │  ├──────────────────────────────────────────────────────────┤  │
│  │  │ [✓] Marquer tout comme lu                               │  │
│  │  ├──────────────────────────────────────────────────────────┤  │
│  │  │                                                           │  │
│  │  │ 🔵 Nouvelle réclamation de John                         │  │
│  │  │    $500 TND | 1h ago                                    │  │
│  │  │                                                           │  │
│  │  │ 🟢 Votre réclamation est en cours                       │  │
│  │  │    Changement de statut | 30m ago                       │  │
│  │  │                                                           │  │
│  │  │ 🟣 Vous avez une nouvelle tâche                         │  │
│  │  │    Voir les détails | 10m ago                           │  │
│  │  │                                                           │  │
│  │  └──────────────────────────────────────────────────────────┘  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

## Template Formatting Example

```
ACTION: reclamation_created
DATA: { 
  client_name: "John Doe", 
  reference: "REC-001",
  amount: 500 
}

RECIPIENT: ADMIN
───────────────────────────────────────
Icon:        FileText (Blue)
Title:       "Nouvelle réclamation de John Doe"
Description: "Voir les détails"
Badge:       Shows as unread

RECIPIENT: USER
───────────────────────────────────────
Icon:        FileText (Blue)
Title:       "Réclamation créée"
Description: "Voir les détails"
Badge:       Shows as unread

RECIPIENT: RESPONSABLE
───────────────────────────────────────
Icon:        FileText (Blue)
Title:       "Nouvelle réclamation assignée - REC-001"
Description: "Voir les détails"
Badge:       Shows as unread

RECIPIENT: EMPLOYER
───────────────────────────────────────
Icon:        FileText (Blue)
Title:       "Tâche : REC-001 assignée"
Description: "Voir les détails"
Badge:       Shows as unread
```

## Component Hierarchy

```
AdminLayout / UserLayout / ResponsableLayout / EmployerLayout
    │
    ├── AdminNavbar / UserNavbar / ResponsableNavbar / EmployerNavbar
    │       │
    │       └── NotificationCenter
    │               │
    │               ├── Bell Button (with badge)
    │               │
    │               └── Modal (when clicked)
    │                   ├── Header (Notifications, Close btn)
    │                   ├── Action Bar (Mark all as read)
    │                   ├── List
    │                   │   └── Notification Item (repeated)
    │                   │       ├── Icon (colored circle)
    │                   │       ├── Title (dynamic)
    │                   │       ├── Description (dynamic)
    │                   │       ├── Time (1h ago)
    │                   │       └── Delete btn
    │                   └── Footer (View all link)
    │
    └── Page Content (reclamations, tasks, etc.)
```

## Data Flow for Different Actors

### Admin User Perspective
```
User creates reclamation
         ↓
NotificationHelper detects action
         ↓
Queries: Who is the admin?
         ↓
Creates notification record with:
  - recipient_type: 'admin'
  - recipient_id: 1
  - action_type: 'reclamation_created'
         ↓
Admin opens app, clicks bell
         ↓
Frontend fetches: actor_type='admin', actor_id=1
         ↓
Gets template for 'reclamation_created'
         ↓
Calls: template.getTitleForAdmin(data)
         ↓
Shows: "Nouvelle réclamation de John - $500 TND"
```

### User Perspective
```
User creates reclamation
         ↓
NotificationHelper detects action
         ↓
Creates notification record with:
  - recipient_type: 'user'
  - recipient_id: 123
  - action_type: 'reclamation_created'
         ↓
User opens app, clicks bell
         ↓
Frontend fetches: actor_type='user', actor_id=123
         ↓
Gets template for 'reclamation_created'
         ↓
Calls: template.getTitleForUser(data)
         ↓
Shows: "Réclamation créée"
```

## Database Query Example

```sql
-- Get notifications for admin user
SELECT 
  id, 
  action_type, 
  subject, 
  status, 
  sent_at
FROM emails_notifications
WHERE recipient_type = 'admin' 
  AND recipient_id = 1
ORDER BY sent_at DESC
LIMIT 20;

-- Result:
-- id | action_type            | subject                     | status | sent_at
-- ---|------------------------|-----------------------------|--------|-------------------
-- 1  | reclamation_created    | Nouvelle réclamation...     | sent   | 2024-05-20 12:10
-- 2  | reclamation_created    | Nouvelle réclamation...     | sent   | 2024-05-20 12:05
-- 3  | reclamation_status_upd | Réclamation REC-001 - ...   | read   | 2024-05-20 11:45
```

## Key Design Principles

1. **Separation of Concerns**: 
   - Backend: Creates notifications and determines recipients
   - Frontend: Formats and displays based on actor

2. **Dynamic Content**:
   - Same action, different messages per actor
   - Template-driven approach
   - Easy to customize

3. **Scalability**:
   - Works for any number of actors
   - Easy to add new action types
   - Database-backed (persistent)

4. **User Experience**:
   - Real-time updates (polling)
   - Clear visual hierarchy
   - Time-relative dates ("1h ago")
   - Unread badges

---

**Visual Guide Complete** ✓
