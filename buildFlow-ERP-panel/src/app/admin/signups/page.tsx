'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '@/components/layout/page-header';
import {
  UserPlus,
  Search,
  Calendar,
  Building2,
  Mail,
  Phone,
  ArrowUpDown,
  Eye,
  CheckCircle2,
  X
} from 'lucide-react';
import { formatDate } from '@/lib/utils';

export default function VisitorSignupsPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [selectedSignup, setSelectedSignup] = useState<any | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['visitor-signups', search, statusFilter, sortOrder],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      params.set('sortOrder', sortOrder);
      params.set('limit', '50');

      const res = await fetch(`/api/admin/signups?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to load signups');
      return res.json();
    },
  });

  const signups = data?.data || [];

  return (
    <div className="space-y-6 text-left">
      <PageHeader
        title="New User Data"
        description="View users who registered on the BuildFlow landing page with registration date & time details."
      />

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-card p-4 border border-border rounded-xl shadow-sm">
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search name, company, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
          />
        </div>

        {/* Filters & Sorting */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-border rounded-lg bg-background text-foreground outline-none focus:border-primary cursor-pointer font-medium"
          >
            <option value="ALL">All Statuses</option>
            <option value="REGISTERED">Registered</option>
            <option value="ACTIVE">Active</option>
          </select>

          <button
            onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-border rounded-lg bg-background hover:bg-secondary text-foreground transition-all cursor-pointer"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            <span>Date: {sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}</span>
          </button>
        </div>
      </div>

      {/* Main Table */}
      {isLoading ? (
        <div className="p-12 border border-border rounded-xl bg-card space-y-4 animate-pulse">
          <div className="h-8 bg-secondary/20 rounded w-full" />
          <div className="h-8 bg-secondary/20 rounded w-full" />
          <div className="h-8 bg-secondary/20 rounded w-full" />
        </div>
      ) : signups.length === 0 ? (
        <div className="p-12 text-center border border-border rounded-xl bg-card space-y-3">
          <div className="w-12 h-12 rounded-full bg-secondary/40 flex items-center justify-center mx-auto text-muted-foreground">
            <UserPlus className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-foreground">No Visitor Registrations Found</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {search ? 'No visitor signups matched your search query.' : 'New landing page registrations will appear here in real time.'}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs text-foreground">
              <thead>
                <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground text-[10px]">
                  <th className="p-4">Visitor Profile</th>
                  <th className="p-4">Company Name</th>
                  <th className="p-4">Contact Info</th>
                  <th className="p-4">Registration Date & Time</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {signups.map((signup: any) => (
                  <tr key={signup.id} className="hover:bg-secondary/15 transition-all">
                    {/* Visitor Profile */}
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20 flex items-center justify-center font-bold text-sm shrink-0">
                          {signup.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-bold text-foreground">{signup.fullName}</div>
                          <div className="text-[10px] text-muted-foreground mt-0.5">Source: {signup.source}</div>
                        </div>
                      </div>
                    </td>

                    {/* Company Name */}
                    <td className="p-4">
                      <div className="flex items-center gap-1.5 font-semibold text-foreground">
                        <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span>{signup.companyName || 'N/A'}</span>
                      </div>
                    </td>

                    {/* Contact Info */}
                    <td className="p-4 space-y-1">
                      <div className="flex items-center gap-1.5 font-medium text-foreground">
                        <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span>{signup.email}</span>
                      </div>
                      {signup.phone && (
                        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                          <Phone className="h-3 w-3 shrink-0" />
                          <span>{signup.phone}</span>
                        </div>
                      )}
                    </td>

                    {/* Registration Date */}
                    <td className="p-4">
                      <div className="flex items-center gap-1.5 text-muted-foreground font-mono text-[11px]">
                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                        <span>{formatDate(signup.createdAt)}</span>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="p-4">
                      <span className="text-[9px] font-bold px-2.5 py-0.5 rounded-full border bg-emerald-500/10 text-emerald-500 border-emerald-500/25 inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        <span>{signup.status}</span>
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="p-4 text-center">
                      <button
                        onClick={() => setSelectedSignup(signup)}
                        className="px-3 py-1.5 text-[10px] font-bold rounded border border-border bg-background hover:bg-secondary text-primary transition-all inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View Details</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {selectedSignup && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-5 text-left relative">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2 font-bold text-foreground text-sm">
                <UserPlus className="h-4.5 w-4.5 text-blue-500" />
                <span>Visitor Registration Details</span>
              </div>
              <button
                onClick={() => setSelectedSignup(null)}
                className="p-1 rounded bg-secondary/50 hover:bg-secondary text-muted-foreground hover:text-foreground transition-all cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs text-foreground">
              <div className="p-3.5 rounded-xl bg-secondary/30 border border-border space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Full Name:</span>
                  <span className="font-bold text-foreground">{selectedSignup.fullName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Company Name:</span>
                  <span className="font-semibold text-foreground">{selectedSignup.companyName || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Work Email:</span>
                  <span className="font-mono text-foreground font-semibold">{selectedSignup.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Mobile Phone:</span>
                  <span className="font-mono text-foreground">{selectedSignup.phone || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Registered On:</span>
                  <span className="font-mono text-foreground">{formatDate(selectedSignup.createdAt)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Source Channel:</span>
                  <span className="font-semibold text-foreground">{selectedSignup.source}</span>
                </div>
              </div>
            </div>

            <div className="pt-2 text-right">
              <button
                onClick={() => setSelectedSignup(null)}
                className="px-4 py-2 text-xs font-semibold bg-secondary hover:bg-secondary/80 text-foreground rounded-lg transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
