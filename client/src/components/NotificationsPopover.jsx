import React, { useState, useEffect } from 'react';
import { Bell, Check } from 'lucide-react';
import api from '../api/client';
import { useSocket } from '../context/SocketContext';
import { formatDistanceToNow } from 'date-fns';

export default function NotificationsPopover() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const { socket } = useSocket();

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    if (!socket) return;

    const handleNotification = (notif) => {
      setNotifications((prev) => [notif, ...prev]);
      setUnreadCount((c) => c + 1);
    };

    socket.on('notification_received', handleNotification);
    return () => {
      socket.off('notification_received', handleNotification);
    };
  }, [socket]);

  const markAllRead = async () => {
    try {
      await api.post('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (e) {
      console.error(e);
    }
  };

  const markSingleRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        className="relative w-10 h-10 flex items-center justify-center text-ink-secondary hover:text-ink-primary hover:bg-subtle rounded transition-colors"
        title="Notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 bg-[#E04E2A] text-white font-mono text-[9px] font-semibold min-w-[16px] h-4 px-1 rounded flex items-center justify-center tabular-nums z-10">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-1.5 w-80 bg-white border border-border-strong rounded-md shadow-popover z-50 overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-hairline flex items-center justify-between bg-subtle">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-ink-primary">Notifications</span>
                {unreadCount > 0 && (
                  <span className="font-mono text-[10px] font-semibold bg-signal-tint text-signal border border-signal/20 px-1.5 py-0.5 rounded tabular-nums">
                    {unreadCount} new
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="text-[11px] text-status-progress hover:underline font-medium flex items-center gap-1"
                >
                  <Check className="w-3 h-3" />
                  <span>Mark all read</span>
                </button>
              )}
            </div>

            <div className="max-h-72 overflow-y-auto divide-y divide-hairline">
              {notifications.length === 0 ? (
                <div className="py-10 text-center text-xs text-ink-muted">
                  All caught up. No notifications.
                </div>
              ) : (
                notifications.map((n) => (
                  <button
                    type="button"
                    key={n.id}
                    onClick={() => !n.read && markSingleRead(n.id)}
                    className={`w-full text-left p-3 text-xs transition-colors hover:bg-canvas ${
                      !n.read ? 'bg-signal-tint/40' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-ink-primary">{n.title}</div>
                      <span className="font-mono text-[10px] text-ink-muted shrink-0">
                        {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="text-ink-secondary text-[11px] mt-1 leading-relaxed">{n.message}</p>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
