'use client';

import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Bell, Check, AlertCircle } from 'lucide-react';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]); const [error, setError] = useState('');
  const load = () => fetch('/api/notifications').then(async (response) => { const payload = await response.json().catch(() => null); if (!response.ok || payload?.success === false) throw new Error(payload?.error?.message || 'Failed to load notifications'); setNotifications(Array.isArray(payload?.data) ? payload.data : []); }).catch((err: any) => setError(err.message));
  useEffect(() => { load(); }, []);
  const markAll = async () => { const response = await fetch('/api/notifications', { method: 'POST' }); if (!response.ok) { setError('Failed to mark notifications as read'); return; } await load(); };
  return <div className="space-y-6 text-left"><PageHeader title="Notification Center" description="Live organization notifications recorded by the backend." actions={<button onClick={markAll} className="flex items-center gap-1 rounded border border-border px-3 py-2 text-xs font-bold"><Check className="h-4 w-4" />Mark all read</button>} />{error && <div className="flex items-center gap-2 border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600"><AlertCircle className="h-4 w-4" />{error}</div>}<div className="space-y-2">{notifications.map((notification) => <div key={notification.id} className="flex items-start gap-3 rounded-xl border border-border bg-card p-4"><Bell className="mt-0.5 h-4 w-4 text-primary" /><div className="min-w-0"><div className="text-xs font-bold">{notification.title}</div><div className="mt-1 text-xs text-muted-foreground">{notification.message}</div><div className="mt-2 text-[10px] text-muted-foreground">{notification.createdAt ? new Date(notification.createdAt).toLocaleString() : ''}</div></div></div>)}{!error && notifications.length === 0 && <div className="rounded-xl border border-border bg-card p-10 text-center text-xs text-muted-foreground">No backend notifications found.</div>}</div></div>;
}
