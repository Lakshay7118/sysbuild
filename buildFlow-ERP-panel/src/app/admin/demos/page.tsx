'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '@/components/layout/page-header';
import {
  Calendar,
  Search,
  Building2,
  Mail,
  Phone,
  ArrowUpDown,
  Eye,
  CheckCircle2,
  Clock,
  X
} from 'lucide-react';
import { formatDate } from '@/lib/utils';

export default function DemoSchedulesPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [selectedDemo, setSelectedDemo] = useState<any | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['demo-schedules', search, statusFilter, sortOrder],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      params.set('sortOrder', sortOrder);
      params.set('limit', '50');

      const res = await fetch(`/api/admin/demos?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to load demo schedules');
      return res.json();
    },
  });

  const schedules = data?.data || [];

  return (
    <div className="space-y-6 text-left">
      <PageHeader
        title="Demo Schedules"
        description="View product 1-on-1 demo appointments booked by prospective clients from the landing page calendar."
      />

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-card p-4 border border-border rounded-xl shadow-sm">
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by name, email, company or date..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-background border border-input rounded-lg text-xs outline-none focus:ring-1 focus:ring-primary text-foreground"
          />
        </div>

        {/* Filter & Sort Controls */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-background border border-input rounded-lg text-xs outline-none focus:ring-1 focus:ring-primary text-foreground"
          >
            <option value="ALL">All Statuses</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <button
            onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
            className="flex items-center gap-1.5 px-3 py-2 bg-background border border-input hover:bg-secondary rounded-lg text-xs font-medium text-foreground transition-all cursor-pointer"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            <span>{sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-xs text-muted-foreground space-y-2">
            <div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
            <p>Loading demo schedules from database...</p>
          </div>
        ) : schedules.length === 0 ? (
          <div className="p-12 text-center text-xs text-muted-foreground space-y-2">
            <Calendar className="h-8 w-8 text-muted-foreground/50 mx-auto" />
            <p className="font-semibold text-foreground">No Demo Schedules Found</p>
            <p>No visitors have scheduled product demos matching your filter criteria.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-muted-foreground font-semibold">
                  <th className="py-3 px-4">Visitor Name</th>
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Contact Info</th>
                  <th className="py-3 px-4">Scheduled Date & Time</th>
                  <th className="py-3 px-4">Booking Time</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {schedules.map((item: any) => (
                  <tr key={item.id} className="hover:bg-muted/20 transition-colors">
                    <td className="py-3 px-4 font-bold text-foreground">
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 rounded-full bg-blue-500/10 text-blue-500 font-bold flex items-center justify-center text-xs">
                          {item.fullName.charAt(0).toUpperCase()}
                        </div>
                        <span>{item.fullName}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-muted-foreground/60" />
                        <span>{item.companyName || 'N/A'}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-muted-foreground/60" />
                        <span className="font-mono text-[11px]">{item.email}</span>
                      </div>
                      {item.phone && (
                        <div className="flex items-center gap-1.5 text-[11px]">
                          <Phone className="h-3.5 w-3.5 text-muted-foreground/60" />
                          <span>{item.phone}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-foreground font-semibold">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-primary" />
                        <span>{item.scheduledDate}</span>
                        <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary font-mono text-[10px]">
                          {item.scheduledTime}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground font-mono text-[11px]">
                      {formatDate(item.createdAt)}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-[10px] font-bold">
                        <CheckCircle2 className="h-3 w-3" />
                        <span>{item.status}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setSelectedDemo(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-border hover:bg-secondary text-foreground text-xs font-semibold transition-all cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {selectedDemo && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-6 text-left relative">
            <button
              onClick={() => setSelectedDemo(null)}
              className="absolute right-4 top-4 text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-secondary cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3 border-b border-border pb-4">
              <div className="h-10 w-10 rounded-xl bg-blue-500/10 text-blue-500 font-bold flex items-center justify-center text-lg">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground">Demo Schedule Details</h3>
                <p className="text-xs text-muted-foreground">Persisted in PostgreSQL database</p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-secondary/30 rounded-xl space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Scheduled Date:</span>
                  <span className="font-bold text-foreground">{selectedDemo.scheduledDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Time Slot:</span>
                  <span className="font-bold text-primary font-mono">{selectedDemo.scheduledTime}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Timezone:</span>
                  <span className="font-medium text-foreground">{selectedDemo.timezone}</span>
                </div>
              </div>

              <div className="flex justify-between border-b border-border py-2">
                <span className="text-muted-foreground">Full Name</span>
                <span className="font-semibold text-foreground">{selectedDemo.fullName}</span>
              </div>
              <div className="flex justify-between border-b border-border py-2">
                <span className="text-muted-foreground">Company Name</span>
                <span className="font-semibold text-foreground">{selectedDemo.companyName || 'Not specified'}</span>
              </div>
              <div className="flex justify-between border-b border-border py-2">
                <span className="text-muted-foreground">Email Address</span>
                <span className="font-mono font-semibold text-foreground">{selectedDemo.email}</span>
              </div>
              <div className="flex justify-between border-b border-border py-2">
                <span className="text-muted-foreground">Mobile Phone</span>
                <span className="font-semibold text-foreground">{selectedDemo.phone || 'Not provided'}</span>
              </div>
              <div className="flex justify-between border-b border-border py-2">
                <span className="text-muted-foreground">Booking Created At</span>
                <span className="font-mono text-muted-foreground">{formatDate(selectedDemo.createdAt)}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-muted-foreground">Status</span>
                <span className="font-bold text-emerald-500">{selectedDemo.status}</span>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => setSelectedDemo(null)}
                className="w-full py-2 bg-primary text-primary-foreground font-bold text-xs rounded-xl hover:bg-primary/95 transition-all shadow-md shadow-primary/10 cursor-pointer"
              >
                Close Window
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
