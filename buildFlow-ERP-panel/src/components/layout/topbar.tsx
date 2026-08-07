'use client';

import React, { useState, useEffect } from 'react';
import { usePathname, useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useLayoutStore } from '@/store/layout.store';
import { useSaaS } from '@/lib/rbac/permissions';
import {
  Search,
  Bell,
  Check,
  ChevronDown,
  PlusCircle,
  ShieldCheck,
  Building,
  User,
  Sparkles,
  Settings,
  HardHat,
  Receipt,
  FileSpreadsheet,
  AlertCircle,
  HelpCircle,
  Sun,
  Moon,
  LogOut
} from 'lucide-react';
import { SuperAdminAiDrawer } from '@/components/admin/super-admin-ai-drawer';
import { cn } from '@/lib/utils';

export function Topbar() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const slug = params.orgSlug as string;
  const { user } = useSaaS();

  const [darkMode, setDarkMode] = useState(false);
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState(false);
  const [aiCopilotEnabled, setAiCopilotEnabled] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setDarkMode(document.documentElement.classList.contains('dark'));
    }
  }, []);

  useEffect(() => {
    fetch('/api/settings/module-availability')
      .then((response) => response.json())
      .then((payload) => {
        if (payload?.success !== false && payload?.data) {
          setAiCopilotEnabled(payload.data['ai-copilot'] !== false);
        }
      })
      .catch(() => undefined);
  }, []);

  const toggleDarkMode = () => {
    if (darkMode) {
      document.documentElement.classList.remove('dark');
      setDarkMode(false);
    } else {
      document.documentElement.classList.add('dark');
      setDarkMode(true);
    }
  };

  // Dropdown states
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [notifications, setNotifications] = useState<any[]>([]);
  const [notificationError, setNotificationError] = useState('');
  const unreadCount = notifications.filter((n) => !n.read && !n.isRead).length;
  const userInitials = [user?.firstName, user?.lastName]
    .filter(Boolean)
    .map((name) => name![0])
    .join('')
    .toUpperCase() || user?.email?.slice(0, 2).toUpperCase() || 'U';

  useEffect(() => {
    fetch('/api/notifications').then(async (response) => {
      const payload = await response.json().catch(() => null);
      if (!response.ok || payload?.success === false) throw new Error(payload?.error?.message || 'Failed to load notifications');
      setNotifications(Array.isArray(payload?.data) ? payload.data : []);
    }).catch((error: any) => setNotificationError(error.message));
  }, []);

  useEffect(() => {
    const query = searchQuery.trim();
    if (!query) { setSearchResults([]); setSearchError(''); return; }
    const timer = window.setTimeout(async () => {
      setSearchLoading(true);
      setSearchError('');
      try {
        const responses = await Promise.all([fetch(`/api/projects?search=${encodeURIComponent(query)}`), fetch(`/api/members?search=${encodeURIComponent(query)}`), fetch(`/api/crm/leads?search=${encodeURIComponent(query)}`)]);
        const payloads = await Promise.all(responses.map((response) => response.json().catch(() => null)));
        if (responses.some((response) => !response.ok)) throw new Error('Search backend request failed');
        const records = [
          ...((Array.isArray(payloads[0]?.data) ? payloads[0].data : []).map((item: any) => ({ type: 'Project', name: item.name || item.code, desc: item.status || 'Project record' }))),
          ...((Array.isArray(payloads[1]?.data) ? payloads[1].data : []).map((item: any) => ({ type: 'Member', name: `${item.firstName || item.user?.firstName || ''} ${item.lastName || item.user?.lastName || ''}`.trim() || item.email, desc: item.email || 'Organization member' }))),
          ...((Array.isArray(payloads[2]?.data) ? payloads[2].data : []).map((item: any) => ({ type: 'Lead', name: item.companyName || item.name || item.email, desc: item.stage || 'CRM lead' }))),
        ];
        setSearchResults(records.filter((item) => item.name));
      } catch (error: any) {
        setSearchError(error.message || 'Search failed');
        setSearchResults([]);
      } finally { setSearchLoading(false); }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const markNotificationsAsRead = async () => {
    const response = await fetch('/api/notifications', { method: 'POST' });
    if (response.ok) setNotifications((items) => items.map((item) => ({ ...item, read: true, isRead: true })));
  };

  const isAdminPage = pathname.startsWith('/admin');
  const canUseSuperAdminAiDrawer = isAdminPage;

  const handleAiCopilotClick = () => {
    if (canUseSuperAdminAiDrawer) {
      setIsAiDrawerOpen(true);
      return;
    }

    router.push(`/${slug}/dashboard/ai-copilot`);
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      router.replace('/login');
    }
  };

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between h-16 px-6 bg-card border-b border-border select-none text-left shadow-sm">
      {/* Empty Left Spacer for Perfect Balance */}
      <div className="w-10 sm:w-16 shrink-0" />

      {/* Middle section: Prominent Centered Global Search Bar */}
      <div className="flex-1 flex justify-center max-w-xl lg:max-w-2xl mx-auto px-4">
        <div className="relative w-full">
          <Search className="absolute left-4 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search platform data, projects, staff, documents, leads..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-4 py-2 text-xs rounded-full border border-border bg-[#EDF2F9]/70 dark:bg-background/70 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:bg-background shadow-xs transition-all"
          />
          {searchQuery.trim() !== '' && (
            <div className="absolute top-12 left-0 w-full rounded-2xl border border-border bg-card shadow-2xl z-50 p-2 text-xs text-foreground max-h-80 overflow-y-auto">
              <div className="px-2 py-1 text-[9px] uppercase font-bold text-muted-foreground tracking-wider border-b border-border mb-1">Search Results</div>
              {searchLoading ? <div className="p-3 text-muted-foreground text-center">Searching backend records...</div> : searchError ? <div className="p-3 text-red-600 text-center">{searchError}</div> : searchResults.length === 0 ? <div className="p-3 text-muted-foreground text-center">No matches found</div> : searchResults.map((item, idx) => (
                  <div 
                    key={idx} 
                    onClick={() => {
                      alert(`Global Search: Navigating to ${item.type} details: ${item.name}`);
                      setSearchQuery('');
                    }}
                    className="p-2.5 rounded-lg hover:bg-secondary cursor-pointer transition-all flex flex-col gap-0.5 text-left border border-transparent hover:border-border"
                  >
                    <div className="flex justify-between font-bold text-foreground">
                      <span>{item.name}</span>
                      <span className="text-[8px] font-black uppercase tracking-wider text-primary bg-primary/10 border border-primary/20 px-1 py-0.5 rounded">{item.type}</span>
                    </div>
                    <span className="text-[10px] text-muted-foreground">{item.desc}</span>
                  </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right section: Switchers, Alert Bell, Help, Settings, Profile */}
      <div className="flex items-center gap-3 shrink-0">
        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => {
              setNotifOpen(!notifOpen);
              if (!notifOpen) markNotificationsAsRead();
            }}
            className="relative p-2 rounded-full border border-border bg-background hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute top-0 right-0 h-4 w-4 rounded-full bg-red-500 text-[8px] font-bold text-white flex items-center justify-center animate-bounce">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-border bg-card shadow-2xl z-30 overflow-hidden text-left">
              <div className="p-3 border-b border-border flex justify-between items-center bg-secondary/35">
                <span className="text-xs font-bold text-foreground">Notifications</span>
                <span className="text-[9px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                  {unreadCount} new
                </span>
              </div>
              <div className="p-2 max-h-72 overflow-y-auto space-y-1">
                {notificationError ? (
                  <div className="p-4 text-center text-xs text-red-600">{notificationError}</div>
                ) : notifications.length === 0 ? (
                  <div className="p-4 text-center text-xs text-muted-foreground italic">No notifications</div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={cn(
                        "p-2.5 rounded-lg text-xs transition-all space-y-1 border border-border/40",
                        n.read ? "bg-card opacity-70" : "bg-primary/5 border-primary/20"
                      )}
                    >
                      <div className="font-bold text-foreground flex justify-between">
                        <span>{n.title}</span>
                        <span className="text-[9px] text-muted-foreground font-normal">{n.date}</span>
                      </div>
                      <div className="text-[11px] text-muted-foreground leading-snug">{n.message}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* AI Assistant Quick Launcher */}
        {aiCopilotEnabled && (
          <button
            onClick={handleAiCopilotClick}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-full bg-[#0F4C81] text-white hover:bg-[#0C3B65] shadow-sm transition-all cursor-pointer"
            title={canUseSuperAdminAiDrawer ? 'Open Super Admin AI Intelligence Copilot' : 'Open AI Copilot'}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">AI Copilot</span>
          </button>
        )}



        {/* Dark Mode Toggle */}
        <button
          onClick={toggleDarkMode}
          className="p-2 rounded-full border border-border bg-background hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
          title="Toggle theme mode"
        >
          {darkMode ? <Sun className="h-4 w-4 text-amber-500" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* User Profile Avatar Pill */}
        <div className="flex items-center gap-2 pl-2 border-l border-border">
          <div className="h-8 w-8 rounded-full bg-[#0F4C81] text-white flex items-center justify-center font-black text-xs shadow-xs">
            {userInitials}
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-500/15 transition-all"
            title="Logout"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Logout</span>
          </button>
        </div>
      </div>

      {/* Global AI Copilot Intelligence Drawer */}
      {canUseSuperAdminAiDrawer && (
        <SuperAdminAiDrawer isOpen={isAiDrawerOpen} onClose={() => setIsAiDrawerOpen(false)} />
      )}
    </header>
  );
}
