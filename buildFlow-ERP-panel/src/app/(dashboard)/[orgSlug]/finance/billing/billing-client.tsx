'use client';

import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { Plus, Check, X, FileText, RefreshCw, Send, CreditCard } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FinanceInvoice {
  id: string;
  invoiceNumber: string;
  title: string;
  projectName: string;
  customerName: string;
  amount: number;
  tax: number;
  totalAmount: number;
  paidAmount: number;
  dueDate: string;
  status: 'PENDING' | 'SENT' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE';
}

interface VendorBill {
  id: string;
  billNumber: string;
  poNumber: string;
  vendorName: string;
  amount: number;
  tax: number;
  totalAmount: number;
  dueDate: string;
  status: 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED';
}

interface ProjectOption {
  id: string;
  name: string;
  clientName?: string;
}

const unwrapList = (json: any) => Array.isArray(json) ? json : (json?.data || []);

export default function BillingPage() {
  const [invoices, setInvoices] = useState<FinanceInvoice[]>([]);
  const [vendorBills, setVendorBills] = useState<VendorBill[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [activeTab, setActiveTab] = useState<'CLIENT' | 'CONTRACTOR'>('CLIENT');
  const [modalOpen, setModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [partner, setPartner] = useState('');
  const [projectId, setProjectId] = useState('');
  const [baseValue, setBaseValue] = useState(0);
  const [paymentTerms, setPaymentTerms] = useState('Net 30');
  const [notes, setNotes] = useState('');

  const fetchBilling = async () => {
    try {
      setIsLoading(true);
      const [invoiceRes, billRes, projectRes] = await Promise.all([
        fetch('/api/finance/invoices'),
        fetch('/api/procurement/bills'),
        fetch('/api/projects'),
      ]);

      const invoiceJson = invoiceRes.ok ? await invoiceRes.json() : [];
      const billJson = billRes.ok ? await billRes.json() : [];
      const projectJson = projectRes.ok ? await projectRes.json() : [];

      setInvoices(unwrapList(invoiceJson).map((invoice: any) => ({
        id: invoice.id,
        invoiceNumber: invoice.invoiceNumber || '',
        title: invoice.title || '',
        projectName: invoice.project?.name || '',
        customerName: invoice.customer?.name || invoice.project?.clientName || invoice.title || '',
        amount: Number(invoice.amount) || 0,
        tax: Number(invoice.tax) || 0,
        totalAmount: Number(invoice.totalAmount) || 0,
        paidAmount: Number(invoice.paidAmount) || 0,
        dueDate: invoice.dueDate ? new Date(invoice.dueDate).toISOString().slice(0, 10) : '',
        status: invoice.dueDate && invoice.status !== 'PAID' && new Date(invoice.dueDate) < new Date()
          ? 'OVERDUE'
          : invoice.status || 'PENDING',
      })));

      setVendorBills(unwrapList(billJson).map((bill: any) => ({
        id: bill.id,
        billNumber: bill.billNumber || '',
        poNumber: bill.purchaseOrder?.poNumber || bill.poNumber || '',
        vendorName: bill.vendor?.name || bill.vendorName || '',
        amount: Number(bill.amount) || 0,
        tax: Number(bill.tax) || 0,
        totalAmount: Number(bill.totalAmount) || 0,
        dueDate: bill.dueDate ? new Date(bill.dueDate).toISOString().slice(0, 10) : '',
        status: bill.status || 'PENDING',
      })));

      setProjects(unwrapList(projectJson).map((project: any) => ({
        id: project.id,
        name: project.name,
        clientName: project.clientName || project.customer?.name,
      })).filter((project: ProjectOption) => project.id && project.name));
    } catch (err) {
      console.error('Failed to load billing desk:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBilling();
  }, []);

  const dueDateForTerms = () => {
    const days = paymentTerms === 'Net 15' ? 15 : paymentTerms === 'Due on Receipt' ? 0 : 30;
    return new Date(Date.now() + days * 86400000).toISOString();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const selectedProject = projects.find(project => project.id === projectId);
    const tax = Math.round(baseValue * 0.18);

    try {
      const payload: any = {
        title: partner || selectedProject?.clientName || selectedProject?.name || 'Client Invoice',
        amount: Number(baseValue) || 0,
        tax,
        discount: 0,
        dueDate: dueDateForTerms(),
        notes: [paymentTerms, notes].filter(Boolean).join(' | '),
        items: [{
          description: `Progress billing${selectedProject?.name ? ` - ${selectedProject.name}` : ''}`,
          quantity: 1,
          unitPrice: Number(baseValue) || 0,
          total: Number(baseValue) || 0,
        }],
      };
      if (projectId) payload.projectId = projectId;

      const res = await fetch('/api/finance/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to create invoice');

      setModalOpen(false);
      setPartner('');
      setProjectId('');
      setBaseValue(0);
      setNotes('');
      fetchBilling();
    } catch (err) {
      console.error('Failed to create invoice:', err);
    }
  };

  const sendInvoice = async (id: string) => {
    await fetch(`/api/finance/invoices/${id}/send`, { method: 'POST' });
    fetchBilling();
  };

  const receiveInvoicePayment = async (invoice: FinanceInvoice) => {
    const remaining = Math.max(0, invoice.totalAmount - invoice.paidAmount);
    if (remaining <= 0) return;

    await fetch(`/api/finance/invoices/${invoice.id}/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: remaining,
        paymentDate: new Date().toISOString(),
        method: 'BANK_TRANSFER',
        reference: `RCPT-${invoice.invoiceNumber}`,
      }),
    });
    fetchBilling();
  };

  const approveVendorBill = async (id: string) => {
    await fetch(`/api/procurement/bills/${id}/approve`, { method: 'PATCH' });
    fetchBilling();
  };

  const payVendorBill = async (id: string) => {
    await fetch(`/api/procurement/bills/${id}/pay`, { method: 'PATCH' });
    fetchBilling();
  };

  const statusClass = (status: string) => {
    if (status === 'PAID') return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
    if (status === 'OVERDUE' || status === 'REJECTED') return 'bg-red-500/10 text-red-600 border-red-500/20';
    if (status === 'PARTIALLY_PAID' || status === 'APPROVED') return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
    return 'bg-blue-500/10 text-blue-600 border-blue-500/20';
  };

  const clientTotal = invoices.reduce((sum, invoice) => sum + invoice.totalAmount, 0);
  const contractorTotal = vendorBills.reduce((sum, bill) => sum + bill.totalAmount, 0);

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Billing Desk"
        description="Manage client receivables and contractor/vendor payables from the live finance and procurement ledgers."
        actions={
          <div className="flex items-center gap-2">
            <button onClick={fetchBilling} className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition-all shadow-xs">
              <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
              <span>Sync</span>
            </button>
            <button
              onClick={() => { setActiveTab('CLIENT'); setModalOpen(true); }}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
            >
              <Plus className="h-4 w-4" />
              <span>Draft Client Invoice</span>
            </button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="p-4 rounded-xl border border-border bg-card shadow-sm">
          <span className="text-[9px] font-black text-muted-foreground uppercase tracking-wider block">Receivables</span>
          <span className="text-lg font-black text-emerald-600 block mt-1">{formatCurrency(clientTotal)}</span>
        </div>
        <div className="p-4 rounded-xl border border-border bg-card shadow-sm">
          <span className="text-[9px] font-black text-muted-foreground uppercase tracking-wider block">Payables</span>
          <span className="text-lg font-black text-red-600 block mt-1">{formatCurrency(contractorTotal)}</span>
        </div>
      </div>

      <div className="flex border-b border-border text-[10px] font-black uppercase tracking-wider gap-4 pb-2.5 select-none">
        <button onClick={() => setActiveTab('CLIENT')} className={cn('pb-1.5 border-b-2 px-1', activeTab === 'CLIENT' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Client Invoices</button>
        <button onClick={() => setActiveTab('CONTRACTOR')} className={cn('pb-1.5 border-b-2 px-1', activeTab === 'CONTRACTOR' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Contractor Bills</button>
      </div>

      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Reference</th>
              <th className="p-4">Party / Project</th>
              <th className="p-4 text-right">Net</th>
              <th className="p-4 text-right">Tax</th>
              <th className="p-4 text-right">Gross</th>
              <th className="p-4">Due Date</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {activeTab === 'CLIENT' && invoices.map((invoice) => (
              <tr key={invoice.id} className="hover:bg-secondary/15 transition-all">
                <td className="p-4 font-bold text-foreground">
                  <div className="flex items-center gap-2"><FileText className="h-4 w-4 text-primary shrink-0" />{invoice.invoiceNumber}</div>
                </td>
                <td className="p-4">
                  <span className="font-semibold text-foreground block">{invoice.customerName || invoice.title}</span>
                  <span className="text-[10px] text-muted-foreground">{invoice.projectName}</span>
                </td>
                <td className="p-4 text-right">{formatCurrency(invoice.amount)}</td>
                <td className="p-4 text-right text-muted-foreground font-semibold">+{formatCurrency(invoice.tax)}</td>
                <td className="p-4 text-right font-black text-foreground">{formatCurrency(invoice.totalAmount)}</td>
                <td className="p-4 font-bold text-muted-foreground">{invoice.dueDate}</td>
                <td className="p-4">
                  <span className={cn('text-[9px] font-black px-2 py-0.5 rounded border uppercase', statusClass(invoice.status))}>{invoice.status.replace(/_/g, ' ')}</span>
                </td>
                <td className="p-4">
                  <div className="flex justify-end gap-1.5">
                    {invoice.status === 'PENDING' && (
                      <button onClick={() => sendInvoice(invoice.id)} className="p-1.5 rounded border border-border hover:bg-secondary" title="Send Invoice"><Send className="h-3.5 w-3.5" /></button>
                    )}
                    {invoice.status !== 'PAID' && (
                      <button onClick={() => receiveInvoicePayment(invoice)} className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-bold hover:bg-emerald-700">Receive</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}

            {activeTab === 'CONTRACTOR' && vendorBills.map((bill) => (
              <tr key={bill.id} className="hover:bg-secondary/15 transition-all">
                <td className="p-4 font-bold text-foreground">
                  <div className="flex items-center gap-2"><CreditCard className="h-4 w-4 text-primary shrink-0" />{bill.billNumber}</div>
                  <span className="text-[10px] text-muted-foreground">{bill.poNumber}</span>
                </td>
                <td className="p-4 font-semibold text-foreground">{bill.vendorName}</td>
                <td className="p-4 text-right">{formatCurrency(bill.amount)}</td>
                <td className="p-4 text-right text-muted-foreground font-semibold">+{formatCurrency(bill.tax)}</td>
                <td className="p-4 text-right font-black text-foreground">{formatCurrency(bill.totalAmount)}</td>
                <td className="p-4 font-bold text-muted-foreground">{bill.dueDate}</td>
                <td className="p-4">
                  <span className={cn('text-[9px] font-black px-2 py-0.5 rounded border uppercase', statusClass(bill.status))}>{bill.status}</span>
                </td>
                <td className="p-4 text-right">
                  {bill.status === 'PENDING' && <button onClick={() => approveVendorBill(bill.id)} className="px-2 py-1 rounded bg-blue-600 text-white text-[10px] font-bold">Approve</button>}
                  {bill.status === 'APPROVED' && <button onClick={() => payVendorBill(bill.id)} className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-bold">Pay</button>}
                </td>
              </tr>
            ))}

            {((activeTab === 'CLIENT' && invoices.length === 0) || (activeTab === 'CONTRACTOR' && vendorBills.length === 0)) && (
              <tr>
                <td colSpan={8} className="p-8 text-center text-muted-foreground font-semibold">
                  No {activeTab === 'CLIENT' ? 'client invoices' : 'contractor bills'} found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Draft Client Invoice</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Project</label>
                <select value={projectId} onChange={e => {
                  const selected = projects.find(project => project.id === e.target.value);
                  setProjectId(e.target.value);
                  if (selected?.clientName) setPartner(selected.clientName);
                }} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                  <option value="">No project selected</option>
                  {projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Billing Partner</label>
                <input type="text" value={partner} onChange={e => setPartner(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Base Amount</label>
                  <input type="number" value={baseValue} onChange={e => setBaseValue(Number(e.target.value))} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Payment Terms</label>
                  <select value={paymentTerms} onChange={e => setPaymentTerms(e.target.value)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="Net 30">Net 30 Days</option>
                    <option value="Net 15">Net 15 Days</option>
                    <option value="Due on Receipt">Due on Receipt</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Notes</label>
                <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>
              <div className="p-3.5 bg-secondary/35 border border-border rounded-lg text-[10px] leading-relaxed text-muted-foreground">
                <span className="font-bold block text-foreground mb-1">Invoice Summary:</span>
                Base: {formatCurrency(baseValue)} + GST (18%): {formatCurrency(Math.round(baseValue * 0.18))} = Gross total: <strong>{formatCurrency(baseValue + Math.round(baseValue * 0.18))}</strong>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary">Cancel</button>
                <button type="submit" disabled={!partner || !baseValue} className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] disabled:opacity-40">Draft</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
