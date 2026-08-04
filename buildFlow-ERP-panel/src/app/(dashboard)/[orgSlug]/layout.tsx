'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useSaaS } from '@/lib/rbac/permissions';
import { useErpStore } from '@/store/useErpStore';
import { useQuery } from '@tanstack/react-query';
import { SidebarShell } from '@/components/layout/sidebar-shell';
import { Lock, AlertTriangle, Home, ArrowRight } from 'lucide-react';

export default function TenantLayout({ children }: { children: React.ReactNode }) {
  const params = useParams();
  const { role, resolveAccess } = useSaaS();
  const setActiveCompanySlug = useErpStore((state) => state.setActiveCompanySlug);
  const slug = params.orgSlug as string;

  React.useEffect(() => {
    if (!slug) return;

    setActiveCompanySlug(slug);

    if (typeof window !== 'undefined') {
      localStorage.setItem('active_tenant_slug', slug);
    }
  }, [slug, setActiveCompanySlug]);

  // Query company details to check subscription locks
  const { data: companyData, isLoading } = useQuery<any>({
    queryKey: ['company', slug],
    queryFn: async () => {
      const res = await fetch(`/api/organizations/${slug}`);
      if (!res.ok) throw new Error('Company not found');
      const data = await res.json();
      return data.data.organization;
    }
  });

  const hasAccess = resolveAccess(slug);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center text-muted-foreground select-none">
        <div className="h-6 w-6 animate-spin border-2 border-primary border-t-transparent rounded-full" />
        <span className="text-xs mt-2 font-medium">Resolving tenant profile...</span>
      </div>
    );
  }

  // 1. Strict Multi-Tenant Data Separation Lock
  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center select-none text-left">
        <div className="max-w-md bg-card border border-border rounded-xl shadow-xl p-8 space-y-6">
          <div className="h-12 w-12 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mx-auto border border-red-500/20">
            <Lock className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-foreground">Multi-Tenant Isolation Lock</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Your simulated login role <span className="font-semibold text-amber-500">"{role}"</span> is not authorized to cross-access the <span className="font-semibold text-primary">/{slug}</span> workspace environment.
            </p>
          </div>
          
          <div className="border border-dashed border-border rounded-lg p-4 bg-secondary/20 text-xs text-left space-y-2">
            <p className="font-semibold text-foreground">Tenant Separation Guarantee:</p>
            <p className="text-muted-foreground leading-relaxed">
              BuildFlow ERP isolates tenant directories completely. A Company Owner cannot view another company's data.
            </p>
          </div>

          <div className="flex gap-4 pt-2">
            <button
              onClick={() => {
                window.location.href = '/';
              }}
              className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-border bg-background hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
            >
              <Home className="h-4 w-4" />
              <span>Public Site</span>
            </button>
            <button
              onClick={() => {
                window.location.href = role === 'OWNER_APEX' ? '/apex' : '/buildco';
              }}
              className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-primary text-primary-foreground hover:bg-primary/95 transition-all shadow-md shadow-primary/10"
            >
              <span>My Workspace</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. Subscription Suspension Block (e.g. vertex)
  if (companyData?.status === 'SUSPENDED') {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center select-none text-left">
        <div className="max-w-md bg-card border border-border rounded-xl shadow-xl p-8 space-y-6">
          <div className="h-12 w-12 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mx-auto border border-red-500/20">
            <AlertTriangle className="h-6 w-6 text-red-500" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-foreground">SaaS Workspace Suspended</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              The subscription license for <span className="font-semibold text-foreground">{companyData.name}</span> has expired or has been suspended by the platform administrator.
            </p>
          </div>
          
          <div className="border border-dashed border-border rounded-lg p-4 bg-secondary/20 text-xs text-left space-y-2">
            <p className="font-semibold text-foreground">Super Admin simulation toggle:</p>
            <p className="text-muted-foreground leading-relaxed">
              To unlock this workspace, switch simulated role to <strong className="text-primary">"SaaS Super Admin"</strong>, navigate to the Super Admin Companies directory, and click reactivate.
            </p>
          </div>

          <button
            onClick={() => {
              window.location.href = '/admin/companies';
            }}
            className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-lg bg-primary text-primary-foreground hover:bg-primary/95 transition-all shadow-md shadow-primary/10"
          >
            <span>Open Super Admin Console</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return <SidebarShell>{children}</SidebarShell>;
}
