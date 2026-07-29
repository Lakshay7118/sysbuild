'use client';

import React, { useState, useEffect } from 'react';
import { useErpStore } from '@/store/useErpStore';
import { usePathname, useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useLayoutStore } from '@/store/layout.store';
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
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon
} from 'lucide-react';
import { SuperAdminAiDrawer } from '@/components/admin/super-admin-ai-drawer';
import { cn } from '@/lib/utils';

export function Topbar() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const slug = params.orgSlug as string || 'buildco';
  const { sidebarCollapsed, toggleSidebar } = useLayoutStore();

  const [darkMode, setDarkMode] = useState(false);
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setDarkMode(document.documentElement.classList.contains('dark'));
    }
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

  // Zustand Store states
  const {
    projects,
    activeProjectId,
    setActiveProjectId,
    simulatedRole,
    setSimulatedRole,
    notifications,
    markNotificationsAsRead
  } = useErpStore();

  // Dropdown states
  const [projectOpen, setProjectOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const currentProject = projects.find((p) => p.id === activeProjectId);
  const tenantProjects = projects.filter((p) => p.companyId === (slug === 'apex' ? 'comp_apex' : 'comp_buildco'));
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleProjectSelect = (id: string) => {
    setActiveProjectId(id);
    setProjectOpen(false);
    // Refresh to active project context
    router.push(`/${slug}`);
  };

  const handleRoleSelect = (role: 'SUPER_ADMIN' | 'OWNER' | 'PM' | 'SITE_ENG') => {
    setSimulatedRole(role);
    setRoleOpen(false);
  };

  const getRoleLabel = (r: string) => {
    switch (r) {
      case 'SUPER_ADMIN': return 'Super Admin';
      case 'OWNER': return 'Owner';
      case 'PM': return 'Project Manager';
      case 'SITE_ENG': return 'Site Engineer';
      default: return r;
    }
  };

  // Top tabs matching screenshot
  const topTabs = [
    { label: 'Dashboard', href: `/${slug}` },
    { label: 'Projects', href: `/${slug}/project-planning/management` },
    { label: 'Resources', href: `/${slug}/procurement/inventory-mgmt` }
  ];

  const isAdminPage = pathname.startsWith('/admin');

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between h-16 px-6 bg-card border-b border-border select-none text-left shadow-sm">
      {/* Left section: Top tabs & Project Switcher (Hidden on Super Admin pages) */}
      {!isAdminPage ? (
        <div className="flex items-center gap-6">
          {/* Project Switcher */}
          <div className="relative">
            <button
              onClick={() => setProjectOpen(!projectOpen)}
              className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold rounded-lg border border-border bg-background hover:bg-secondary text-foreground transition-all"
            >
              <Building className="h-4 w-4 text-primary" />
              <span className="max-w-[120px] sm:max-w-[180px] truncate">
                {currentProject ? currentProject.name : 'Select Project'}
              </span>
              <ChevronDown className="h-3 w-3 text-muted-foreground" />
            </button>

            {projectOpen && (
              <div className="absolute left-0 mt-2 w-64 rounded-xl border border-border bg-card shadow-2xl z-30 overflow-hidden">
                <div className="p-2 border-b border-border text-[9px] font-bold text-muted-foreground uppercase tracking-wider bg-secondary/35">
                  Active Projects
                </div>
                <div className="p-1 max-h-60 overflow-y-auto space-y-0.5">
                  {tenantProjects.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => handleProjectSelect(p.id)}
                      className={cn(
                        "flex items-center justify-between w-full px-3 py-2 text-xs rounded-lg hover:bg-secondary text-left transition-all",
                        activeProjectId === p.id ? "text-primary font-bold bg-primary/5" : "text-muted-foreground"
                      )}
                    >
                      <span className="truncate">{p.name}</span>
                      {activeProjectId === p.id && <Check className="h-4 w-4 text-primary" />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Top Navbar Links matching SS */}
          <nav className="hidden md:flex items-center gap-4 text-xs font-bold">
            {topTabs.map((tab) => {
              const isActive = tab.label === 'Dashboard' ? pathname === tab.href : pathname.startsWith(tab.href);
              return (
                <Link
                  key={tab.label}
                  href={tab.href}
                  className={cn(
                    "py-5 border-b-2 transition-all",
                    isActive
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>
        </div>
      ) : (
        <div />
      )}

      {/* Middle section: Global Search Bar - Expanded Prominent Design */}
      <div className={cn(
        "hidden md:flex items-center w-full relative transition-all duration-200",
        isAdminPage ? "max-w-xl lg:max-w-2xl mx-4" : "max-w-sm lg:max-w-md pl-4"
      )}>
        <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          placeholder={isAdminPage ? "Search platform tenants, website CMS, demo schedules, user signups..." : "Search data..."}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2 text-xs rounded-full border border-border bg-[#EDF2F9]/60 dark:bg-background/60 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:bg-background shadow-xs transition-all"
        />
        {searchQuery.trim() !== '' && (
          <div className="absolute top-12 left-0 w-full rounded-2xl border border-border bg-card shadow-2xl z-50 p-2 text-xs text-foreground max-h-80 overflow-y-auto">
            <div className="px-2 py-1 text-[9px] uppercase font-bold text-muted-foreground tracking-wider border-b border-border mb-1">Search Results</div>
            {(() => {
              const dataset = [
                { type: 'Project', name: 'Metropolitan Square Tower', desc: 'Active construction slab work' },
                { type: 'Project', name: 'Sydney Bridge Restoration', desc: 'Planning phase logistics' },
                { type: 'Employee', name: 'Sarah Connor', desc: 'Project Manager (Operations)' },
                { type: 'Employee', name: 'Dave Miller', desc: 'Procurement Specialist (Logistics)' },
                { type: 'Lead', name: 'Apex Commercial Ltd', desc: 'CRM Lead pipeline' },
                { type: 'Lead', name: 'Vance Construction', desc: 'Meeting schedule set' },
                { type: 'PO', name: 'PO-00212 (Ironwood Timber)', desc: 'Pending materials delivery' },
                { type: 'PO', name: 'PO-00104 (Subcontractor Labor)', desc: 'Approved billing' },
                { type: 'Invoice', name: 'INV-CL-001 (Apex billing)', desc: 'Paid base value $150,000' },
                { type: 'Document', name: 'Tower_Core_Slab_Architectural_v2.pdf', desc: 'Drawings directory' },
                { type: 'Asset', name: 'Scaffolding Pack V3', desc: 'Active asset register' }
              ];
              const matches = dataset.filter(item => 
                item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                item.type.toLowerCase().includes(searchQuery.toLowerCase())
              );
              if (matches.length === 0) return <div className="p-3 text-muted-foreground text-center">No matches found</div>;
              return matches.map((item, idx) => (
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
              ));
            })()}
          </div>
        )}
      </div>

      {/* Right section: Switchers, Alert Bell, Help, Settings, Profile */}
      <div className="flex items-center gap-3">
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
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-border bg-card shadow-2xl z-30 overflow-hidden text-xs">
              <div className="p-3 border-b border-border font-bold text-foreground bg-secondary/20">
                SaaS Notifications
              </div>
              <div className="max-h-60 overflow-y-auto divide-y divide-border">
                {notifications.length === 0 ? (
                  <div className="p-4 text-muted-foreground text-center">No alerts</div>
                ) : (
                  notifications.map((n) => (
                    <div key={n.id} className={cn("p-3 transition-all", n.read ? "bg-card" : "bg-primary/5 border-l-2 border-primary")}>
                      <h4 className="font-bold text-foreground flex items-center gap-1.5">
                        <AlertCircle className="h-3.5 w-3.5 text-primary shrink-0" />
                        {n.title}
                      </h4>
                      <p className="text-[10px] text-muted-foreground mt-0.5 leading-relaxed">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Help Question mark circle like SS */}
        <button
          onClick={() => alert('Direct User Guide Documentation...')}
          className="p-2 rounded-full border border-border bg-background hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
          title="Help Guide"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        {/* Settings gear like SS */}
        <button
          onClick={() => router.push(`/${slug}/settings`)}
          className="p-2 rounded-full border border-border bg-background hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
          title="System Settings"
        >
          <Settings className="h-4 w-4" />
        </button>

        {/* Light / Dark Mode Theme Switcher */}
        <button
          onClick={toggleDarkMode}
          className="p-2 rounded-full border border-border bg-background hover:bg-secondary text-muted-foreground hover:text-foreground transition-all cursor-pointer"
          title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {darkMode ? (
            <Sun className="h-4 w-4 text-amber-500" />
          ) : (
            <Moon className="h-4 w-4 text-muted-foreground" />
          )}
        </button>

        {/* AI copilot quick launcher */}
        <button
          onClick={() => {
            if (isAdminPage) {
              setIsAiDrawerOpen(true);
            } else {
              router.push(`/${slug}/ai-copilot`);
            }
          }}
          className="p-2 rounded-full border border-primary/20 bg-primary/5 hover:bg-primary/15 text-primary transition-all animate-pulse cursor-pointer"
          title="Super Admin AI Assistant"
        >
          <Sparkles className="h-4 w-4" />
        </button>

        {/* User initials avatar circle "JD" like SS */}
        <div className="flex items-center gap-2 border-l border-border pl-3">
          <div className="h-8 w-8 rounded-full bg-[#0F4C81] text-white flex items-center justify-center font-bold text-xs shadow-sm cursor-pointer" title="JD (John Doe)">
            JD
          </div>
        </div>
      </div>

      {/* Super Admin AI Assistant Slide-Over Drawer */}
      <SuperAdminAiDrawer
        isOpen={isAiDrawerOpen}
        onClose={() => setIsAiDrawerOpen(false)}
      />
    </header>
  );
}
