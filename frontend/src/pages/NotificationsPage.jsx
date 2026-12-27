import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import api from '../services/api';
import { Badge, GlassCard, GhostButton } from '../components/UI';

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);

  const load = () => {
    api.get('/notifications').then((r) => {
      setItems(r.data.items || []);
      setUnread(r.data.unread_count || 0);
    }).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id) => {
    await api.post(`/notifications/${id}/read`);
    load();
  };

  const markAllRead = async () => {
    await api.post('/notifications/read-all');
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 font-display text-3xl font-bold gold-gradient-text">
            <Bell className="h-7 w-7 text-amber-400" />
            Notifications
          </h1>
          <p className="mt-1 text-xs text-zinc-400">{unread} unread message(s)</p>
        </div>
        {unread > 0 && (
          <GhostButton onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </GhostButton>
        )}
      </div>

      <div className="space-y-3">
        {items.length === 0 ? (
          <GlassCard className="p-8 text-center text-xs text-zinc-500">No notifications yet.</GlassCard>
        ) : (
          items.map((n) => (
            <GlassCard
              key={n.id}
              className={`flex items-start justify-between gap-4 p-4 ${n.is_read ? 'opacity-70' : 'border-amber-500/40'}`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-zinc-100">{n.title}</span>
                  <Badge tone={n.notification_type === 'reward' ? 'gold' : 'zinc'}>{n.notification_type}</Badge>
                </div>
                <p className="text-xs text-zinc-400">{n.message}</p>
                <p className="text-[10px] text-zinc-500">{new Date(n.created_at).toLocaleString()}</p>
              </div>
              {!n.is_read && (
                <button
                  onClick={() => markRead(n.id)}
                  className="shrink-0 text-xs font-medium text-amber-300 hover:underline"
                >
                  Mark Read
                </button>
              )}
            </GlassCard>
          ))
        )}
      </div>
    </div>
  );
}
