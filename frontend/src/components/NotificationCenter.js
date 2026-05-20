import React, { useState, useEffect } from 'react';
import { Bell, X, CheckCheck, Trash2, FileText, RefreshCw, CheckCircle, AlertCircle, ClipboardList, CreditCard, MessageSquare } from 'lucide-react';
import NotificationService, { ACTION_TYPES } from './notificationService';

// Icon map for dynamic icon rendering
const ICON_MAP = {
  FileText: <FileText size={16} />,
  RefreshCw: <RefreshCw size={16} />,
  CheckCircle: <CheckCircle size={16} />,
  X: <AlertCircle size={16} />,
  ClipboardList: <ClipboardList size={16} />,
  CheckCircle2: <CheckCircle size={16} />,
  CreditCard: <CreditCard size={16} />,
  MessageSquare: <MessageSquare size={16} />
};

/**
 * Dynamic Notification Component
 * Works for all 4 actors: user, admin, responsable, employer
 * Dynamically formats content based on action type and actor type
 */
function NotificationCenter({ token, actorType, actorId, userEmail }) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  // Fetch notifications on mount and set up polling
  useEffect(() => {
    fetchNotifications();
    // Poll for new notifications every 30 seconds
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [token, actorType, actorId]);

  // Fetch unread count when modal opens
  useEffect(() => {
    if (showNotifications) {
      fetchUnreadCount();
    }
  }, [showNotifications]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const notifs = await NotificationService.getNotifications(
        token,
        actorType,
        actorId,
        20,
        0
      );

      // Format notifications for the current actor
      const formattedNotifs = NotificationService.formatNotifications(notifs, actorType);
      setNotifications(formattedNotifs);

      // Count unread
      const unread = formattedNotifs.filter(n => !n.is_read).length;
      setUnreadCount(unread);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUnreadCount = async () => {
    try {
      const count = await NotificationService.getUnreadCount(token, actorType, actorId);
      setUnreadCount(count);
    } catch (error) {
      console.error('Error fetching unread count:', error);
    }
  };

  const handleMarkAsRead = async (notificationId) => {
    const success = await NotificationService.markAsRead(token, notificationId);
    if (success) {
      setNotifications(notifications.map(n =>
        n.id === notificationId ? { ...n, is_read: true } : n
      ));
      setUnreadCount(Math.max(0, unreadCount - 1));
    }
  };

  const handleMarkAllAsRead = async () => {
    const unreadNotifs = notifications.filter(n => !n.is_read);
    for (const notif of unreadNotifs) {
      await NotificationService.markAsRead(token, notif.id);
    }
    setNotifications(notifications.map(n => ({ ...n, is_read: true })));
    setUnreadCount(0);
  };

  const handleDelete = (notificationId) => {
    setNotifications(notifications.filter(n => n.id !== notificationId));
  };

  const getIconComponent = (iconName) => {
    return ICON_MAP[iconName] || <Bell size={16} />;
  };

  const getTimeAgo = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);

    if (seconds < 60) return 'À l\'instant';
    if (seconds < 3600) return `Il y a ${Math.floor(seconds / 60)}m`;
    if (seconds < 86400) return `Il y a ${Math.floor(seconds / 3600)}h`;
    return `Il y a ${Math.floor(seconds / 86400)}j`;
  };

  return (
    <>
      {/* Notification Bell Button */}
      <button
        className="rms-notifications-btn"
        onClick={() => setShowNotifications(!showNotifications)}
        style={{ position: 'relative' }}
        title="Notifications"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span
            className="rms-badge-notification"
            style={{
              position: 'absolute',
              top: '-8px',
              right: '-8px',
              background: '#ef4444',
              color: 'white',
              borderRadius: '50%',
              width: '24px',
              height: '24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '12px',
              fontWeight: 'bold'
            }}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Modal */}
      {showNotifications && (
        <div
          className="notification-modal-overlay"
          onClick={() => setShowNotifications(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 999,
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'flex-start',
            paddingTop: '70px'
          }}
        >
          <div
            className="notification-modal"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#0f172a',
              borderRadius: '12px',
              width: '400px',
              maxHeight: '600px',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
              marginRight: '20px',
              border: '1px solid rgba(255,255,255,0.1)'
            }}
          >
            {/* Header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '16px',
                borderBottom: '1px solid rgba(255,255,255,0.1)'
              }}
            >
              <h3 style={{ margin: 0, color: '#f8fafc', fontSize: '1.1rem', fontWeight: '600' }}>
                Notifications
              </h3>
              <button
                onClick={() => setShowNotifications(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: '4px'
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Action Bar */}
            {unreadCount > 0 && (
              <div
                style={{
                  display: 'flex',
                  gap: '8px',
                  padding: '12px 16px',
                  borderBottom: '1px solid rgba(255,255,255,0.1)',
                  background: 'rgba(99, 102, 241, 0.1)'
                }}
              >
                <button
                  onClick={handleMarkAllAsRead}
                  style={{
                    background: 'rgba(99, 102, 241, 0.3)',
                    border: '1px solid rgba(99, 102, 241, 0.5)',
                    color: '#a5b4fc',
                    padding: '6px 12px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    flex: 1,
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.background = 'rgba(99, 102, 241, 0.5)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.background = 'rgba(99, 102, 241, 0.3)';
                  }}
                >
                  <CheckCheck size={14} style={{ display: 'inline', marginRight: '4px' }} />
                  Marquer tout comme lu
                </button>
              </div>
            )}

            {/* Notifications List */}
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '0'
              }}
            >
              {loading ? (
                <div style={{ padding: '32px', textAlign: 'center', color: '#94a3b8' }}>
                  Chargement...
                </div>
              ) : notifications.length === 0 ? (
                <div style={{ padding: '32px', textAlign: 'center', color: '#64748b' }}>
                  <Bell size={32} style={{ margin: '0 auto 12px', opacity: 0.5 }} />
                  <p>Aucune notification</p>
                </div>
              ) : (
                notifications.map((notif) => (
                  <div
                    key={notif.id}
                    style={{
                      padding: '12px 16px',
                      borderBottom: '1px solid rgba(255,255,255,0.05)',
                      background: notif.is_read ? 'transparent' : 'rgba(99, 102, 241, 0.05)',
                      cursor: 'pointer',
                      transition: 'background 0.2s',
                      display: 'flex',
                      gap: '12px',
                      alignItems: 'flex-start'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = notif.is_read ? 'rgba(255,255,255,0.02)' : 'rgba(99, 102, 241, 0.1)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = notif.is_read ? 'transparent' : 'rgba(99, 102, 241, 0.05)';
                    }}
                    onClick={() => !notif.is_read && handleMarkAsRead(notif.id)}
                  >
                    {/* Icon */}
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '8px',
                        background: notif.color || '#6366f1',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                        flexShrink: 0,
                        opacity: 0.9
                      }}
                    >
                      {getIconComponent(notif.icon)}
                    </div>

                    {/* Content */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: '8px',
                          marginBottom: '4px'
                        }}
                      >
                        <h4
                          style={{
                            margin: 0,
                            fontSize: '0.9rem',
                            fontWeight: notif.is_read ? '500' : '700',
                            color: '#f1f5f9',
                            flex: 1
                          }}
                        >
                          {notif.title}
                        </h4>
                        {!notif.is_read && (
                          <div
                            style={{
                              width: '8px',
                              height: '8px',
                              borderRadius: '50%',
                              background: '#3b82f6',
                              flexShrink: 0
                            }}
                          />
                        )}
                      </div>

                      <p
                        style={{
                          margin: '0 0 6px 0',
                          fontSize: '0.8rem',
                          color: '#94a3b8',
                          lineHeight: '1.4'
                        }}
                      >
                        {notif.description}
                      </p>

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <span
                          style={{
                            fontSize: '0.75rem',
                            color: '#64748b'
                          }}
                        >
                          {getTimeAgo(notif.sent_at)}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(notif.id);
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#64748b',
                            cursor: 'pointer',
                            padding: '0',
                            opacity: 0.7,
                            transition: 'opacity 0.2s'
                          }}
                          onMouseEnter={(e) => { e.target.style.opacity = '1'; e.target.style.color = '#ef4444'; }}
                          onMouseLeave={(e) => { e.target.style.opacity = '0.7'; e.target.style.color = '#64748b'; }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            {notifications.length > 0 && (
              <div
                style={{
                  padding: '12px 16px',
                  borderTop: '1px solid rgba(255,255,255,0.1)',
                  textAlign: 'center'
                }}
              >
                <a
                  href={`/${actorType}/notifications`}
                  style={{
                    color: '#6366f1',
                    textDecoration: 'none',
                    fontSize: '0.85rem',
                    fontWeight: '500',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={(e) => { e.target.style.textDecoration = 'underline'; }}
                  onMouseLeave={(e) => { e.target.style.textDecoration = 'none'; }}
                >
                  Voir toutes les notifications
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default NotificationCenter;
