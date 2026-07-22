'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Building, User, Mail, Phone, MapPin, Briefcase, FileText, CheckCircle2,
  AlertCircle, DollarSign, Upload, Inbox, Clock, ChevronRight
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ClientAccount {
  id: string;
  name: string;
  representative: string;
  email: string;
  phone: string;
  address: string;
  projects: string[];
  invoices: Array<{ code: string; amount: number; due: string; status: 'PAID' | 'PENDING' }>;
  payments: Array<{ ref: string; amount: number; date: string; method: string }>;
  documents: string[];
  timeline: string[];
}

export default function ClientsPage() {
  const [clients] = useState<ClientAccount[]>([
    {
      id: '1',
      name: 'Apex Developments',
      representative: 'Alex Vance',
      email: 'billing@apexdev.com',
      phone: '+61-2-9011-8572',
      address: 'Suite 401, 15 Goulburn St, Sydney NSW 2000',
      projects: ['Sydney Tower Extension', 'Apex Commercial Park'],
      invoices: [
        { code: 'INV-MST-001', amount: 350000, due: '2026-06-30', status: 'PAID' },
        { code: 'INV-MST-002', amount: 480000, due: '2026-08-15', status: 'PENDING' }
      ],
      payments: [
        { ref: 'TX-NSW-1002', amount: 350000, date: '2026-06-28', method: 'Bank Transfer' }
      ],
      documents: ['Master Service SLA.pdf', 'Sydney Commercial Deed.pdf'],
      timeline: ['Account activated on 2026-06-25', 'First advance deposit received on 2026-06-28', 'Proposal QT-2026 signed off on 2026-07-12']
    },
    {
      id: '2',
      name: 'Vortex Cubes Co',
      representative: 'Robert Dow',
      email: 'robert@vortex.com',
      phone: '+61-2-9901-1029',
      address: 'Level 12, 100 George St, Sydney NSW 2000',
      projects: ['Office grid materials refit'],
      invoices: [
        { code: 'INV-VTX-091', amount: 150000, due: '2026-07-20', status: 'PENDING' }
      ],
      payments: [],
      documents: ['Vortex Agreement.pdf'],
      timeline: ['Account activated on 2026-07-14']
    }
  ]);

  const [selectedClient, setSelectedClient] = useState<ClientAccount>(clients[0]);
  const [activeTab, setActiveTab] = useState<'profile' | 'projects' | 'invoices' | 'payments' | 'documents' | 'timeline'>('profile');

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Client Accounts Portfolio"
        description="Oversee key contacts, office coordinates, multiple project links, billing invoice logs, and documents."
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Left Side Client Roster List */}
        <div className="p-4 rounded-xl border border-border bg-card/65 flex flex-col h-[520px]">
          <h4 className="text-xs font-black text-foreground uppercase tracking-wide mb-3 border-b border-border pb-2">Active Accounts</h4>
          <div className="flex-1 space-y-2 overflow-y-auto">
            {clients.map(c => (
              <div 
                key={c.id} 
                onClick={() => { setSelectedClient(c); setActiveTab('profile'); }}
                className={cn(
                  "p-3 rounded-lg border text-left cursor-pointer transition-all flex items-center justify-between",
                  selectedClient.id === c.id 
                    ? "border-primary bg-primary/5 shadow-sm font-bold" 
                    : "border-border hover:bg-secondary/15"
                )}
              >
                <div className="space-y-0.5 max-w-[80%]">
                  <span className="text-xs font-bold text-foreground block truncate">{c.name}</span>
                  <span className="text-[10px] text-muted-foreground block truncate">Rep: {c.representative}</span>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
              </div>
            ))}
          </div>
        </div>

        {/* Right Side Work Desk Details */}
        <div className="md:col-span-2 p-5 rounded-xl border border-border bg-card flex flex-col h-[520px] shadow-sm overflow-hidden">
          {/* Header */}
          <div className="flex items-center gap-2.5 border-b border-border pb-3 mb-4">
            <div className="h-9 w-9 rounded-lg bg-[#0F4C81]/15 text-primary flex items-center justify-center font-black text-xs shrink-0">
              {selectedClient.name.charAt(0)}
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-foreground">{selectedClient.name}</h3>
              <span className="text-[10px] text-muted-foreground">Manager assignment: {selectedClient.representative}</span>
            </div>
          </div>

          {/* Navigation tab links */}
          <div className="flex border-b border-border text-[9px] font-black uppercase tracking-wider gap-4 pb-2 select-none overflow-x-auto">
            <button onClick={() => setActiveTab('profile')} className={cn("pb-1.5 border-b-2 px-0.5", activeTab === 'profile' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Profile</button>
            <button onClick={() => setActiveTab('projects')} className={cn("pb-1.5 border-b-2 px-0.5", activeTab === 'projects' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Projects ({selectedClient.projects.length})</button>
            <button onClick={() => setActiveTab('invoices')} className={cn("pb-1.5 border-b-2 px-0.5", activeTab === 'invoices' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Invoices ({selectedClient.invoices.length})</button>
            <button onClick={() => setActiveTab('payments')} className={cn("pb-1.5 border-b-2 px-0.5", activeTab === 'payments' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Payments ({selectedClient.payments.length})</button>
            <button onClick={() => setActiveTab('documents')} className={cn("pb-1.5 border-b-2 px-0.5", activeTab === 'documents' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Vault</button>
            <button onClick={() => setActiveTab('timeline')} className={cn("pb-1.5 border-b-2 px-0.5", activeTab === 'timeline' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Timeline</button>
          </div>

          {/* Tab contents viewport */}
          <div className="flex-1 overflow-y-auto pt-4 text-xs space-y-4">
            
            {activeTab === 'profile' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1"><User className="h-3 w-3" /> Representative</span>
                    <span className="font-semibold text-foreground block">{selectedClient.representative}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1"><MapPin className="h-3 w-3" /> Corporate Address</span>
                    <span className="font-semibold text-foreground block leading-snug">{selectedClient.address}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-3 border-t border-border/80">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1"><Mail className="h-3 w-3" /> Email Address</span>
                    <span className="font-semibold text-foreground block">{selectedClient.email}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1"><Phone className="h-3 w-3" /> Telephone Contact</span>
                    <span className="font-semibold text-foreground block">{selectedClient.phone}</span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'projects' && (
              <div className="space-y-2">
                {selectedClient.projects.map((p, i) => (
                  <div key={i} className="p-3 border border-border rounded-lg bg-secondary/15 flex items-center justify-between hover:bg-secondary/25 transition-all">
                    <div className="flex items-center gap-2">
                      <Briefcase className="h-4.5 w-4.5 text-primary" />
                      <span className="font-bold text-foreground">{p}</span>
                    </div>
                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded border bg-emerald-500/10 text-emerald-600 border-emerald-500/20 uppercase">Running</span>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'invoices' && (
              <div className="space-y-2">
                <table className="w-full text-left text-[11px]">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground font-semibold">
                      <th className="pb-2">Invoice Code</th>
                      <th className="pb-2">Due Date</th>
                      <th className="pb-2 text-right">Invoice Sum</th>
                      <th className="pb-2 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedClient.invoices.map((inv, i) => (
                      <tr key={i} className="border-b border-border/40 hover:bg-secondary/10">
                        <td className="py-2.5 font-bold">{inv.code}</td>
                        <td className="py-2.5 text-muted-foreground">{inv.due}</td>
                        <td className="py-2.5 text-right font-semibold">{formatCurrency(inv.amount)}</td>
                        <td className="py-2.5 text-right">
                          <span className={cn(
                            "text-[8px] font-black px-1.5 py-0.5 rounded border uppercase",
                            inv.status === 'PAID' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20':'bg-amber-500/10 text-amber-600 border-amber-500/20'
                          )}>{inv.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'payments' && (
              <div className="space-y-2">
                {selectedClient.payments.length > 0 ? (
                  selectedClient.payments.map((p, i) => (
                    <div key={i} className="p-3 border border-border rounded-lg bg-secondary/15 flex items-center justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <DollarSign className="h-4 w-4 text-emerald-500" />
                          <span className="font-bold text-foreground">{formatCurrency(p.amount)}</span>
                        </div>
                        <span className="text-[9px] text-muted-foreground block">Ref: {p.ref} ({p.method})</span>
                      </div>
                      <span className="text-[9px] text-muted-foreground font-bold">{p.date}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-muted-foreground text-center py-10">No payments logged yet.</p>
                )}
              </div>
            )}

            {activeTab === 'documents' && (
              <div className="space-y-3">
                <div className="border border-dashed border-border p-5 rounded-lg text-center cursor-pointer hover:bg-secondary/10 transition-all flex items-center justify-center gap-2" onClick={() => alert('Mock document upload triggered')}>
                  <Upload className="h-5 w-5 text-muted-foreground" />
                  <span className="text-[10px] text-muted-foreground font-semibold">Upload Signed Agreement Document</span>
                </div>
                <div className="space-y-2">
                  {selectedClient.documents.map((d, i) => (
                    <div key={i} className="p-3 rounded border border-border flex items-center justify-between hover:bg-secondary/10 transition-all">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4.5 w-4.5 text-primary" />
                        <span className="font-semibold">{d}</span>
                      </div>
                      <span className="text-[9px] text-muted-foreground uppercase font-bold">Signed PDF</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'timeline' && (
              <div className="relative border-l-2 border-border pl-5 ml-2.5 space-y-4">
                {selectedClient.timeline.map((t, i) => (
                  <div key={i} className="relative">
                    <span className="absolute -left-[27px] top-0.5 h-3.5 w-3.5 rounded-full border bg-background flex items-center justify-center">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                    </span>
                    <p className="font-semibold text-foreground leading-snug">{t}</p>
                  </div>
                ))}
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}
