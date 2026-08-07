'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export interface Company {
  id: string;
  name: string;
  slug: string;
  ownerName?: string;
  ownerEmail?: string;
  plan?: string;
  status?: string;
  totalPaid?: number;
  createdAt?: string;
  enabledModules?: string[];
}

export type SaaSUserRole = string | null;

interface SessionMembership {
  status?: string;
  tenant?: { id: string; name: string; slug: string; logo?: string | null; enabledModules?: string[] };
  role?: { id: string; name: string; slug: string; permissions?: unknown };
}

interface AuthenticatedUser {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  isSuperAdmin?: boolean;
  memberships?: SessionMembership[];
}

interface OrgContextType {
  role: SaaSUserRole;
  setRole: (role: SaaSUserRole) => void;
  activeCompany: Company | null;
  setActiveCompany: (company: Company | null) => void;
  user: AuthenticatedUser | null;
  isLoading: boolean;
  resolveAccess: (slug: string) => boolean;
}

const SaaSContext = createContext<OrgContextType | undefined>(undefined);

export function OrgProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<SaaSUserRole>(null);
  const [activeCompany, setActiveCompany] = useState<Company | null>(null);
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function fetchCurrentSession() {
      const response = await fetch('/api/auth/me', { credentials: 'include', cache: 'no-store' });
      if (response.ok) return response.json();

      const refreshResponse = await fetch('/api/auth/refresh', {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
      });
      if (!refreshResponse.ok) throw new Error('Unauthenticated');

      const retryResponse = await fetch('/api/auth/me', { credentials: 'include', cache: 'no-store' });
      if (!retryResponse.ok) throw new Error('Unauthenticated');
      return retryResponse.json();
    }

    async function loadSession() {
      try {
        const payload = await fetchCurrentSession();
        const nextUser = payload?.data as AuthenticatedUser;
        if (cancelled) return;

        const memberships = (nextUser?.memberships || []).filter((membership) => membership.status === 'active' && membership.tenant);
        const firstMembership = memberships[0];

        setUser(nextUser || null);
        setRoleState(nextUser?.isSuperAdmin ? 'super-admin' : firstMembership?.role?.slug || null);
        setActiveCompany(firstMembership?.tenant ? {
          id: firstMembership.tenant.id,
          name: firstMembership.tenant.name,
          slug: firstMembership.tenant.slug,
          enabledModules: firstMembership.tenant.enabledModules || [],
        } : null);
      } catch {
        if (!cancelled) {
          setUser(null);
          setRoleState(null);
          setActiveCompany(null);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    loadSession();
    return () => { cancelled = true; };
  }, []);

  const resolveAccess = (slug: string): boolean => {
    if (user?.isSuperAdmin) return true;
    return Boolean(user?.memberships?.some((membership) => (
      membership.status === 'active' && membership.tenant?.slug === slug
    )));
  };

  const setRole = (newRole: SaaSUserRole) => {
    // Roles are owned by backend memberships. This setter remains for compatibility.
    if (newRole === role) return;
  };

  return (
    <SaaSContext.Provider value={{ role, setRole, activeCompany, setActiveCompany, user, isLoading, resolveAccess }}>
      {children}
    </SaaSContext.Provider>
  );
}

export function useSaaS() {
  const context = useContext(SaaSContext);
  if (context === undefined) {
    throw new Error('useSaaS must be used within an OrgProvider');
  }
  return context;
}

function getActivePermissions(user: AuthenticatedUser | null) {
  return user?.memberships?.flatMap((membership) => {
    if (membership.status !== 'active') return [];
    if (Array.isArray(membership.role?.permissions)) return membership.role.permissions as string[];
    if (typeof membership.role?.permissions === 'string') {
      try {
        const parsed = JSON.parse(membership.role.permissions);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  }) || [];
}

export function usePermission() {
  const { user } = useSaaS();
  const permissions = getActivePermissions(user);

  return {
    isSuperAdmin: Boolean(user?.isSuperAdmin),
    canApproveProcurement: Boolean(user?.isSuperAdmin || permissions.includes('*') || permissions.includes('procurement:approve')),
    canManageBilling: Boolean(user?.isSuperAdmin || permissions.includes('*') || permissions.includes('admin:settings')),
    canEditSiteLogs: Boolean(user?.isSuperAdmin || permissions.includes('*') || permissions.includes('site-ops:update')),
    canAccessAdminPanel: Boolean(user?.isSuperAdmin),
  };
}
