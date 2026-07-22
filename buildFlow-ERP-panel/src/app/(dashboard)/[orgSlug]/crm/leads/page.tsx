'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Building, User, Mail, Phone, Plus, Search, Filter, 
  Trash2, Edit, Eye, Upload, Download, X, FileText, CheckCircle2, AlertCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Lead {
  id: string;
  companyName: string;
  ownerName: string;
  email: string;
  phone: string;
  value: number;
  status: 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'LOST';
  source: 'Web' | 'Referral' | 'Ads' | 'Events';
  employee: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  notes: string[];
  attachments: string[];
  timeline: string[];
}

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([
    {
      id: '1',
      companyName: 'Apex Developments',
      ownerName: 'Alex Vance',
      email: 'alex@apexdev.com',
      phone: '+61-2-9011-8572',
      value: 4500000,
      status: 'QUALIFIED',
      source: 'Referral',
      employee: 'Sarah Connor',
      priority: 'HIGH',
      notes: ['Prefers initial face-to-face draft meeting', 'Highly interested in modular column framework'],
      attachments: ['Sydney_V1_Sketch.pdf'],
      timeline: ['Lead captured on 2026-07-10', 'First contact completed on 2026-07-12', 'Qualified as warm deal on 2026-07-15']
    },
    {
      id: '2',
      companyName: 'Vortex Cubes Co',
      ownerName: 'Robert Dow',
      email: 'robert@vortex.com',
      phone: '+61-2-9901-1029',
      value: 890000,
      status: 'CONTACTED',
      source: 'Web',
      employee: 'Dave Miller',
      priority: 'MEDIUM',
      notes: ['Expressed budget sensitivity'],
      attachments: [],
      timeline: ['Lead captured on 2026-07-14', 'First email callback sent on 2026-07-15']
    }
  ]);

  // Modals & detail view states
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [activeDetailTab, setActiveDetailTab] = useState<'info' | 'notes' | 'attachments' | 'timeline'>('info');

  // Filter & Search states
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');

  // Input states for Add/Edit
  const [formCompany, setFormCompany] = useState('');
  const [formOwner, setFormOwner] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formValue, setFormValue] = useState(250000);
  const [formStatus, setFormStatus] = useState<'NEW' | 'CONTACTED' | 'QUALIFIED' | 'LOST'>('NEW');
  const [formSource, setFormSource] = useState<'Web' | 'Referral' | 'Ads' | 'Events'>('Web');
  const [formEmployee, setFormEmployee] = useState('Sarah Connor');
  const [formPriority, setFormPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('MEDIUM');
  
  const [newNote, setNewNote] = useState('');

  const openAdd = () => {
    setFormCompany('');
    setFormOwner('');
    setFormEmail('');
    setFormPhone('');
    setFormValue(250000);
    setFormStatus('NEW');
    setFormSource('Web');
    setFormEmployee('Sarah Connor');
    setFormPriority('MEDIUM');
    setAddModalOpen(true);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const newL: Lead = {
      id: `lead_${Date.now()}`,
      companyName: formCompany,
      ownerName: formOwner,
      email: formEmail,
      phone: formPhone,
      value: Number(formValue),
      status: formStatus,
      source: formSource,
      employee: formEmployee,
      priority: formPriority,
      notes: [],
      attachments: [],
      timeline: [`Lead registered manually on ${new Date().toISOString().split('T')[0]}`]
    };
    setLeads([newL, ...leads]);
    setAddModalOpen(false);
  };

  const openEdit = (lead: Lead) => {
    setSelectedLead(lead);
    setFormCompany(lead.companyName);
    setFormOwner(lead.ownerName);
    setFormEmail(lead.email);
    setFormPhone(lead.phone);
    setFormValue(lead.value);
    setFormStatus(lead.status);
    setFormSource(lead.source);
    setFormEmployee(lead.employee);
    setFormPriority(lead.priority);
    setEditModalOpen(true);
  };

  const handleEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;
    setLeads(prev => prev.map(l => l.id === selectedLead.id ? {
      ...l,
      companyName: formCompany,
      ownerName: formOwner,
      email: formEmail,
      phone: formPhone,
      value: Number(formValue),
      status: formStatus,
      source: formSource,
      employee: formEmployee,
      priority: formPriority,
      timeline: [...l.timeline, `Lead metrics edited on ${new Date().toISOString().split('T')[0]}`]
    } : l));
    setEditModalOpen(false);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this lead?')) {
      setLeads(prev => prev.filter(l => l.id !== id));
    }
  };

  const addNoteAction = () => {
    if (!newNote.trim() || !selectedLead) return;
    const updatedNotes = [...selectedLead.notes, newNote];
    const updatedTimeline = [...selectedLead.timeline, `Note added: "${newNote.substring(0, 20)}..."`];
    
    setLeads(prev => prev.map(l => l.id === selectedLead.id ? { ...l, notes: updatedNotes, timeline: updatedTimeline } : l));
    setSelectedLead(prev => prev ? { ...prev, notes: updatedNotes, timeline: updatedTimeline } : null);
    setNewNote('');
  };

  const mockExport = () => {
    const headers = 'Company,Representative,Email,Phone,Opportunity Value,Status,Source,Executive,Priority\n';
    const rows = leads.map(l => `"${l.companyName}","${l.ownerName}","${l.email}","${l.phone}",${l.value},"${l.status}","${l.source}","${l.employee}","${l.priority}"`).join('\n');
    
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.setAttribute('download', 'Leads_Export.csv');
    a.click();
  };

  const mockImport = () => {
    alert('Mock Excel Parsed: 3 new leads imported successfully!');
    setLeads(prev => [
      {
        id: `imported_1`,
        companyName: 'Imported Transit Group',
        ownerName: 'Mark Jenkins',
        email: 'mark@transit.com',
        phone: '+61-2-8902-1209',
        value: 1200000,
        status: 'NEW',
        source: 'Events',
        employee: 'Sarah Connor',
        priority: 'MEDIUM',
        notes: [],
        attachments: [],
        timeline: ['Lead imported via spreadsheet']
      },
      ...prev
    ]);
  };

  const filtered = leads.filter(l => {
    const matchesSearch = 
      l.companyName.toLowerCase().includes(search.toLowerCase()) ||
      l.ownerName.toLowerCase().includes(search.toLowerCase()) ||
      l.email.toLowerCase().includes(search.toLowerCase());

    const matchesStatus = statusFilter === 'ALL' || l.status === statusFilter;
    const matchesSource = sourceFilter === 'ALL' || l.source === sourceFilter;
    const matchesPriority = priorityFilter === 'ALL' || l.priority === priorityFilter;

    return matchesSearch && matchesStatus && matchesSource && matchesPriority;
  });

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Leads Registry"
        description="Capture sales inquiries, filter acquisition status channels, audit deal priority, and import/export lists."
        actions={
          <div className="flex items-center gap-2">
            <button 
              onClick={mockImport}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-background hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
            >
              <Upload className="h-4 w-4" />
              <span>Import Excel</span>
            </button>
            <button 
              onClick={mockExport}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-background hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
            >
              <Download className="h-4 w-4" />
              <span>Export CSV</span>
            </button>
            <button 
              onClick={openAdd}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
            >
              <Plus className="h-4 w-4" />
              <span>Add Lead</span>
            </button>
          </div>
        }
      />

      {/* Search & Filters */}
      <div className="p-4 rounded-xl border border-border bg-card shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search leads..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-border bg-background focus:outline-none focus:border-primary/50 text-foreground"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-background border border-border rounded px-2.5 py-1 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="NEW">New</option>
            <option value="CONTACTED">Contacted</option>
            <option value="QUALIFIED">Qualified</option>
            <option value="LOST">Lost</option>
          </select>

          <select 
            value={sourceFilter} 
            onChange={(e) => setSourceFilter(e.target.value)}
            className="bg-background border border-border rounded px-2.5 py-1 focus:outline-none"
          >
            <option value="ALL">All Sources</option>
            <option value="Web">Web</option>
            <option value="Referral">Referral</option>
            <option value="Ads">Ads</option>
            <option value="Events">Events</option>
          </select>

          <select 
            value={priorityFilter} 
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="bg-background border border-border rounded px-2.5 py-1 focus:outline-none"
          >
            <option value="ALL">All Priorities</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>
      </div>

      {/* Leads Table */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Corporate Lead</th>
              <th className="p-4">Contact Owner</th>
              <th className="p-4">Contact coordinates</th>
              <th className="p-4">Deal Source</th>
              <th className="p-4 text-right">Opp Value</th>
              <th className="p-4">Priority</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((l) => (
              <tr key={l.id} className="hover:bg-secondary/15 transition-all">
                <td className="p-4 font-bold text-foreground">
                  <div className="flex items-center gap-2">
                    <Building className="h-4 w-4 text-primary" />
                    <span>{l.companyName}</span>
                  </div>
                </td>
                <td className="p-4 font-medium text-foreground">{l.ownerName}</td>
                <td className="p-4 text-muted-foreground space-y-0.5">
                  <div>{l.email}</div>
                  <div className="text-[10px] text-muted-foreground/75">{l.phone}</div>
                </td>
                <td className="p-4">
                  <span className="bg-secondary text-muted-foreground border border-border text-[9px] font-bold px-2 py-0.5 rounded">
                    {l.source}
                  </span>
                </td>
                <td className="p-4 text-right font-bold">{formatCurrency(l.value)}</td>
                <td className="p-4">
                  <span className={cn(
                    "text-[9px] font-bold px-2 py-0.5 rounded border uppercase",
                    l.priority === 'HIGH' ? "bg-red-500/10 text-red-600 border-red-500/20" :
                    l.priority === 'MEDIUM' ? "bg-amber-500/10 text-amber-600 border-amber-500/20" :
                    "bg-blue-500/10 text-blue-600 border-blue-500/20"
                  )}>
                    {l.priority}
                  </span>
                </td>
                <td className="p-4">
                  <span className={cn(
                    "text-[9px] font-black px-2 py-0.5 rounded border uppercase",
                    l.status === 'QUALIFIED' ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" :
                    l.status === 'LOST' ? "bg-red-500/10 text-red-600 border-red-500/20" :
                    l.status === 'CONTACTED' ? "bg-blue-500/10 text-blue-600 border-blue-500/20" :
                    "bg-secondary text-muted-foreground border border-border"
                  )}>
                    {l.status}
                  </span>
                </td>
                <td className="p-4 text-right space-x-1.5">
                  <button 
                    onClick={() => { setSelectedLead(l); setActiveDetailTab('info'); setDetailModalOpen(true); }}
                    className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
                    title="View Details"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button 
                    onClick={() => openEdit(l)}
                    className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
                    title="Edit Lead"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button 
                    onClick={() => handleDelete(l.id)}
                    className="p-1 rounded hover:bg-secondary text-red-600 hover:text-red-700 transition-all"
                    title="Delete Lead"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Lead Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Add Sales Lead</h3>
              <button onClick={() => setAddModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleAdd} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Corporate Name</label>
                <input type="text" value={formCompany} onChange={e => setFormCompany(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Contact Owner</label>
                  <input type="text" value={formOwner} onChange={e => setFormOwner(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Deal Value ($)</label>
                  <input type="number" value={formValue} onChange={e => setFormValue(Number(e.target.value))} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Email</label>
                  <input type="email" value={formEmail} onChange={e => setFormEmail(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Phone</label>
                  <input type="text" value={formPhone} onChange={e => setFormPhone(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Status</label>
                  <select value={formStatus} onChange={e => setFormStatus(e.target.value as any)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="NEW">New</option>
                    <option value="CONTACTED">Contacted</option>
                    <option value="QUALIFIED">Qualified</option>
                    <option value="LOST">Lost</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Source</label>
                  <select value={formSource} onChange={e => setFormSource(e.target.value as any)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="Web">Web</option>
                    <option value="Referral">Referral</option>
                    <option value="Ads">Ads</option>
                    <option value="Events">Events</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Priority</label>
                  <select value={formPriority} onChange={e => setFormPriority(e.target.value as any)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setAddModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">Add Lead</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Lead Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Edit Sales Lead</h3>
              <button onClick={() => setEditModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleEdit} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Corporate Name</label>
                <input type="text" value={formCompany} onChange={e => setFormCompany(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Contact Owner</label>
                  <input type="text" value={formOwner} onChange={e => setFormOwner(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Deal Value ($)</label>
                  <input type="number" value={formValue} onChange={e => setFormValue(Number(e.target.value))} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Email</label>
                  <input type="email" value={formEmail} onChange={e => setFormEmail(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Phone</label>
                  <input type="text" value={formPhone} onChange={e => setFormPhone(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Status</label>
                  <select value={formStatus} onChange={e => setFormStatus(e.target.value as any)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="NEW">New</option>
                    <option value="CONTACTED">Contacted</option>
                    <option value="QUALIFIED">Qualified</option>
                    <option value="LOST">Lost</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Source</label>
                  <select value={formSource} onChange={e => setFormSource(e.target.value as any)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="Web">Web</option>
                    <option value="Referral">Referral</option>
                    <option value="Ads">Ads</option>
                    <option value="Events">Events</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Priority</label>
                  <select value={formPriority} onChange={e => setFormPriority(e.target.value as any)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setEditModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details Side-Drawer/Modal */}
      {detailModalOpen && selectedLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-2">
                <Building className="h-4.5 w-4.5 text-primary" />
                {selectedLead.companyName} Lead Profile
              </h3>
              <button onClick={() => setDetailModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>

            {/* Tab header */}
            <div className="flex border-b border-border text-[10px] font-bold uppercase tracking-wide bg-secondary/25 select-none">
              <button onClick={() => setActiveDetailTab('info')} className={cn("px-4 py-3 border-b-2", activeDetailTab === 'info' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Info</button>
              <button onClick={() => setActiveDetailTab('notes')} className={cn("px-4 py-3 border-b-2", activeDetailTab === 'notes' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Notes ({selectedLead.notes.length})</button>
              <button onClick={() => setActiveDetailTab('attachments')} className={cn("px-4 py-3 border-b-2", activeDetailTab === 'attachments' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Attachments</button>
              <button onClick={() => setActiveDetailTab('timeline')} className={cn("px-4 py-3 border-b-2", activeDetailTab === 'timeline' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Timeline</button>
            </div>

            <div className="p-5 max-h-[380px] overflow-y-auto text-left text-xs space-y-4">
              {activeDetailTab === 'info' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-[10px] font-bold text-muted-foreground block uppercase">Contact Owner</span>
                    <span className="font-semibold text-foreground mt-1 block">{selectedLead.ownerName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-muted-foreground block uppercase">Opportunity Value</span>
                    <span className="font-semibold text-foreground mt-1 block">{formatCurrency(selectedLead.value)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-muted-foreground block uppercase">Coordinates</span>
                    <span className="font-semibold text-foreground mt-1 block">{selectedLead.email}<br/>{selectedLead.phone}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-muted-foreground block uppercase">Sales Representative</span>
                    <span className="font-semibold text-foreground mt-1 block">{selectedLead.employee}</span>
                  </div>
                </div>
              )}

              {activeDetailTab === 'notes' && (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      placeholder="Type note message..." 
                      value={newNote} 
                      onChange={e => setNewNote(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded border border-border bg-background focus:outline-none"
                    />
                    <button onClick={addNoteAction} className="px-3 py-1.5 text-xs bg-primary text-primary-foreground rounded hover:bg-primary/90 font-bold shrink-0">Add Note</button>
                  </div>
                  <div className="space-y-2">
                    {selectedLead.notes.length > 0 ? (
                      selectedLead.notes.map((n, i) => (
                        <div key={i} className="p-2.5 rounded bg-secondary/30 border border-border flex items-start gap-2">
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{n}</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-muted-foreground text-center py-6">No notes added.</p>
                    )}
                  </div>
                </div>
              )}

              {activeDetailTab === 'attachments' && (
                <div className="space-y-3">
                  <div className="border-2 border-dashed border-border rounded-xl p-6 text-center hover:bg-secondary/10 transition-all flex flex-col items-center justify-center cursor-pointer" onClick={() => alert('File Upload selector simulated!')}>
                    <Upload className="h-6 w-6 text-muted-foreground mb-1" />
                    <span className="text-[10px] text-muted-foreground font-bold">Click to upload lead specs document</span>
                  </div>
                  <div className="space-y-2">
                    {selectedLead.attachments.map((a, i) => (
                      <div key={i} className="p-2.5 rounded border border-border flex items-center justify-between hover:bg-secondary/10 transition-all">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4.5 w-4.5 text-primary" />
                          <span className="font-semibold">{a}</span>
                        </div>
                        <span className="text-[9px] text-muted-foreground uppercase font-bold">PDF file</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeDetailTab === 'timeline' && (
                <div className="relative border-l-2 border-border pl-5 ml-2.5 space-y-4">
                  {selectedLead.timeline.map((t, i) => (
                    <div key={i} className="relative">
                      <span className="absolute -left-[27px] top-0.5 h-3.5 w-3.5 rounded-full border bg-background flex items-center justify-center">
                        <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                      </span>
                      <p className="font-semibold text-foreground text-xs leading-snug">{t}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div className="p-4 border-t border-border bg-secondary/10 flex justify-end">
              <button onClick={() => setDetailModalOpen(false)} className="px-4 py-2 text-xs rounded-lg bg-primary text-primary-foreground font-bold">Done</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
