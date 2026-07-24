'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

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
}

export type SaaSUserRole = 'SUPER_ADMIN' | 'OWNER_BUILDCO' | 'OWNER_APEX' | 'SITE_MANAGER_BUILDCO';

interface OrgContextType {
  role: SaaSUserRole;
  setRole: (role: SaaSUserRole) => void;
  activeCompany: Company | null;
  setActiveCompany: (company: Company | null) => void;
  isLoading: boolean;
  resolveAccess: (slug: string) => boolean;
}

const SaaSContext = createContext<OrgContextType | undefined>(undefined);

export function OrgProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<SaaSUserRole>('SUPER_ADMIN'); // Default simulated role
  const [activeCompany, setActiveCompany] = useState<Company | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Sync role and active company
  useEffect(() => {
    async function syncCompany() {
      setIsLoading(true);
      let targetSlug = '';
      if (role === 'OWNER_BUILDCO' || role === 'SITE_MANAGER_BUILDCO') {
        targetSlug = 'buildco';
      } else if (role === 'OWNER_APEX') {
        targetSlug = 'apex';
      }

      if (targetSlug) {
        try {
          const res = await fetch(`/api/organizations/${targetSlug}`);
          if (res.ok) {
            const data = await res.json();
            setActiveCompany(data.data.organization);
          }
        } catch (e) {
          console.error(e);
        }
      } else {
        // Super Admin defaults to null or we can load buildco by default
        setActiveCompany(null);
      }
      setIsLoading(false);
    }
    syncCompany();
  }, [role]);

  // Check if current role has access to specific tenant URL slug
  const resolveAccess = (slug: string): boolean => {
    if (role === 'SUPER_ADMIN') return true; // Super admin has master keys
    if (slug === 'buildco' && (role === 'OWNER_BUILDCO' || role === 'SITE_MANAGER_BUILDCO')) return true;
    if (slug === 'apex' && role === 'OWNER_APEX') return true;
    return false; // Multi-tenant isolation block
  };

  const setRole = (newRole: SaaSUserRole) => {
    setRoleState(newRole);
  };

  return (
    <SaaSContext.Provider
      value={{
        role,
        setRole,
        activeCompany,
        setActiveCompany,
        isLoading,
        resolveAccess
      }}
    >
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

// Quick helper hooks
export function usePermission() {
  const { role } = useSaaS();

  return {
    isSuperAdmin: role === 'SUPER_ADMIN',
    canApproveProcurement: role === 'SUPER_ADMIN' || role === 'OWNER_BUILDCO' || role === 'OWNER_APEX',
    canManageBilling: role === 'SUPER_ADMIN' || role === 'OWNER_BUILDCO' || role === 'OWNER_APEX',
    canEditSiteLogs: role !== 'OWNER_APEX', // If locked to buildco, yes, or Site Manager
    canAccessAdminPanel: role === 'SUPER_ADMIN',
  };
}
