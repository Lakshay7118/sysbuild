'use client';

import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import {
  Building2,
  Lock,
  Unlock,
  ExternalLink,
  ShieldCheck,
  User,
  Mail
} from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export default function AdminCompanies() {
  const queryClient = useQueryClient();

  // Query companies
  const { data: companies = [], isLoading } = useQuery<any[]>({
    queryKey: ['companies'],
    queryFn: async () => {
      const res = await fetch('/api/companies');
      if (!res.ok) throw new Error('Failed to load companies');
      const data = await res.json();
      return data.data;
    }
  });

  // Toggle company status mutation
  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await fetch('/api/companies', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) throw new Error('Failed to toggle status');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    }
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/25';
      case 'TRIAL':
        return 'bg-blue-500/10 text-blue-400 border border-blue-500/25';
      default:
        return 'bg-red-500/10 text-red-400 border border-red-500/25';
    }
  };

  const getPlanBadge = (plan: string) => {
    switch (plan) {
      case 'ENTERPRISE':
        return 'bg-purple-500/10 text-purple-400 border border-purple-500/20';
      case 'PRO':
        return 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20';
      default:
        return 'bg-slate-500/10 text-slate-400 border border-slate-500/20';
    }
  };

  return (
    <div className="space-y-6 text-left">
      <PageHeader
        title="Registered Tenant Companies"
        description="Oversee construction clients, verify current subscription plans, and toggle license validation access."
      />

      {isLoading ? (
        <div className="p-12 border border-border rounded-xl bg-card space-y-4 animate-pulse">
          <div className="h-8 bg-secondary/20 rounded w-full" />
          <div className="h-8 bg-secondary/20 rounded w-full" />
        </div>
      ) : (
        <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs text-foreground">
              <thead>
                <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="p-4">Company Profile</th>
                  <th className="p-4">Owner Account</th>
                  <th className="p-4">Subscription Plan</th>
                  <th className="p-4">Total Billed</th>
                  <th className="p-4">License Status</th>
                  <th className="p-4 text-center">Platform Control Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {companies.map((comp) => (
                  <tr key={comp.id} className="hover:bg-secondary/15 transition-all">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded bg-primary/10 text-primary flex items-center justify-center border border-primary/20 shrink-0">
                          <Building2 className="h-4.5 w-4.5" />
                        </div>
                        <div>
                          <div className="font-bold text-foreground">{comp.name}</div>
                          <div className="text-[10px] text-muted-foreground mt-0.5">Slug: /{comp.slug}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="font-semibold text-foreground flex items-center gap-1">
                        <User className="h-3.5 w-3.5 text-muted-foreground" />
                        {comp.ownerName}
                      </div>
                      <div className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1">
                        <Mail className="h-3 w-3" />
                        {comp.ownerEmail}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={cn("text-[9px] font-bold px-2.5 py-0.5 rounded border", getPlanBadge(comp.plan))}>
                        {comp.plan}
                      </span>
                    </td>
                    <td className="p-4 font-bold text-foreground">{formatCurrency(comp.totalPaid)}</td>
                    <td className="p-4">
                      <span className={cn("text-[9px] font-bold px-2.5 py-0.5 rounded-full border", getStatusBadge(comp.status))}>
                        {comp.status}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {comp.status === 'ACTIVE' ? (
                          <button
                            onClick={() => toggleStatusMutation.mutate({ id: comp.id, status: 'SUSPENDED' })}
                            className="flex items-center gap-1 px-3 py-1.5 text-[10px] font-semibold rounded bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all"
                          >
                            <Lock className="h-3.5 w-3.5" />
                            <span>Suspend License</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => toggleStatusMutation.mutate({ id: comp.id, status: 'ACTIVE' })}
                            className="flex items-center gap-1 px-3 py-1.5 text-[10px] font-semibold rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 hover:bg-emerald-500/20 transition-all"
                          >
                            <Unlock className="h-3.5 w-3.5" />
                            <span>Reactivate</span>
                          </button>
                        )}
                        <Link
                          href={`/${comp.slug}`}
                          className="flex items-center gap-1 px-3 py-1.5 text-[10px] font-bold rounded border border-border bg-background hover:bg-secondary text-primary hover:text-primary transition-all"
                        >
                          <span>Open Board</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
