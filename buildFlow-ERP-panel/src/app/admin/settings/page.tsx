'use client';

import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Clock, Settings2, X } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';

type ChangeRequest = {
  tenant: { id: string; name: string; slug: string; updatedAt: string };
  request: {
    id: string;
    requestedAt: string;
    reason?: string;
    previous: Record<string, any>;
    requested: Record<string, any>;
  };
};

const fieldLabels: Record<string, string> = {
  registrationNumber: 'Registration Number',
  taxRegistrationNumber: 'Tax Registration Number',
  registeredAddress: 'Registered Address',
  operationalAddress: 'Operational Address',
  email: 'Email',
  phone: 'Phone',
};

const managedFields = Object.keys(fieldLabels);

function valueText(value: unknown) {
  if (value === undefined || value === null || value === '') return 'Not set';
  if (Array.isArray(value)) return value.join(', ');
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

async function fetchRequests() {
  const response = await fetch('/api/admin/settings-requests', { cache: 'no-store' });
  const body = await response.json();
  if (!response.ok || body.success === false) {
    throw new Error(body.error?.message || 'Failed to load settings requests');
  }
  return body.data as ChangeRequest[];
}

async function updateRequest({ tenantId, action }: { tenantId: string; action: 'approve' | 'reject' }) {
  const response = await fetch(`/api/admin/settings-requests/${tenantId}/${action}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason: action === 'approve' ? 'Approved by super admin' : 'Rejected by super admin' }),
  });
  const body = await response.json();
  if (!response.ok || body.success === false) {
    throw new Error(body.error?.message || `Failed to ${action} request`);
  }
  return body.data;
}

export default function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const { data: requests = [], isLoading, error } = useQuery({
    queryKey: ['admin-settings-requests'],
    queryFn: fetchRequests,
  });

  const mutation = useMutation({
    mutationFn: updateRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-settings-requests'] });
      queryClient.invalidateQueries({ queryKey: ['companies'] });
    },
  });

  return (
    <div className="space-y-6 text-left">
      <PageHeader
        title="Tenant Settings Control"
        description="Approve or reject protected company profile changes requested from tenant workspaces."
      />

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
          {(error as Error).message}
        </div>
      )}

      <div className="rounded-xl border border-border bg-card shadow-sm">
        <div className="flex items-center gap-3 border-b border-border px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
            <Settings2 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-black text-foreground">Company Detail Requests</h2>
            <p className="text-[11px] text-muted-foreground">Legal name stays locked from tenant settings. Registered details change only after approval.</p>
          </div>
        </div>

        {isLoading ? (
          <div className="p-10 text-center text-xs font-semibold text-muted-foreground">Loading requests...</div>
        ) : requests.length === 0 ? (
          <div className="p-10 text-center">
            <Clock className="mx-auto mb-3 h-5 w-5 text-muted-foreground" />
            <p className="text-xs font-semibold text-muted-foreground">No pending company detail changes.</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {requests.map((entry) => (
              <div key={entry.request.id || entry.tenant.id} className="p-5">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-black text-foreground">{entry.tenant.name}</h3>
                    <p className="text-[11px] text-muted-foreground">/{entry.tenant.slug} requested {new Date(entry.request.requestedAt).toLocaleString()}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={mutation.isPending}
                      onClick={() => mutation.mutate({ tenantId: entry.tenant.id, action: 'reject' })}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-100 disabled:opacity-50"
                    >
                      <X className="h-3.5 w-3.5" /> Reject
                    </button>
                    <button
                      type="button"
                      disabled={mutation.isPending}
                      onClick={() => mutation.mutate({ tenantId: entry.tenant.id, action: 'approve' })}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/95 disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" /> Approve
                    </button>
                  </div>
                </div>

                <div className="overflow-hidden rounded-lg border border-border">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-secondary text-[10px] font-black uppercase text-muted-foreground">
                      <tr>
                        <th className="p-3">Field</th>
                        <th className="p-3">Current</th>
                        <th className="p-3">Requested</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {managedFields.map((field) => {
                        const previous = valueText(entry.request.previous?.[field]);
                        const requested = valueText(entry.request.requested?.[field]);
                        const changed = previous !== requested;
                        return (
                          <tr key={field} className={changed ? 'bg-amber-50/50' : undefined}>
                            <td className="p-3 font-bold text-foreground">{fieldLabels[field]}</td>
                            <td className="p-3 text-muted-foreground">{previous}</td>
                            <td className="p-3 font-semibold text-foreground">{requested}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
