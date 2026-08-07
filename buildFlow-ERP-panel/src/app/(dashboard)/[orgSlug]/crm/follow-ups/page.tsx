'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { authFetch } from '@/lib/auth-fetch';
import { Calendar, Clock, Phone, Mail, CheckCircle2, Plus, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LeadOption {
  id: string;
  companyName: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
}

interface FollowUp {
  id: string;
  leadId?: string | null;
  leadName: string;
  companyName: string;
  phone: string;
  email: string;
  type: 'CALL' | 'EMAIL' | 'MEETING';
  notes: string;
  dueDate: string;
  status: 'UPCOMING' | 'TODAY' | 'MISSED' | 'COMPLETED';
}

const FOLLOW_UP_TABS: FollowUp['status'][] = ['TODAY', 'UPCOMING', 'MISSED', 'COMPLETED'];

function todayValue() {
  return new Date().toISOString().split('T')[0];
}

function activityStatus(activity: any, dueDate: Date): FollowUp['status'] {
  const todayStr = todayValue();
  const dueDateStr = dueDate.toISOString().split('T')[0];

  if (activity.status === 'COMPLETED') return 'COMPLETED';
  if (dueDateStr === todayStr) return 'TODAY';
  if (dueDate < new Date()) return 'MISSED';
  return 'UPCOMING';
}

export default function FollowUpsPage() {
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [leads, setLeads] = useState<LeadOption[]>([]);
  const [activeTab, setActiveTab] = useState<FollowUp['status']>('TODAY');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);

  const [formLeadId, setFormLeadId] = useState('');
  const [formType, setFormType] = useState<FollowUp['type']>('CALL');
  const [formDueDate, setFormDueDate] = useState(todayValue());
  const [formDueTime, setFormDueTime] = useState('10:00');
  const [formNotes, setFormNotes] = useState('');

  const fetchFollowUps = async () => {
    try {
      setLoading(true);
      const [leadsRes, actRes] = await Promise.all([
        authFetch('/api/crm/leads'),
        authFetch('/api/crm/activities'),
      ]);

      const leadsJson = await leadsRes.json().catch(() => null);
      const leadRows = Array.isArray(leadsJson?.data) ? leadsJson.data : [];
      const leadOptions: LeadOption[] = leadRows.map((lead: any) => ({
        id: lead.id,
        companyName: lead.companyName,
        contactPerson: lead.contactPerson,
        phone: lead.phone,
        email: lead.email,
      }));
      setLeads(leadOptions);

      const activitiesJson = await actRes.json().catch(() => null);
      const activities = Array.isArray(activitiesJson?.data) ? activitiesJson.data : [];

      const mappedFollowUps: FollowUp[] = activities
        .filter((activity: any) => ['CALL', 'EMAIL', 'MEETING'].includes(activity.type || 'CALL'))
        .map((activity: any) => {
          const dueDate = activity.dueDate ? new Date(activity.dueDate) : new Date();
          const relatedLead = leadOptions.find((lead) => lead.id === activity.leadId);

          return {
            id: activity.id,
            leadId: activity.leadId,
            leadName: relatedLead?.contactPerson || activity.user?.firstName || 'CRM Contact',
            companyName: relatedLead?.companyName || activity.subject || 'CRM Activity',
            phone: relatedLead?.phone || '',
            email: relatedLead?.email || activity.user?.email || '',
            type: (activity.type || 'CALL') as FollowUp['type'],
            notes: activity.description || activity.subject || 'Follow-up activity',
            dueDate: dueDate.toISOString().split('T')[0],
            status: activityStatus(activity, dueDate),
          };
        });

      setFollowUps(mappedFollowUps);
    } catch (err) {
      console.error('Failed to fetch follow ups:', err);
      setFollowUps([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFollowUps();
  }, []);

  const markCompleted = async (id: string) => {
    const res = await authFetch(`/api/crm/activities?id=${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'COMPLETED' }),
    });

    if (res.ok) {
      setFollowUps((prev) => prev.map((item) => item.id === id ? { ...item, status: 'COMPLETED' } : item));
    }
  };

  const handleCreateFollowUp = async (event: React.FormEvent) => {
    event.preventDefault();
    const selectedLead = leads.find((lead) => lead.id === formLeadId);
    if (!selectedLead) return;

    setSaving(true);
    try {
      const res = await authFetch('/api/crm/activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadId: selectedLead.id,
          subject: `${formType === 'CALL' ? 'Call' : formType === 'EMAIL' ? 'Email' : 'Meeting'} follow-up - ${selectedLead.companyName}`,
          type: formType,
          description: formNotes || `Follow up with ${selectedLead.contactPerson || selectedLead.companyName}`,
          dueDate: new Date(`${formDueDate}T${formDueTime}:00`).toISOString(),
          status: 'PENDING',
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok || payload?.success === false) {
        throw new Error(payload?.error?.message || 'Failed to create follow-up');
      }

      setShowFollowUpModal(false);
      setFormLeadId('');
      setFormType('CALL');
      setFormDueDate(todayValue());
      setFormDueTime('10:00');
      setFormNotes('');
      await fetchFollowUps();
    } catch (err: any) {
      alert(err.message || 'Failed to create follow-up');
    } finally {
      setSaving(false);
    }
  };

  const filteredFollowUps = useMemo(() => {
    const searchLower = search.toLowerCase();
    return followUps.filter((item) => {
      const matchesTab = item.status === activeTab;
      const matchesSearch =
        item.leadName.toLowerCase().includes(searchLower) ||
        item.companyName.toLowerCase().includes(searchLower);
      return matchesTab && matchesSearch;
    });
  }, [activeTab, followUps, search]);

  const tabCounts = useMemo(() => ({
    TODAY: followUps.filter((item) => item.status === 'TODAY').length,
    UPCOMING: followUps.filter((item) => item.status === 'UPCOMING').length,
    MISSED: followUps.filter((item) => item.status === 'MISSED').length,
    COMPLETED: followUps.filter((item) => item.status === 'COMPLETED').length,
  }), [followUps]);

  return (
    <div className="p-6 space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="CRM Follow-up Tasks"
        description="Schedule outreach after a lead is contacted, then track pending, missed, and completed actions."
        actions={
          <button
            onClick={() => setShowFollowUpModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F4C81] text-white text-xs font-bold hover:bg-[#0C3B65] shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Follow-up
          </button>
        }
      />

      <div className="flex items-center justify-between border-b border-border pb-3 gap-2 overflow-x-auto">
        <div className="flex items-center gap-2">
          {FOLLOW_UP_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                'px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 border',
                activeTab === tab
                  ? tab === 'TODAY' ? 'bg-blue-500/10 text-blue-600 border-blue-500/30'
                    : tab === 'UPCOMING' ? 'bg-violet-500/10 text-violet-600 border-violet-500/30'
                    : tab === 'MISSED' ? 'bg-rose-500/10 text-rose-600 border-rose-500/30'
                    : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                  : 'bg-card text-muted-foreground border-border hover:bg-muted hover:text-foreground'
              )}
            >
              <span>{tab === 'TODAY' ? 'Today' : tab === 'UPCOMING' ? 'Upcoming' : tab === 'MISSED' ? 'Missed' : 'Completed'}</span>
              <span className={cn(
                'px-1.5 py-0.5 rounded-full text-[10px] font-bold',
                activeTab === tab ? 'bg-white/40 text-current' : 'bg-muted text-muted-foreground'
              )}>
                {tabCounts[tab]}
              </span>
            </button>
          ))}
        </div>

        <div className="relative w-64 shrink-0">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search lead or company..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:outline-none focus:border-primary"
          />
        </div>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="p-12 text-center bg-card border border-border rounded-xl">
            <p className="text-muted-foreground text-xs font-semibold">Loading follow-ups...</p>
          </div>
        ) : filteredFollowUps.length === 0 ? (
          <div className="p-12 text-center bg-card border border-border rounded-xl space-y-2">
            <CheckCircle2 className="w-8 h-8 text-muted-foreground mx-auto" />
            <p className="text-muted-foreground text-xs">No follow-up tasks found for tab <strong>{activeTab}</strong>.</p>
          </div>
        ) : (
          filteredFollowUps.map((item) => (
            <div
              key={item.id}
              className="bg-card border border-border hover:border-muted-foreground/40 transition-all rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm"
            >
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn(
                    'text-[10px] font-extrabold px-2 py-0.5 rounded border uppercase',
                    item.type === 'CALL' ? 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                      : item.type === 'EMAIL' ? 'bg-sky-500/10 text-sky-600 border-sky-500/20'
                        : 'bg-indigo-500/10 text-indigo-600 border-indigo-500/20'
                  )}>
                    {item.type}
                  </span>
                  <h3 className="font-bold text-foreground text-base">{item.companyName}</h3>
                  <span className="text-xs text-muted-foreground">Contact: <strong className="text-foreground">{item.leadName}</strong></span>
                </div>

                <p className="text-xs text-muted-foreground bg-muted/40 p-2.5 rounded-lg border border-border">
                  {item.notes}
                </p>

                <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" />
                    {item.phone || '-'}
                  </span>
                  <span className="flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5" />
                    {item.email || '-'}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-blue-500" />
                    Due: {item.dueDate}
                  </span>
                </div>
              </div>

              {item.status !== 'COMPLETED' && (
                <button
                  onClick={() => markCompleted(item.id)}
                  className="shrink-0 flex items-center gap-1.5 px-3 py-2 bg-emerald-500/10 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-500/30 rounded-lg text-xs font-bold transition-all shadow-sm"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Mark Completed</span>
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {showFollowUpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <form onSubmit={handleCreateFollowUp} className="w-full max-w-lg bg-card border border-border rounded-2xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" /> Add Follow-up
              </h2>
              <button type="button" onClick={() => setShowFollowUpModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-foreground font-bold mb-1">Lead *</label>
                <select
                  value={formLeadId}
                  onChange={(event) => setFormLeadId(event.target.value)}
                  required
                  className="w-full p-2.5 bg-background border border-input rounded-lg text-foreground focus:border-primary focus:outline-none"
                >
                  <option value="">Select contacted lead</option>
                  {leads.map((lead) => (
                    <option key={lead.id} value={lead.id}>
                      {lead.companyName} - {lead.contactPerson || 'Contact'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-foreground font-bold mb-1">Type</label>
                <select value={formType} onChange={(event) => setFormType(event.target.value as FollowUp['type'])} className="w-full p-2.5 bg-background border border-input rounded-lg text-foreground focus:border-primary focus:outline-none">
                  <option value="CALL">Call</option>
                  <option value="EMAIL">Email</option>
                  <option value="MEETING">Meeting</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-foreground font-bold mb-1">Date</label>
                  <input type="date" value={formDueDate} onChange={(event) => setFormDueDate(event.target.value)} className="w-full p-2.5 bg-background border border-input rounded-lg text-foreground focus:border-primary focus:outline-none" />
                </div>
                <div>
                  <label className="block text-foreground font-bold mb-1">Time</label>
                  <input type="time" value={formDueTime} onChange={(event) => setFormDueTime(event.target.value)} className="w-full p-2.5 bg-background border border-input rounded-lg text-foreground focus:border-primary focus:outline-none" />
                </div>
              </div>

              <div>
                <label className="block text-foreground font-bold mb-1">Notes</label>
                <textarea
                  value={formNotes}
                  onChange={(event) => setFormNotes(event.target.value)}
                  rows={3}
                  className="w-full p-2.5 bg-background border border-input rounded-lg text-foreground focus:border-primary focus:outline-none resize-none"
                  placeholder="Discussion point, quotation reminder, callback reason..."
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
              <button type="button" onClick={() => setShowFollowUpModal(false)} className="px-4 py-2 rounded-lg border border-input text-xs font-bold hover:bg-muted">
                Cancel
              </button>
              <button type="submit" disabled={saving || !formLeadId} className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0C3B65] text-white text-xs font-bold disabled:opacity-60">
                {saving ? 'Saving...' : 'Save Follow-up'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
