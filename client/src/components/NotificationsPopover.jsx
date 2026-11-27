import React, { useState, useEffect } from 'react';
import { Bell, Check, ExternalLink } from 'lucide-react';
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
      setNotifications(res.data.notifications);
      setUnreadCount(res.data.unreadCount);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    if (!socket) return;

    socket.on('notification_received', (notif) => {
      setNotifications(prev => [notif, ...prev]);
      setUnreadCount(c => c + 1);
    });

    return () => {
      socket.off('notification_received');
    };
  }, [socket]);

  const markAllRead = async () => {
    try {
      await api.post('/notifications/read-all');
      setNotifications(notifications.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (e) {
      console.error(e);
    }
  };

  const markSingleRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications(notifications.map(n => n.id === id ? ({ ...n, read: true }) : n));
      setUnreadCount(c => Math.max(0, c - 1));
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative p-1.5 text-ink-subtle hover:text-ink hover:bg-surface-2 rounded-md transition"
        title="Notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-brand text-white font-mono text-[9px] w-4 h-4 rounded-full flex items-center justify-center ring-2 ring-surface-1">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-80 bg-surface-2 border border-hairline-strong rounded-xl shadow-elevated z-50 overflow-hidden animate-in fade-in duration-150">
            <div className="px-3 py-2.5 border-b border-hairline flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className="text-xs font-semibold text-ink">Notifications</span>
                {unreadCount > 0 && (
                  <span className="bg-brand/20 text-brand text-[10px] font-mono px-1.5 py-0.2 rounded">
                    {unreadCount} new
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  onClick={markAllRead}
                  className="text-[11px] text-ink-subtle hover:text-brand flex items-center space-x-1"
                >
                  <Check className="w-3 h-3" />
                  <span>Mark all read</span>
                </button>
              )}
            </div>

            <div className="max-h-72 overflow-y-auto divide-y divide-hairline">
              {notifications.length === 0 ? (
                <div className="py-8 text-center text-xs text-ink-subtle">
                  No notifications yet
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => !n.read && markSingleRead(n.id)}
                    className={`p-3 text-xs transition cursor-pointer hover:bg-surface-3 ${
                      !n.read ? 'bg-surface-3/40' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="font-medium text-ink">{n.title}</div>
                      <span className="text-[10px] text-ink-subtle">
                        {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="text-ink-muted text-[11px] mt-0.5">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
