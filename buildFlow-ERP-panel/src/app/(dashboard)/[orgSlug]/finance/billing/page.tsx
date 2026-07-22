'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Plus, Check, X, Building, DollarSign, Calendar, FileText
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface InvoiceRecord {
  id: string;
  refCode: string;
  partner: string;
  baseValue: number;
  paymentTerms: string;
  type: 'CLIENT' | 'CONTRACTOR';
  status: 'PAID' | 'PENDING' | 'OVERDUE';
}

export default function BillingPage() {
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([
    { id: '1', refCode: 'INV-CL-001', partner: 'Apex Commercial Ltd', baseValue: 150000, paymentTerms: 'Net 30', type: 'CLIENT', status: 'PAID' },
    { id: '2', refCode: 'INV-CL-002', partner: 'Apex Commercial Ltd', baseValue: 85000, paymentTerms: 'Net 15', type: 'CLIENT', status: 'PENDING' },
    { id: '3', refCode: 'INV-CO-801', partner: 'NSW Metalworks Pty', baseValue: 42000, paymentTerms: 'Due on Receipt', type: 'CONTRACTOR', status: 'OVERDUE' }
  ]);

  const [activeTab, setActiveTab] = useState<'CLIENT' | 'CONTRACTOR'>('CLIENT');
  const [modalOpen, setModalOpen] = useState(false);
  const [partner, setPartner] = useState('');
  const [baseValue, setBaseValue] = useState(10000);
  const [paymentTerms, setPaymentTerms] = useState('Net 30');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const newInv: InvoiceRecord = {
      id: `inv_${Date.now()}`,
      refCode: activeTab === 'CLIENT' ? `INV-CL-00${invoices.length + 1}` : `INV-CO-00${invoices.length + 1}`,
      partner,
      baseValue,
      paymentTerms,
      type: activeTab,
      status: 'PENDING'
    };
    setInvoices([newInv, ...invoices]);
    setModalOpen(false);
  };

  const filteredInvoices = invoices.filter(inv => inv.type === activeTab);

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Billing Desk"
        description="Track client progress billings, contractor progress invoices, custom GST margins, and payment conditions."
        actions={
          <button 
            onClick={() => { setPartner(''); setBaseValue(10000); setModalOpen(true); }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
          >
            <Plus className="h-4 w-4" />
            <span>Draft Invoice</span>
          </button>
        }
      />

      {/* Tabs */}
      <div className="flex border-b border-border text-[10px] font-black uppercase tracking-wider gap-4 pb-2.5 select-none">
        <button onClick={() => setActiveTab('CLIENT')} className={cn("pb-1.5 border-b-2 px-1", activeTab === 'CLIENT' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Client Invoices</button>
        <button onClick={() => setActiveTab('CONTRACTOR')} className={cn("pb-1.5 border-b-2 px-1", activeTab === 'CONTRACTOR' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Contractor Invoices</button>
      </div>

      {/* Ledger Table */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Invoice Reference</th>
              <th className="p-4">Billing Partner</th>
              <th className="p-4 text-right">Base Amount</th>
              <th className="p-4 text-right">GST (10%)</th>
              <th className="p-4 text-right">Gross Total</th>
              <th className="p-4">Payment Terms</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filteredInvoices.map((inv) => {
              const gst = inv.baseValue * 0.1;
              const gross = inv.baseValue + gst;

              return (
                <tr key={inv.id} className="hover:bg-secondary/15 transition-all">
                  <td className="p-4 font-bold text-foreground">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-primary shrink-0" />
                      <span>{inv.refCode}</span>
                    </div>
                  </td>
                  <td className="p-4 font-semibold text-foreground">{inv.partner}</td>
                  <td className="p-4 text-right">{formatCurrency(inv.baseValue)}</td>
                  <td className="p-4 text-right text-muted-foreground font-semibold">+{formatCurrency(gst)}</td>
                  <td className="p-4 text-right font-black text-foreground">{formatCurrency(gross)}</td>
                  <td className="p-4 font-bold text-muted-foreground">{inv.paymentTerms}</td>
                  <td className="p-4">
                    <span className={cn(
                      "text-[9px] font-black px-2 py-0.5 rounded border uppercase",
                      inv.status === 'PAID' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' :
                      inv.status === 'PENDING' ? 'bg-blue-500/10 text-blue-600 border-blue-500/20' :
                      'bg-red-500/10 text-red-600 border-red-500/20 animate-pulse'
                    )}>{inv.status}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Draft {activeTab} Invoice</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Billing Partner</label>
                <input type="text" value={partner} onChange={e => setPartner(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Base Amount ($)</label>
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
              <div className="p-3.5 bg-secondary/35 border border-border rounded-lg text-[10px] leading-relaxed text-muted-foreground">
                <span className="font-bold block text-foreground mb-1">Financial Offsets Summary:</span>
                Base: {formatCurrency(baseValue)} + GST (10%): {formatCurrency(baseValue * 0.1)} = Gross total: <strong>{formatCurrency(baseValue * 1.1)}</strong>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">Draft</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
