'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  FileText, Plus, Search, CheckCircle2, X, Download, Mail, ArrowUpRight
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Quote {
  id: string;
  refCode: string;
  clientName: string;
  baseMaterial: number;
  baseLabour: number;
  discount: number; // %
  gst: number; // 10%
  version: string;
  status: 'DRAFT' | 'SENT' | 'APPROVED' | 'REJECTED';
  revisions: string[];
}

export default function QuotationsPage() {
  const [quotes, setQuotes] = useState<Quote[]>([
    {
      id: '1',
      refCode: 'QT-2026-091',
      clientName: 'Apex Developments',
      baseMaterial: 850000,
      baseLabour: 250000,
      discount: 5,
      gst: 10,
      version: 'V2.0',
      status: 'APPROVED',
      revisions: ['V1.0 - Drafted on 2026-07-10', 'V2.0 - Material rates updated on 2026-07-12']
    },
    {
      id: '2',
      refCode: 'QT-2026-092',
      clientName: 'Vortex Cubes Co',
      baseMaterial: 540000,
      baseLabour: 180000,
      discount: 0,
      gst: 10,
      version: 'V1.0',
      status: 'SENT',
      revisions: ['V1.0 - Initial Bid drafted on 2026-07-15']
    }
  ]);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);

  // Quote builder inputs
  const [clientName, setClientName] = useState('');
  const [matEstimate, setMatEstimate] = useState(100000);
  const [labEstimate, setLabEstimate] = useState(50000);
  const [discountPercent, setDiscountPercent] = useState(0);

  const calculateTotal = (mat: number, lab: number, disc: number) => {
    const subtotal = mat + lab;
    const discounted = subtotal - (subtotal * disc) / 100;
    const gstValue = discounted * 0.10;
    return discounted + gstValue;
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const newQ: Quote = {
      id: `qt_${Date.now()}`,
      refCode: `QT-2026-0${quotes.length + 93}`,
      clientName,
      baseMaterial: matEstimate,
      baseLabour: labEstimate,
      discount: discountPercent,
      gst: 10,
      version: 'V1.0',
      status: 'DRAFT',
      revisions: [`V1.0 - Initial layout drafted on ${new Date().toISOString().split('T')[0]}`]
    };
    setQuotes([newQ, ...quotes]);
    setAddModalOpen(false);
  };

  const setStatus = (id: string, nextStatus: Quote['status']) => {
    setQuotes(prev => prev.map(q => q.id === id ? { ...q, status: nextStatus } : q));
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Commercial Quotations & BOQ Estimator"
        description="Estimate bid values with Materials BOQ, labor offsets, custom discounts, and auto GST values."
        actions={
          <button 
            onClick={() => { setClientName(''); setMatEstimate(100000); setLabEstimate(50000); setDiscountPercent(0); setAddModalOpen(true); }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
          >
            <Plus className="h-4 w-4" />
            <span>Create Quotation</span>
          </button>
        }
      />

      {/* Grid of quote estimates */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Quotation Ref</th>
              <th className="p-4">Client / Bidder</th>
              <th className="p-4">Material Estimate</th>
              <th className="p-4">Labour Estimate</th>
              <th className="p-4 text-right">Discount</th>
              <th className="p-4 text-right">GST (10%)</th>
              <th className="p-4 text-right">Grand Total</th>
              <th className="p-4">Version</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {quotes.map((q) => {
              const subtotal = q.baseMaterial + q.baseLabour;
              const discounted = subtotal - (subtotal * q.discount) / 100;
              const gstAmt = discounted * 0.10;
              const totalVal = discounted + gstAmt;

              return (
                <tr key={q.id} className="hover:bg-secondary/15 transition-all">
                  <td className="p-4 font-bold">{q.refCode}</td>
                  <td className="p-4 font-medium text-foreground">{q.clientName}</td>
                  <td className="p-4">{formatCurrency(q.baseMaterial)}</td>
                  <td className="p-4">{formatCurrency(q.baseLabour)}</td>
                  <td className="p-4 text-right font-bold text-red-500">{q.discount}%</td>
                  <td className="p-4 text-right">{formatCurrency(gstAmt)}</td>
                  <td className="p-4 text-right font-black text-foreground">{formatCurrency(totalVal)}</td>
                  <td className="p-4">
                    <button 
                      onClick={() => { setSelectedQuote(q); setHistoryModalOpen(true); }}
                      className="text-primary hover:underline font-bold"
                    >
                      {q.version}
                    </button>
                  </td>
                  <td className="p-4">
                    <span className={cn(
                      "text-[9px] font-black px-2 py-0.5 rounded border uppercase",
                      q.status === 'APPROVED' ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" :
                      q.status === 'REJECTED' ? "bg-red-500/10 text-red-600 border-red-500/20" :
                      q.status === 'SENT' ? "bg-blue-500/10 text-blue-600 border-blue-500/20" :
                      "bg-secondary text-muted-foreground border-border"
                    )}>
                      {q.status}
                    </span>
                  </td>
                  <td className="p-4 text-right space-x-1.5">
                    {q.status === 'DRAFT' && (
                      <button onClick={() => setStatus(q.id, 'SENT')} className="px-2 py-1 text-[9px] bg-blue-500/10 text-blue-600 border border-blue-500/20 font-bold rounded">Send Quote</button>
                    )}
                    {q.status === 'SENT' && (
                      <>
                        <button onClick={() => setStatus(q.id, 'APPROVED')} className="px-2 py-1 text-[9px] bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 font-bold rounded">Approve</button>
                        <button onClick={() => setStatus(q.id, 'REJECTED')} className="px-2 py-1 text-[9px] bg-red-500/10 text-red-600 border border-red-500/20 font-bold rounded">Reject</button>
                      </>
                    )}
                    <button onClick={() => alert('PDF report compiled and downloaded successfully!')} className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground" title="Download PDF"><Download className="h-4 w-4" /></button>
                    <button onClick={() => alert(`Email dispatch simulation triggered for ${q.clientName}`)} className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground" title="Email Bid"><Mail className="h-4 w-4" /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Quote Builder Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Create Estimate Quote</h3>
              <button onClick={() => setAddModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleAdd} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Client Corporate Name</label>
                <input type="text" value={clientName} onChange={e => setClientName(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">BOQ Material Estimate ($)</label>
                  <input type="number" value={matEstimate} onChange={e => setMatEstimate(Number(e.target.value))} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Labour Offset Estimate ($)</label>
                  <input type="number" value={labEstimate} onChange={e => setLabEstimate(Number(e.target.value))} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Discount (%)</label>
                  <input type="number" value={discountPercent} onChange={e => setDiscountPercent(Number(e.target.value))} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">GST Tax Mode</label>
                  <span className="w-full block px-3 py-2 mt-1.5 text-xs rounded-md border border-border/80 bg-secondary/20 text-muted-foreground font-extrabold">GST (10%) Applied</span>
                </div>
              </div>
              <div className="p-3.5 rounded-lg bg-secondary/20 border border-border flex items-center justify-between text-xs">
                <span className="font-extrabold text-foreground">Forecast Grand Total (with GST):</span>
                <span className="font-black text-primary text-sm">{formatCurrency(calculateTotal(matEstimate, labEstimate, discountPercent))}</span>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setAddModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">Draft Quote</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Version History Modal */}
      {historyModalOpen && selectedQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Quote Revision Logs</h3>
              <button onClick={() => setHistoryModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <div className="p-5 text-left text-xs space-y-3">
              {selectedQuote.revisions.map((rev, i) => (
                <div key={i} className="p-3 border border-border bg-secondary/15 rounded flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                  <span>{rev}</span>
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-border bg-secondary/10 flex justify-end">
              <button onClick={() => setHistoryModalOpen(false)} className="px-4 py-2 text-xs font-bold rounded-lg bg-primary text-primary-foreground">Close</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
