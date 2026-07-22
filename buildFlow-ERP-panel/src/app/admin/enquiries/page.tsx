'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PageHeader } from '@/components/layout/page-header';
import {
  Inbox,
  Building,
  Mail,
  Phone,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  UserCheck,
  FileText,
  Plus,
  RefreshCw,
  MapPin,
  Briefcase,
  Users,
  MessageSquare,
  ArrowRight,
} from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All Statuses' },
  { value: 'NEW', label: 'New' },
  { value: 'CONTACTED', label: 'Contacted' },
  { value: 'QUALIFIED', label: 'Qualified' },
  { value: 'DEMO_SCHEDULED', label: 'Demo Scheduled' },
  { value: 'PROPOSAL_SENT', label: 'Proposal Sent' },
  { value: 'NEGOTIATION', label: 'Negotiation' },
  { value: 'CONVERTED', label: 'Converted' },
  { value: 'CLOSED_LOST', label: 'Closed Lost' },
  { value: 'SPAM', label: 'Spam' },
];

export default function AdminEnquiries() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedEnquiry, setSelectedEnquiry] = useState<any | null>(null);
  const [noteText, setNoteText] = useState('');

  // Query enquiries from Express PostgreSQL via Next.js proxy
  const { data: enquiriesResult, isLoading, isRefetching, refetch } = useQuery<any>({
    queryKey: ['admin-enquiries', search, statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);

      const res = await fetch(`/api/enquiries?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to load enquiries from PostgreSQL');
      const data = await res.json();
      return data;
    },
  });

  const enquiries = enquiriesResult?.data || (Array.isArray(enquiriesResult) ? enquiriesResult : []);

  // Update status & notes mutation
  const updateEnquiryMutation = useMutation({
    mutationFn: async ({ id, status, notes }: { id: string; status?: string; notes?: string }) => {
      const res = await fetch('/api/enquiries', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status, notes }),
      });
      if (!res.ok) throw new Error('Failed to update enquiry');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-enquiries'] });
      if (selectedEnquiry) {
        setSelectedEnquiry(null);
        setNoteText('');
      }
    },
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'CONVERTED':
      case 'APPROVED':
        return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25';
      case 'DEMO_SCHEDULED':
      case 'QUALIFIED':
        return 'bg-blue-500/10 text-blue-400 border border-blue-500/25';
      case 'CONTACTED':
        return 'bg-purple-500/10 text-purple-400 border border-purple-500/25';
      case 'CLOSED_LOST':
      case 'SPAM':
        return 'bg-red-500/10 text-red-400 border border-red-500/25';
      default:
        return 'bg-amber-500/10 text-amber-400 border border-amber-500/25';
    }
  };

  return (
    <div className="space-y-6 text-left">
      <PageHeader
        title="Super Admin — Landing Page Free Trial Enquiries"
        description="Review persistent corporate enquiries stored in PostgreSQL. Manage sales qualification pipeline and convert prospects."
      />

      {/* Action Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl border border-border bg-card">
        <div className="flex flex-1 items-center gap-3 w-full">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search company, contact, email, phone, city..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-background border border-border rounded-lg text-foreground focus:outline-none focus:border-primary"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="py-2 px-3 text-xs bg-background border border-border rounded-lg text-foreground focus:outline-none focus:border-primary"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => refetch()}
            disabled={isRefetching}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-secondary hover:bg-secondary/80 text-foreground transition-all"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isRefetching && 'animate-spin')} />
            <span>Refresh DB Data</span>
          </button>

          <Link
            href="/free-trial"
            target="_blank"
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-md"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Open Landing Page Form</span>
          </Link>
        </div>
      </div>

      {/* Main Enquiries Table */}
      {isLoading ? (
        <div className="p-12 border border-border rounded-xl bg-card space-y-4 animate-pulse">
          <div className="h-8 bg-secondary/20 rounded w-full" />
          <div className="h-8 bg-secondary/20 rounded w-full" />
          <div className="h-8 bg-secondary/20 rounded w-full" />
        </div>
      ) : enquiries.length === 0 ? (
        <div className="py-20 text-center border border-dashed border-border rounded-xl bg-card">
          <Inbox className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <h3 className="text-sm font-bold text-foreground">No Enquiries Found</h3>
          <p className="text-xs text-muted-foreground mt-1">
            Submit a request using the Landing Page form at <Link href="/free-trial" className="text-primary underline">/free-trial</Link> to view data here.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs text-foreground">
              <thead>
                <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="p-4">Company & Location</th>
                  <th className="p-4">Contact Details</th>
                  <th className="p-4">Industry & Size</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Submitted Date</th>
                  <th className="p-4 text-center">Status Action</th>
                  <th className="p-4 text-center">Notes / View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {enquiries.map((enq: any) => (
                  <tr key={enq.id} className="hover:bg-secondary/15 transition-all">
                    <td className="p-4 font-bold text-foreground">
                      <div className="flex items-center gap-2">
                        <Building className="h-4 w-4 text-primary shrink-0" />
                        <div>
                          <div className="font-bold text-foreground">{enq.companyName}</div>
                          {(enq.city || enq.state) && (
                            <div className="text-[10px] text-muted-foreground flex items-center gap-1 font-normal mt-0.5">
                              <MapPin className="h-3 w-3" />
                              <span>
                                {[enq.city, enq.state, enq.country].filter(Boolean).join(', ')}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="font-semibold text-foreground">{enq.contactPerson || enq.ownerName}</div>
                      <div className="text-[10px] text-muted-foreground mt-1 flex flex-col gap-0.5">
                        <span className="flex items-center gap-1">
                          <Mail className="h-3 w-3" /> {enq.email}
                        </span>
                        {enq.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3" /> {enq.phone}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-4 text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Briefcase className="h-3 w-3 text-muted-foreground" />
                        <span>{enq.industry || 'Construction'}</span>
                      </div>
                      <div className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                        <Users className="h-3 w-3" />
                        <span>{enq.companySize || '1-50'} employees</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={cn('text-[9px] font-bold px-2.5 py-0.5 rounded-full border', getStatusBadge(enq.status))}>
                        {enq.status}
                      </span>
                    </td>
                    <td className="p-4 text-muted-foreground whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        <span>{new Date(enq.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <select
                        value={enq.status}
                        onChange={(e) => updateEnquiryMutation.mutate({ id: enq.id, status: e.target.value })}
                        className="py-1 px-2 text-[10px] bg-background border border-border rounded font-semibold text-foreground focus:outline-none focus:border-primary"
                      >
                        <option value="NEW">NEW</option>
                        <option value="CONTACTED">CONTACTED</option>
                        <option value="QUALIFIED">QUALIFIED</option>
                        <option value="DEMO_SCHEDULED">DEMO_SCHEDULED</option>
                        <option value="PROPOSAL_SENT">PROPOSAL_SENT</option>
                        <option value="NEGOTIATION">NEGOTIATION</option>
                        <option value="CONVERTED">CONVERTED</option>
                        <option value="CLOSED_LOST">CLOSED_LOST</option>
                        <option value="SPAM">SPAM</option>
                      </select>
                    </td>
                    <td className="p-4 text-center">
                      <button
                        onClick={() => {
                          setSelectedEnquiry(enq);
                          setNoteText(enq.notes || '');
                        }}
                        className="px-3 py-1.5 text-[10px] font-semibold rounded bg-secondary hover:bg-secondary/80 text-foreground transition-all inline-flex items-center gap-1"
                      >
                        <FileText className="h-3 w-3" />
                        <span>View / Notes</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Enquiry Detail Modal */}
      {selectedEnquiry && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-base font-bold text-foreground">{selectedEnquiry.companyName}</h3>
                <p className="text-xs text-muted-foreground">ID: {selectedEnquiry.id}</p>
              </div>
              <span className={cn('text-[9px] font-bold px-2.5 py-0.5 rounded-full border', getStatusBadge(selectedEnquiry.status))}>
                {selectedEnquiry.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-muted-foreground block text-[10px]">Contact Person</span>
                <span className="font-semibold">{selectedEnquiry.contactPerson || selectedEnquiry.ownerName}</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[10px]">Email</span>
                <span className="font-semibold">{selectedEnquiry.email}</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[10px]">Phone</span>
                <span className="font-semibold">{selectedEnquiry.phone || 'N/A'}</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[10px]">Location</span>
                <span className="font-semibold">{[selectedEnquiry.city, selectedEnquiry.state].filter(Boolean).join(', ') || 'N/A'}</span>
              </div>
            </div>

            <div>
              <span className="text-muted-foreground block text-[10px] mb-1">Customer Remarks / Message</span>
              <p className="p-3 rounded-lg bg-secondary/30 border border-border text-xs text-foreground font-mono">
                {selectedEnquiry.message || 'No remarks provided.'}
              </p>
            </div>

            <div>
              <label className="text-muted-foreground block text-[10px] font-semibold mb-1">Internal Admin Notes (Saved to PostgreSQL)</label>
              <textarea
                rows={3}
                placeholder="Enter internal follow-up notes or call remarks..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                className="w-full p-2 text-xs bg-background border border-border rounded-lg text-foreground focus:outline-none focus:border-primary"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setSelectedEnquiry(null)}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-secondary text-foreground hover:bg-secondary/80"
              >
                Close
              </button>

              <button
                onClick={() =>
                  updateEnquiryMutation.mutate({
                    id: selectedEnquiry.id,
                    notes: noteText,
                  })
                }
                disabled={updateEnquiryMutation.isPending}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
              >
                Save Notes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
