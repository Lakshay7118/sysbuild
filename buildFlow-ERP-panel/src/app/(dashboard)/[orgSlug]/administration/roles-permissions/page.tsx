'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  ShieldCheck, Check, X, RefreshCw
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function RolesPage() {
  const [matrix, setMatrix] = useState({
    SUPER_ADMIN: { create: true, read: true, update: true, delete: true, approve: true, reject: true, export: true, print: true },
    OWNER: { create: true, read: true, update: true, delete: false, approve: true, reject: true, export: true, print: true },
    PM: { create: true, read: true, update: true, delete: false, approve: true, reject: false, export: true, print: true },
    SITE_ENG: { create: false, read: true, update: true, delete: false, approve: false, reject: false, export: false, print: true }
  });

  const togglePermission = (role: keyof typeof matrix, action: 'create' | 'read' | 'update' | 'delete' | 'approve' | 'reject' | 'export' | 'print') => {
    setMatrix(prev => ({
      ...prev,
      [role]: {
        ...prev[role],
        [action]: !prev[role][action]
      }
    }));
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

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Roles & Permissions Matrix"
        description="Verify permissions grids (Create, Read, Update, Delete, Approve, Reject, Export, Print) across workspace roles."
      />

      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md text-xs">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Workspace Role</th>
              <th className="p-4 text-center">Create</th>
              <th className="p-4 text-center">Read</th>
              <th className="p-4 text-center">Update</th>
              <th className="p-4 text-center">Delete</th>
              <th className="p-4 text-center">Approve</th>
              <th className="p-4 text-center">Reject</th>
              <th className="p-4 text-center">Export</th>
              <th className="p-4 text-center">Print</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {Object.keys(matrix).map((roleKey) => {
              const permissions = matrix[roleKey as keyof typeof matrix];

              return (
                <tr key={roleKey} className="hover:bg-secondary/15 transition-all">
                  <td className="p-4 font-bold text-foreground">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4.5 w-4.5 text-primary shrink-0" />
                      <span>{getRoleLabel(roleKey)}</span>
                    </div>
                  </td>
                  {['create', 'read', 'update', 'delete', 'approve', 'reject', 'export', 'print'].map((action) => {
                    const isAllowed = permissions[action as keyof typeof permissions];

                    return (
                      <td key={action} className="p-4 text-center">
                        <input 
                          type="checkbox" 
                          checked={isAllowed} 
                          onChange={() => togglePermission(roleKey as any, action as any)}
                          className="rounded border-border text-primary cursor-pointer"
                        />
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
