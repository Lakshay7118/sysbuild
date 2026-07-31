'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { authFetch } from '@/lib/auth-fetch';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Users,
  Plus,
  Search,
  User,
  Mail,
  Phone,
  Briefcase,
  DollarSign,
  Building,
  CheckCircle2,
  X,
  MapPin,
  FileText,
  Inbox,
  UserCheck
} from 'lucide-react';
import { cn } from '@/lib/utils';

const clientSchema = z.object({
  name: z.string().min(1, 'Client Name is required').max(100),
  owner: z.string().min(1, 'Contact person owner is required').max(100),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(6, 'Phone is required'),
  contractValue: z.number().min(0, 'Contract value must be positive'),
  project: z.string().min(1, 'Project name / description is required'),
  status: z.enum(['ACTIVE', 'ONBOARDING', 'INACTIVE']),
  billingStatus: z.enum(['PAID', 'PENDING', 'PARTIALLY_BILLED'])
});

type ClientFormValues = z.infer<typeof clientSchema>;

export default function CrmClientsPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<any | null>(null);
  const [detailTab, setDetailTab] = useState<'profile' | 'projects' | 'invoices' | 'payments' | 'documents' | 'timeline'>('profile');

  const [searchQuery, setSearchQuery] = useState('');
  const [apiCustomers, setApiCustomers] = useState<any[]>([]);

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    try {
      const res = await authFetch('/api/crm/customers');
      const json = await res.json();
      if (json && json.success && Array.isArray(json.data)) {
        const mapped = json.data.map((c: any) => ({
          id: c.id,
          name: c.name,
          owner: c.code || 'Primary Account',
          email: c.email || '',
          phone: c.phone || '',
          address: c.address || 'Headquarters',
          contractValue: Number(c.opportunities?.reduce?.((sum: number, opp: any) => sum + Number(opp.expectedRevenue || 0), 0) || 0),
          project: c.projects?.[0]?.name || 'No linked project',
          status: 'ACTIVE',
          billingStatus: c.invoices?.some?.((invoice: any) => invoice.status !== 'PAID') ? 'PENDING' : 'PAID',
          projects: c.projects || [],
          invoices: c.invoices || [],
          contacts: c.contacts || []
        }));
        setApiCustomers(mapped);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Register Form
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<ClientFormValues>({
    resolver: zodResolver(clientSchema),
    defaultValues: { name: '', owner: '', email: '', phone: '', contractValue: 250000, project: 'General contracting', status: 'ACTIVE', billingStatus: 'PENDING' }
  });

  const onSubmit = async (data: ClientFormValues) => {
    const response = await authFetch('/api/crm/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: data.name,
        code: `CUST-${Date.now().toString().slice(-6)}`,
        email: data.email,
        phone: data.phone,
        address: data.project,
        notes: `Owner: ${data.owner}. Contract value: ${data.contractValue}. Billing: ${data.billingStatus}.`,
      }),
    });
    const payload = await response.json();
    if (!response.ok || payload?.success === false) {
      alert(payload?.error?.message || 'Failed to create customer');
      return;
    }

    setModalOpen(false);
    reset();
    await fetchCustomers();
  };

  const clientAccounts: any[] = apiCustomers;

  // Filter clients based on search input
  const filteredClients = clientAccounts.filter(client => 
    client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    client.owner.toLowerCase().includes(searchQuery.toLowerCase()) ||
    client.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Client metrics calculations
  const totalClientsCount = clientAccounts.length;
  const totalActiveContractsValue = clientAccounts
    .filter(c => c.status === 'ACTIVE')
    .reduce((sum, c) => sum + c.contractValue, 0);
  const averageClientRev = totalClientsCount > 0 ? totalActiveContractsValue / totalClientsCount : 0;

  const getClientDetails = (client: any) => {
    const clientProjs = client.projects || [];
    return {
      address: client.address || '',
      projects: clientProjs,
      invoices: client.invoices || [],
      payments: client.payments || [],
      documents: client.documents || [],
      timeline: client.timeline || []
    };
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      
      {/* PAGE HEADER */}
      <PageHeader
        title="Client Accounts Portfolio"
        description="Oversee corporate clients accounts, active project contracts values, and payment schedule statuses."
        actions={
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
          >
            <Plus className="h-4 w-4" />
            <span>Add Client Account</span>
          </button>
        }
      />

      {/* KPI METRICS OVERVIEW */}
      <div className="grid gap-6 sm:grid-cols-3">
        <div className="p-6 rounded-xl border border-border bg-card shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Corporate Accounts</span>
            <h3 className="text-xl font-bold mt-2 text-primary">{totalClientsCount} Active Clients</h3>
            <span className="text-[9px] text-muted-foreground block mt-1">onboarded corporate accounts</span>
          </div>
          <Building className="h-8 w-8 text-primary/20" />
        </div>

        <div className="p-6 rounded-xl border border-border bg-card shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Contract Value Portfolio</span>
            <h3 className="text-xl font-bold mt-2 text-foreground">{formatCurrency(totalActiveContractsValue)}</h3>
            <span className="text-[9px] text-muted-foreground block mt-1">active construction bindings</span>
          </div>
          <DollarSign className="h-8 w-8 text-primary/20" />
        </div>

        <div className="p-6 rounded-xl border border-border bg-card shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Average Deal Value</span>
            <h3 className="text-xl font-bold mt-2 text-foreground">{formatCurrency(averageClientRev)}</h3>
            <span className="text-[9px] text-muted-foreground block mt-1">valuation per account</span>
          </div>
          <Users className="h-8 w-8 text-primary/20" />
        </div>
      </div>

      {/* SEARCH AND FILTERS */}
      <div className="p-4 rounded-xl border border-border bg-card shadow-sm flex items-center max-w-md">
        <Search className="h-4 w-4 text-muted-foreground mr-3 shrink-0" />
        <input
          type="text"
          placeholder="Search by client name, representative owner, email..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-transparent text-xs text-foreground focus:outline-none focus:ring-0 placeholder:text-muted-foreground/60"
        />
      </div>

      {/* CLIENT ACCOUNTS TABLE */}
      <div className="overflow-x-auto border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground text-[10px]">
              <th className="px-3.5 py-3 whitespace-nowrap">Corporate Account Name</th>
              <th className="px-3.5 py-3 whitespace-nowrap">Contact Person</th>
              <th className="px-3.5 py-3 whitespace-nowrap">Email & Phone</th>
              <th className="px-3.5 py-3 whitespace-nowrap">Active Projects</th>
              <th className="px-3.5 py-3 whitespace-nowrap">Billing Status</th>
              <th className="px-3.5 py-3 text-right whitespace-nowrap">Contract Value</th>
              <th className="px-3.5 py-3 whitespace-nowrap">Account Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filteredClients.length > 0 ? (
              filteredClients.map((client) => (
                <tr 
                  key={client.id} 
                  className="hover:bg-primary/5 transition-all group"
                >
                  <td 
                    onClick={() => { setSelectedClient(client); setDetailTab('profile'); setDetailModalOpen(true); }}
                    className="px-3.5 py-3 font-bold text-foreground group-hover:text-primary transition-colors cursor-pointer whitespace-nowrap text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <div className="h-6.5 w-6.5 rounded bg-[#0F4C81]/10 text-primary flex items-center justify-center font-black text-[11px] shrink-0">
                        {client.name.charAt(0)}
                      </div>
                      <span>{client.name}</span>
                    </div>
                  </td>
                  <td 
                    onClick={() => { setSelectedClient(client); setDetailTab('profile'); setDetailModalOpen(true); }}
                    className="px-3.5 py-3 font-medium text-foreground cursor-pointer whitespace-nowrap text-xs"
                  >
                    {client.owner}
                  </td>
                  <td 
                    onClick={() => { setSelectedClient(client); setDetailTab('profile'); setDetailModalOpen(true); }}
                    className="px-3.5 py-3 text-muted-foreground space-y-0.5 cursor-pointer whitespace-nowrap"
                  >
                    <div className="text-[11px] font-medium">{client.email}</div>
                    <div className="text-[9px] text-muted-foreground/80">{client.phone}</div>
                  </td>
                  <td 
                    onClick={() => { setSelectedClient(client); setDetailTab('profile'); setDetailModalOpen(true); }}
                    className="px-3.5 py-3 text-muted-foreground cursor-pointer whitespace-nowrap text-xs"
                  >
                    <div className="flex items-center gap-1.5">
                      <Briefcase className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span className="max-w-[130px] truncate block text-[11px]" title={client.project}>
                        {client.project}
                      </span>
                    </div>
                  </td>
                  <td className="px-3.5 py-3 whitespace-nowrap">
                    <span
                      className={cn(
                        "inline-flex text-[9px] font-black px-2 py-0.5 rounded-md border uppercase tracking-wider shadow-xs",
                        client.billingStatus === 'PAID' ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" :
                        client.billingStatus === 'PARTIALLY_BILLED' ? "bg-amber-500/10 text-amber-600 border-amber-500/20" :
                        "bg-red-500/10 text-red-600 border-red-500/20"
                      )}
                    >
                      {client.billingStatus === 'PARTIALLY_BILLED' ? 'PARTIALLY BILLED' : client.billingStatus}
                    </span>
                  </td>
                  <td 
                    onClick={() => { setSelectedClient(client); setDetailTab('profile'); setDetailModalOpen(true); }}
                    className="px-3.5 py-3 text-right font-bold text-foreground cursor-pointer whitespace-nowrap text-xs"
                  >
                    {formatCurrency(client.contractValue)}
                  </td>
                  <td className="px-3.5 py-3 whitespace-nowrap">
                    <span
                      className={cn(
                        "inline-flex text-[9px] font-black px-2 py-0.5 rounded-md border uppercase tracking-wide shadow-xs",
                        client.status === 'ACTIVE' ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" :
                        client.status === 'ONBOARDING' ? "bg-blue-500/10 text-blue-600 border-blue-500/20" :
                        "bg-secondary text-muted-foreground border-border"
                      )}
                    >
                      {client.status}
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="text-center py-16 text-muted-foreground">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <Inbox className="h-7 w-7 text-muted-foreground/60" />
                    <span>No clients registered.</span>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* CLIENT DETAIL MODAL */}
      {detailModalOpen && selectedClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm">
          <div className="w-full max-w-2xl bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-[#0F4C81]/15 text-primary flex items-center justify-center font-black text-sm border border-primary/20 shrink-0">
                  {selectedClient.name.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-sm text-foreground">{selectedClient.name}</h3>
                    <span className={cn(
                      "text-[9px] font-black px-2 py-0.5 rounded border uppercase tracking-wider",
                      selectedClient.status === 'ACTIVE' ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" :
                      selectedClient.status === 'ONBOARDING' ? "bg-blue-500/10 text-blue-600 border-blue-500/20" :
                      "bg-secondary text-muted-foreground border-border"
                    )}>
                      {selectedClient.status}
                    </span>
                  </div>
                  <span className="text-[10px] text-muted-foreground block mt-0.5">Key Representative: {selectedClient.owner}</span>
                </div>
              </div>
              <button 
                onClick={() => setDetailModalOpen(false)} 
                className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-border text-[10px] font-bold uppercase tracking-wider px-5 pt-3 bg-secondary/20 gap-4 overflow-x-auto select-none">
              {(['profile', 'projects', 'invoices', 'payments', 'documents', 'timeline'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setDetailTab(tab)}
                  className={cn(
                    "pb-2.5 border-b-2 transition-all capitalize",
                    detailTab === tab ? "border-primary text-primary font-black" : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Modal Body Content */}
            <div className="p-5 text-xs text-left max-h-[60vh] overflow-y-auto">
              {(() => {
                const details = getClientDetails(selectedClient);

                if (detailTab === 'profile') {
                  return (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-3.5 rounded-lg border border-border bg-secondary/10">
                          <span className="text-[9px] font-bold text-muted-foreground uppercase">Contact Email</span>
                          <span className="font-bold text-foreground block mt-1 flex items-center gap-1.5">
                            <Mail className="h-3.5 w-3.5 text-primary" /> {selectedClient.email}
                          </span>
                        </div>
                        <div className="p-3.5 rounded-lg border border-border bg-secondary/10">
                          <span className="text-[9px] font-bold text-muted-foreground uppercase">Phone Line</span>
                          <span className="font-bold text-foreground block mt-1 flex items-center gap-1.5">
                            <Phone className="h-3.5 w-3.5 text-primary" /> {selectedClient.phone}
                          </span>
                        </div>
                        <div className="p-3.5 rounded-lg border border-border bg-secondary/10">
                          <span className="text-[9px] font-bold text-muted-foreground uppercase">Contract Portfolio Value</span>
                          <span className="font-black text-primary text-sm block mt-1">
                            {formatCurrency(selectedClient.contractValue)}
                          </span>
                        </div>
                        <div className="p-3.5 rounded-lg border border-border bg-secondary/10">
                          <span className="text-[9px] font-bold text-muted-foreground uppercase">Billing Status</span>
                          <span className="font-bold text-foreground block mt-1">
                            {selectedClient.billingStatus}
                          </span>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-lg border border-border bg-secondary/10">
                        <span className="text-[9px] font-bold text-muted-foreground uppercase block mb-1">Corporate Headquarters Address</span>
                        <span className="font-medium text-foreground flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-primary shrink-0" /> {details.address}
                        </span>
                      </div>
                    </div>
                  );
                }

                if (detailTab === 'projects') {
                  return (
                    <div className="space-y-3">
                      <h4 className="text-[10px] font-bold text-muted-foreground uppercase">Linked Construction Projects</h4>
                      {details.projects.map((p: any, idx: number) => (
                        <div key={idx} className="p-3.5 rounded-lg border border-border bg-card hover:bg-secondary/10 transition-all flex items-center justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">{p.code || 'PRJ-101'}</span>
                              <h5 className="font-bold text-foreground">{p.name}</h5>
                            </div>
                            <span className="text-[10px] text-muted-foreground block mt-1">PM: {p.manager || selectedClient.owner}</span>
                          </div>
                          <div className="text-right">
                            <span className="font-extrabold text-foreground block">{formatCurrency(p.budget || selectedClient.contractValue)}</span>
                            <span className="text-[9px] font-bold text-emerald-600 uppercase">{p.status || 'RUNNING'}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                }

                if (detailTab === 'invoices') {
                  return (
                    <div className="space-y-3">
                      <h4 className="text-[10px] font-bold text-muted-foreground uppercase">Billing Invoices Log</h4>
                      {details.invoices.map((inv: any, idx: number) => (
                        <div key={idx} className="p-3.5 rounded-lg border border-border bg-card flex items-center justify-between">
                          <div>
                            <span className="font-bold text-foreground block">{inv.code}</span>
                            <span className="text-[10px] text-muted-foreground block">Due: {inv.due}</span>
                          </div>
                          <div className="text-right">
                            <span className="font-bold text-foreground block">{formatCurrency(inv.amount)}</span>
                            <span className={cn(
                              "text-[9px] font-bold px-2 py-0.5 rounded border uppercase",
                              inv.status === 'PAID' ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : "bg-amber-500/10 text-amber-600 border-amber-500/20"
                            )}>
                              {inv.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                }

                if (detailTab === 'payments') {
                  return (
                    <div className="space-y-3">
                      <h4 className="text-[10px] font-bold text-muted-foreground uppercase">Received Payment Transactions</h4>
                      {details.payments.map((pay: any, idx: number) => (
                        <div key={idx} className="p-3.5 rounded-lg border border-border bg-card flex items-center justify-between">
                          <div>
                            <span className="font-bold text-foreground block">{pay.ref}</span>
                            <span className="text-[10px] text-muted-foreground block">{pay.method} • {pay.date}</span>
                          </div>
                          <span className="font-bold text-emerald-600 text-xs">+{formatCurrency(pay.amount)}</span>
                        </div>
                      ))}
                    </div>
                  );
                }

                if (detailTab === 'documents') {
                  return (
                    <div className="space-y-3">
                      <h4 className="text-[10px] font-bold text-muted-foreground uppercase">Document Vault & Contracts</h4>
                      {details.documents.map((doc: string, idx: number) => (
                        <div key={idx} className="p-3 rounded-lg border border-border bg-secondary/10 flex items-center justify-between">
                          <span className="font-medium text-foreground flex items-center gap-2">
                            <FileText className="h-4 w-4 text-primary" /> {doc}
                          </span>
                          <span className="text-[10px] text-primary font-bold hover:underline cursor-pointer">Download</span>
                        </div>
                      ))}
                    </div>
                  );
                }

                if (detailTab === 'timeline') {
                  return (
                    <div className="space-y-3">
                      <h4 className="text-[10px] font-bold text-muted-foreground uppercase">Account Activity Log</h4>
                      {details.timeline.map((item: string, idx: number) => (
                        <div key={idx} className="p-3 rounded-lg border border-border bg-secondary/10 flex items-center gap-2.5">
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                          <span className="text-xs text-foreground">{item}</span>
                        </div>
                      ))}
                    </div>
                  );
                }

                return null;
              })()}
            </div>

            <div className="p-4 border-t border-border bg-secondary/10 flex justify-end">
              <button 
                onClick={() => setDetailModalOpen(false)} 
                className="px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
              >
                Close Details
              </button>
            </div>

          </div>
        </div>
      )}

      {/* REGISTER CLIENT MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <UserCheck className="h-4.5 w-4.5 text-[#0F4C81]" />
                Onboard Corporate Client
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
              
              <div className="text-left">
                <label className="text-xs font-semibold text-muted-foreground">Corporate Client Name</label>
                <input
                  type="text"
                  placeholder="e.g. Oakridge Properties"
                  {...register('name')}
                  className={cn(
                    "w-full px-3 py-2 mt-1.5 text-xs rounded-md border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary",
                    errors.name ? "border-destructive focus:ring-destructive" : "border-border"
                  )}
                />
              </div>

              <div className="text-left">
                <label className="text-xs font-semibold text-muted-foreground">Key Account Owner / Representative</label>
                <input
                  type="text"
                  placeholder="e.g. John Oakridge"
                  {...register('owner')}
                  className={cn(
                    "w-full px-3 py-2 mt-1.5 text-xs rounded-md border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary",
                    errors.owner ? "border-destructive focus:ring-destructive" : "border-border"
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="text-left">
                  <label className="text-xs font-semibold text-muted-foreground">Contact Email</label>
                  <input
                    type="email"
                    placeholder="billing@oakridge.com"
                    {...register('email')}
                    className={cn(
                      "w-full px-3 py-2 mt-1.5 text-xs rounded-md border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary",
                      errors.email ? "border-destructive focus:ring-destructive" : "border-border"
                    )}
                  />
                </div>

                <div className="text-left">
                  <label className="text-xs font-semibold text-muted-foreground">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+61-2-9011-8572"
                    {...register('phone')}
                    className={cn(
                      "w-full px-3 py-2 mt-1.5 text-xs rounded-md border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary",
                      errors.phone ? "border-destructive focus:ring-destructive" : "border-border"
                    )}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="text-left">
                  <label className="text-xs font-semibold text-muted-foreground">Account Status</label>
                  <select
                    {...register('status')}
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="ONBOARDING">ONBOARDING</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>

                <div className="text-left">
                  <label className="text-xs font-semibold text-muted-foreground">Billing Status</label>
                  <select
                    {...register('billingStatus')}
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="PAID">PAID</option>
                    <option value="PARTIALLY_BILLED">PARTIALLY BILLED</option>
                    <option value="PENDING">PENDING</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="text-left">
                  <label className="text-xs font-semibold text-muted-foreground">Contract Value ($)</label>
                  <input
                    type="number"
                    placeholder="9500000"
                    {...register('contractValue', { valueAsNumber: true })}
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none"
                  />
                </div>

                <div className="text-left">
                  <label className="text-xs font-semibold text-muted-foreground">Construction Project Link</label>
                  <input
                    type="text"
                    placeholder="e.g. Apex Tower Phase 1"
                    {...register('project')}
                    className={cn(
                      "w-full px-3 py-2 mt-1.5 text-xs rounded-md border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary",
                      errors.project ? "border-destructive focus:ring-destructive" : "border-border"
                    )}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-border bg-background hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
                >
                  Onboard Client
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
