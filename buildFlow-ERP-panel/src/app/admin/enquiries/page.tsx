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
  Info,
  Bot,
  Sparkles,
  AlertTriangle,
  ThumbsUp,
  ThumbsDown,
  Key,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

const STATUS_OPTIONS = [
  { value: 'PENDING', label: 'Pending Enquiries (Active)' },
  { value: 'ALL', label: 'All Statuses' },
  { value: 'NEW', label: 'New' },
  { value: 'CONTACTED', label: 'Contacted' },
  { value: 'QUALIFIED', label: 'Qualified' },
  { value: 'DEMO_SCHEDULED', label: 'Demo Scheduled' },
  { value: 'APPROVED', label: 'Approved (Tenant Company)' },
  { value: 'DECLINED', label: 'Declined' },
  { value: 'SPAM', label: 'Spam' },
];

export default function AdminEnquiries() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [selectedEnquiry, setSelectedEnquiry] = useState<any | null>(null);
  const [noteText, setNoteText] = useState('');

  // Modal Action & Provisioning States
  const [showApproveConfirm, setShowApproveConfirm] = useState(false);
  const [showDeclineConfirm, setShowDeclineConfirm] = useState(false);
  const [declineReason, setDeclineReason] = useState('');
  const [showAiTooltip, setShowAiTooltip] = useState(false);
  const [provisionedInfo, setProvisionedInfo] = useState<any | null>(null);
  const provisionedWorkspaceUrl = provisionedInfo?.tenant?.slug
    ? `${typeof window !== 'undefined' ? window.location.origin : ''}/${provisionedInfo.tenant.slug}`
    : '';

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
    },
  });

  // Real Backend Super Admin Approve Mutation
  const approveEnquiryMutation = useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      const res = await fetch(`/api/enquiries/${id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error?.message || 'Failed to approve enquiry');
      }
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['admin-enquiries'] });
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      setProvisionedInfo(data.data);
      setShowApproveConfirm(false);
      if (selectedEnquiry) {
        setSelectedEnquiry({
          ...selectedEnquiry,
          status: 'APPROVED',
          approvedBy: 'Super Admin',
          approvedAt: new Date().toISOString(),
        });
      }
    },
  });

  // Real Backend Super Admin Decline Mutation
  const declineEnquiryMutation = useMutation({
    mutationFn: async ({ id, declineReason }: { id: string; declineReason: string }) => {
      const res = await fetch(`/api/enquiries/${id}/decline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ declineReason }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error?.message || 'Failed to decline enquiry');
      }
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['admin-enquiries'] });
      setShowDeclineConfirm(false);
      setDeclineReason('');
      if (selectedEnquiry) {
        setSelectedEnquiry({
          ...selectedEnquiry,
          status: 'DECLINED',
          declineReason: data.data?.declineReason || declineReason,
          declinedBy: 'Super Admin',
          declinedAt: new Date().toISOString(),
        });
      }
    },
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'APPROVED':
      case 'CONVERTED':
      case 'CONVERT':
        return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25';
      case 'DEMO_SCHEDULED':
      case 'QUALIFIED':
        return 'bg-blue-500/10 text-blue-400 border border-blue-500/25';
      case 'CONTACTED':
        return 'bg-purple-500/10 text-purple-400 border border-purple-500/25';
      case 'DECLINED':
      case 'CLOSED_LOST':
      case 'SPAM':
        return 'bg-red-500/10 text-red-400 border border-red-500/25';
      default:
        return 'bg-amber-500/10 text-amber-400 border border-amber-500/25';
    }
  };

  const isApproved = selectedEnquiry?.status === 'APPROVED' || selectedEnquiry?.status === 'CONVERTED' || !!selectedEnquiry?.approvedAt;
  const isDeclined = selectedEnquiry?.status === 'DECLINED' || selectedEnquiry?.status === 'CLOSED_LOST' || !!selectedEnquiry?.declinedAt;

  return (
    <div className="space-y-6 text-left">
      <PageHeader
        title="Super Admin — Landing Page Free Trial Enquiries"
        description="Review persistent corporate enquiries stored in PostgreSQL. Approve enquiries to auto-provision Tenant Companies or decline with automated queue notifications."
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
              className="py-2 px-3 text-xs bg-background border border-border rounded-lg text-foreground focus:outline-none focus:border-primary font-medium"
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
                        value={enq.status === 'CONVERT' ? 'APPROVED' : enq.status}
                        onChange={(e) => updateEnquiryMutation.mutate({ id: enq.id, status: e.target.value })}
                        className="py-1 px-2 text-[10px] bg-background border border-border rounded font-semibold text-foreground focus:outline-none focus:border-primary"
                      >
                        <option value="NEW">NEW</option>
                        <option value="CONTACTED">CONTACTED</option>
                        <option value="QUALIFIED">QUALIFIED</option>
                        <option value="DEMO_SCHEDULED">DEMO_SCHEDULED</option>
                        <option value="APPROVED">APPROVED</option>
                        <option value="DECLINED">DECLINED</option>
                        <option value="SPAM">SPAM</option>
                      </select>
                    </td>
                    <td className="p-4 text-center">
                      <button
                        onClick={() => {
                          setSelectedEnquiry(enq);
                          setNoteText(enq.notes || '');
                          setShowApproveConfirm(false);
                          setShowDeclineConfirm(false);
                          setDeclineReason('');
                          setProvisionedInfo(null);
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
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-2xl w-full space-y-5 shadow-2xl my-8 max-h-[90vh] overflow-y-auto text-left">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-foreground">{selectedEnquiry.companyName}</h3>
                <p className="text-xs text-muted-foreground">Enquiry ID: {selectedEnquiry.id}</p>
              </div>
              <span className={cn('text-[10px] font-bold px-3 py-1 rounded-full border', getStatusBadge(selectedEnquiry.status))}>
                {selectedEnquiry.status}
              </span>
            </div>

            {/* Basic Info Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-secondary/20 p-3.5 rounded-xl border border-border">
              <div>
                <span className="text-muted-foreground block text-[10px] font-semibold">Contact Person</span>
                <span className="font-bold text-foreground">{selectedEnquiry.contactPerson || selectedEnquiry.ownerName}</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[10px] font-semibold">Email</span>
                <span className="font-semibold text-foreground truncate block">{selectedEnquiry.email}</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[10px] font-semibold">Phone</span>
                <span className="font-semibold text-foreground">{selectedEnquiry.phone || 'N/A'}</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[10px] font-semibold">Location</span>
                <span className="font-semibold text-foreground">{[selectedEnquiry.city, selectedEnquiry.state].filter(Boolean).join(', ') || 'N/A'}</span>
              </div>
            </div>

            {/* Customer Message */}
            <div>
              <span className="text-muted-foreground block text-[10px] font-bold uppercase tracking-wider mb-1">Customer Remarks / Message</span>
              <p className="p-3 rounded-xl bg-secondary/30 border border-border text-xs text-foreground font-mono leading-relaxed">
                {selectedEnquiry.message || 'No remarks provided.'}
              </p>
            </div>

            {/* 🤖 AI COMPANY ANALYSIS SECTION (Clean Executive Style) */}
            <div className="rounded-xl border border-border bg-card p-4 space-y-4 shadow-sm relative">
              {/* Section Header with Tooltip */}
              <div className="flex items-center justify-between border-b border-border pb-2.5">
                <div className="flex items-center gap-2">
                  <Bot className="h-4 w-4 text-primary" />
                  <h4 className="text-xs font-bold text-foreground tracking-wide">AI Company Analysis</h4>

                  {/* Info Icon & Tooltip */}
                  <div className="relative inline-block ml-1">
                    <button
                      type="button"
                      onMouseEnter={() => setShowAiTooltip(true)}
                      onMouseLeave={() => setShowAiTooltip(false)}
                      onClick={() => setShowAiTooltip(!showAiTooltip)}
                      className="p-0.5 rounded-full text-muted-foreground hover:text-foreground transition-all focus:outline-none"
                      title="AI Disclaimer"
                    >
                      <Info className="h-3.5 w-3.5" />
                    </button>

                    {showAiTooltip && (
                      <div className="absolute left-0 bottom-6 z-50 w-72 p-3 text-[11px] leading-relaxed bg-popover border border-border rounded-xl text-popover-foreground shadow-xl backdrop-blur-md">
                        <p>
                          AI analysis is an intelligent recommendation generated from available company information, market signals, business indicators and historical data patterns. It may not always be completely accurate and should be used only as a decision-support tool. Final approval should always be verified by the Super Admin.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <span className="text-[10px] font-mono text-muted-foreground uppercase font-medium">
                  Read Only
                </span>
              </div>

              {/* Assessment Metrics Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-lg bg-secondary/20 border border-border space-y-0.5">
                  <span className="text-[10px] font-semibold text-muted-foreground block">AI Suitability</span>
                  <span className="text-xs font-bold text-foreground">Good Fit</span>
                </div>

                <div className="p-3 rounded-lg bg-secondary/20 border border-border space-y-0.5">
                  <span className="text-[10px] font-semibold text-muted-foreground block">Recommendation</span>
                  <span className="text-xs font-bold text-foreground">Moderate Fit</span>
                </div>

                <div className="p-3 rounded-lg bg-secondary/20 border border-border space-y-0.5">
                  <span className="text-[10px] font-semibold text-muted-foreground block">Confidence Score</span>
                  <span className="text-xs font-bold text-primary">82%</span>
                </div>

                <div className="p-3 rounded-lg bg-secondary/20 border border-border space-y-0.5">
                  <span className="text-[10px] font-semibold text-muted-foreground block">Risk & Adoption</span>
                  <span className="text-xs font-bold text-foreground">Low Risk / High Adoption</span>
                </div>
              </div>

              {/* Single Clean Progress Indicator */}
              <div className="p-3 rounded-lg bg-secondary/20 border border-border space-y-1.5">
                <div className="flex justify-between items-center text-[10px]">
                  <span className="font-semibold text-muted-foreground">Overall Qualification Score</span>
                  <span className="font-bold text-foreground">78 / 100</span>
                </div>
                <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full w-[78%] transition-all duration-300" />
                </div>
              </div>

              {/* AI Summary */}
              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1">AI Assessment Summary</span>
                <p className="p-3 rounded-lg bg-secondary/15 border border-border text-xs text-muted-foreground leading-relaxed font-normal">
                  "Future AI engine will analyze company profile, construction type, company size, technology adoption, active projects, employee count, previous software usage, market signals, digital presence and other business indicators before generating this recommendation."
                </p>
              </div>

              {/* Clean Indicators */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-semibold text-foreground uppercase tracking-wider block">
                    Strength Indicators
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {['Multiple Active Projects', 'Commercial Construction', 'Growing Business', 'Digital Ready'].map((s) => (
                      <span key={s} className="px-2.5 py-1 rounded-md text-[10px] font-medium bg-secondary/40 text-foreground border border-border">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[10px] font-semibold text-foreground uppercase tracking-wider block">
                    Risk Indicators
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {['Small Team', 'Low Technology Adoption', 'Budget Sensitive', 'Limited Growth Signals'].map((r) => (
                      <span key={r} className="px-2.5 py-1 rounded-md text-[10px] font-medium bg-secondary/40 text-muted-foreground border border-border">
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Internal Admin Notes */}
            <div>
              <label className="text-muted-foreground block text-[10px] font-bold uppercase tracking-wider mb-1">
                Internal Admin Notes (Saved to PostgreSQL)
              </label>
              <textarea
                rows={3}
                placeholder="Enter internal follow-up notes or call remarks..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                className="w-full p-2.5 text-xs bg-background border border-border rounded-xl text-foreground focus:outline-none focus:border-primary"
              />
            </div>

            {/* Provisioned Credentials Banner (On Approval Success) */}
            {provisionedInfo && (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-400 space-y-2">
                <div className="flex items-center gap-2 font-bold text-emerald-300">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Tenant Company & Admin Account Successfully Provisioned!</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono bg-black/40 p-3 rounded-lg border border-emerald-500/20">
                  <div><span className="text-muted-foreground">Workspace Slug:</span> <strong className="text-foreground">/{provisionedInfo.tenant?.slug}</strong></div>
                  <div><span className="text-muted-foreground">Login Email:</span> <strong className="text-foreground">{provisionedInfo.user?.email}</strong></div>
                  <div className="col-span-2">
                    <span className="text-muted-foreground">Workspace URL:</span>{' '}
                    <strong className="text-foreground break-all">{provisionedWorkspaceUrl}</strong>
                  </div>
                  <div className="col-span-2 flex items-center gap-2">
                    <Key className="h-3.5 w-3.5 text-amber-400" />
                    <span className="text-muted-foreground">Temporary Password:</span>
                    <span className="font-bold text-amber-300">{provisionedInfo.tempPassword}</span>
                  </div>
                </div>
                <div className="text-[10px] text-emerald-300 flex items-center gap-1 pt-1">
                  <span>✉️ Welcome email job published to asynchronous queue (tenant-email-queue).</span>
                </div>
              </div>
            )}

            {/* Audit Logs Banner (If Approved or Declined) */}
            {(selectedEnquiry.approvedBy || selectedEnquiry.approvedAt) && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-400 flex items-center justify-between">
                <span>✅ Approved by <strong className="text-emerald-300">{selectedEnquiry.approvedBy || 'Super Admin'}</strong></span>
                <span className="font-mono text-[10px]">{new Date(selectedEnquiry.approvedAt || Date.now()).toLocaleString()}</span>
              </div>
            )}

            {(selectedEnquiry.declinedBy || selectedEnquiry.declinedAt || selectedEnquiry.declineReason) && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-400 space-y-1">
                <div className="flex items-center justify-between">
                  <span>❌ Declined by <strong className="text-red-300">{selectedEnquiry.declinedBy || 'Super Admin'}</strong></span>
                  <span className="font-mono text-[10px]">{new Date(selectedEnquiry.declinedAt || Date.now()).toLocaleString()}</span>
                </div>
                {selectedEnquiry.declineReason && (
                  <div className="text-[11px] text-red-300 italic font-mono bg-black/30 p-2 rounded border border-red-500/20">
                    Super Admin Remark: "{selectedEnquiry.declineReason}"
                  </div>
                )}
              </div>
            )}

            {/* Modal Action Buttons Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
              <button
                type="button"
                onClick={() => setSelectedEnquiry(null)}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-secondary text-foreground hover:bg-secondary/80 transition-all"
              >
                Close
              </button>

              <div className="flex flex-wrap items-center gap-2.5">
                {/* Decline Button */}
                <button
                  type="button"
                  onClick={() => setShowDeclineConfirm(true)}
                  disabled={isDeclined || approveEnquiryMutation.isPending || declineEnquiryMutation.isPending}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white shadow-lg shadow-red-600/20 transition-all flex items-center gap-1.5"
                >
                  <ThumbsDown className="h-3.5 w-3.5" />
                  <span>{isDeclined ? 'Declined' : 'Decline'}</span>
                </button>

                {/* Approve Button */}
                <button
                  type="button"
                  onClick={() => setShowApproveConfirm(true)}
                  disabled={isApproved || approveEnquiryMutation.isPending || declineEnquiryMutation.isPending}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white shadow-lg shadow-emerald-600/20 transition-all flex items-center gap-1.5"
                >
                  {approveEnquiryMutation.isPending ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ThumbsUp className="h-3.5 w-3.5" />
                  )}
                  <span>{isApproved ? 'Approved' : 'Approve'}</span>
                </button>

                {/* Save Notes Button */}
                <button
                  type="button"
                  onClick={() =>
                    updateEnquiryMutation.mutate({
                      id: selectedEnquiry.id,
                      notes: noteText,
                    })
                  }
                  disabled={updateEnquiryMutation.isPending}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-md"
                >
                  Save Notes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog: Approve */}
      {showApproveConfirm && selectedEnquiry && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl text-left">
            <div className="flex items-center gap-3 text-emerald-400">
              <CheckCircle2 className="h-6 w-6 shrink-0" />
              <h4 className="text-base font-bold text-foreground">Approve this enquiry?</h4>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              This action will approve <strong className="text-foreground">{selectedEnquiry.companyName}</strong> and execute the following automated workflow:
            </p>
            <ul className="text-xs space-y-1.5 text-foreground bg-secondary/30 p-3 rounded-xl border border-border font-medium">
              <li className="flex items-center gap-2 text-emerald-400">✓ Create a Tenant Company record</li>
              <li className="flex items-center gap-2 text-emerald-400">✓ Create Company Admin User</li>
              <li className="flex items-center gap-2 text-emerald-400">✓ Generate secure login credentials</li>
              <li className="flex items-center gap-2 text-emerald-400">✓ Send Welcome Email via RabbitMQ queue</li>
              <li className="flex items-center gap-2 text-emerald-400">✓ Remove from Pending Enquiries list</li>
            </ul>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowApproveConfirm(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-secondary text-foreground hover:bg-secondary/80"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => approveEnquiryMutation.mutate({ id: selectedEnquiry.id })}
                disabled={approveEnquiryMutation.isPending}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5"
              >
                {approveEnquiryMutation.isPending && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                <span>Approve & Provision</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog: Decline */}
      {showDeclineConfirm && selectedEnquiry && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl text-left">
            <div className="flex items-center gap-3 text-red-400">
              <AlertTriangle className="h-6 w-6 shrink-0" />
              <h4 className="text-base font-bold text-foreground">Decline this enquiry?</h4>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Please enter a reason for declining <strong className="text-foreground">{selectedEnquiry.companyName}</strong>'s enquiry. This message will be highlighted in the notification email sent to the prospect.
            </p>
            <textarea
              rows={3}
              required
              placeholder="Enter decline reason (required for audit & email notice)..."
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              className="w-full p-2.5 text-xs bg-background border border-border rounded-xl text-foreground focus:outline-none focus:border-red-500 font-sans"
            />
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowDeclineConfirm(false);
                  setDeclineReason('');
                }}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-secondary text-foreground hover:bg-secondary/80"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => declineEnquiryMutation.mutate({ id: selectedEnquiry.id, declineReason })}
                disabled={!declineReason.trim() || declineEnquiryMutation.isPending}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white shadow-md flex items-center gap-1.5"
              >
                {declineEnquiryMutation.isPending && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                <span>Confirm Decline</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
