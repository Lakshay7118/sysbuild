'use client';

import React, { useState } from 'react';
import { useErpStore } from '@/store/useErpStore';
import { useParams } from 'next/navigation';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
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
  CheckCircle,
  X,
  Target,
  BadgeAlert,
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

export default function ClientsPage() {
  const params = useParams();
  const slug = params.orgSlug as string || 'buildco';
  const { crmLeads, projects } = useErpStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [localClients, setLocalClients] = useState<any[]>([]);

  const companyId = slug === 'apex' ? 'comp_apex' : 'comp_buildco';
  const companyProjects = projects.filter((p) => p.companyId === companyId);
  const companyLeads = crmLeads.filter((l) => l.companyId === companyId);
  const convertedLeads = companyLeads.filter((l) => l.stage === 'CONVERTED');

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

  const onSubmit = (data: ClientFormValues) => {
    setLocalClients(prev => [
      ...prev,
      {
        id: `local_${Date.now()}`,
        ...data
      }
    ]);
    setModalOpen(false);
    reset();
    alert('Client Account registered successfully!');
  };

  // Compile unified client accounts list from Store & Local states
  const clientAccounts: any[] = [];

  // 1. Map converted leads to client accounts
  convertedLeads.forEach((lead) => {
    const proj = companyProjects.find(p => p.client.toLowerCase() === lead.companyName.toLowerCase());
    clientAccounts.push({
      id: lead.id,
      name: lead.companyName,
      owner: lead.ownerName,
      email: lead.email,
      phone: lead.phone,
      contractValue: lead.value,
      project: proj ? proj.name : 'Pipeline Conversion',
      status: proj ? 'ACTIVE' : 'ONBOARDING',
      billingStatus: proj ? 'PARTIALLY_BILLED' : 'PENDING'
    });
  });

  // 2. Add projects clients that aren't already mapped
  companyProjects.forEach((proj) => {
    const exists = clientAccounts.some(acc => acc.name.toLowerCase() === proj.client.toLowerCase());
    if (!exists) {
      clientAccounts.push({
        id: `client_${proj.id}`,
        name: proj.client,
        owner: proj.manager,
        email: `accounts@${proj.client.toLowerCase().replace(/[^a-z0-9]/g, '') || 'company'}.com`,
        phone: '+61-2-9011-8572',
        contractValue: proj.budget,
        project: proj.name,
        status: 'ACTIVE',
        billingStatus: 'PARTIALLY_BILLED'
      });
    }
  });

  // 3. Append client accounts created locally in-session
  clientAccounts.push(...localClients);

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
        
        {/* KPI 1 */}
        <div className="p-6 rounded-xl border border-border bg-card shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Corporate Accounts</span>
            <h3 className="text-xl font-bold mt-2 text-primary">{totalClientsCount} Active Clients</h3>
            <span className="text-[9px] text-muted-foreground block mt-1">onboarded corporate accounts</span>
          </div>
          <Building className="h-8 w-8 text-primary/20" />
        </div>

        {/* KPI 2 */}
        <div className="p-6 rounded-xl border border-border bg-card shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Contract Value Portfolio</span>
            <h3 className="text-xl font-bold mt-2 text-foreground">{formatCurrency(totalActiveContractsValue)}</h3>
            <span className="text-[9px] text-muted-foreground block mt-1">active construction bindings</span>
          </div>
          <DollarSign className="h-8 w-8 text-primary/20" />
        </div>

        {/* KPI 3 */}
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

      {/* CLIENT ACCOUNTS LIST */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Corporate Account Name</th>
              <th className="p-4">Contact Person</th>
              <th className="p-4">Email & Phone</th>
              <th className="p-4">Active Projects</th>
              <th className="p-4">Billing Status</th>
              <th className="p-4 text-right">Contract Value</th>
              <th className="p-4">Account Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filteredClients.length > 0 ? (
              filteredClients.map((client) => (
                <tr key={client.id} className="hover:bg-secondary/15 transition-all">
                  <td className="p-4 font-bold text-foreground">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded bg-[#0F4C81]/10 text-primary flex items-center justify-center font-black text-xs">
                        {client.name.charAt(0)}
                      </div>
                      <span>{client.name}</span>
                    </div>
                  </td>
                  <td className="p-4 font-medium text-foreground">{client.owner}</td>
                  <td className="p-4 text-muted-foreground space-y-0.5">
                    <div>{client.email}</div>
                    <div className="text-[10px] text-muted-foreground/80">{client.phone}</div>
                  </td>
                  <td className="p-4 text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                      <Briefcase className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span className="max-w-[140px] truncate block" title={client.project}>
                        {client.project}
                      </span>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className={cn(
                      "text-[9px] font-bold px-2 py-0.5 rounded border uppercase tracking-wider",
                      client.billingStatus === 'PAID' ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" :
                      client.billingStatus === 'PARTIALLY_BILLED' ? "bg-amber-500/10 text-amber-600 border-amber-500/20" :
                      "bg-red-500/10 text-red-600 border-red-500/20"
                    )}>
                      {client.billingStatus.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="p-4 text-right font-bold text-foreground">
                    {formatCurrency(client.contractValue)}
                  </td>
                  <td className="p-4">
                    <span className={cn(
                      "text-[9px] font-black px-2 py-0.5 rounded border uppercase tracking-wide",
                      client.status === 'ACTIVE' ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" :
                      client.status === 'ONBOARDING' ? "bg-blue-500/10 text-blue-600 border-blue-500/20" :
                      "bg-secondary text-muted-foreground border-border"
                    )}>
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
