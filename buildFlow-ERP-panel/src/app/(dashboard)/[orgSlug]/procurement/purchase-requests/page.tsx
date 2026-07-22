'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Plus, Check, X, ClipboardList, AlertCircle, ShoppingCart, User, Archive
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface PurchaseRequest {
  id: string;
  item: string;
  quantity: number;
  unit: string;
  cost: number;
  requestedBy: string;
  project: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export default function PurchaseRequestsPage() {
  const [requests, setRequests] = useState<PurchaseRequest[]>([
    { id: '1', item: 'Structural Steel Columns', quantity: 24, unit: 'Pieces', cost: 12000, requestedBy: 'John Oakridge', project: 'Sydney Tower Extension', status: 'PENDING' },
    { id: '2', item: 'Ready-mix Concrete (Grade 40)', quantity: 180, unit: 'm3', cost: 27000, requestedBy: 'Dave Miller', project: 'Vanguard Office Refit', status: 'APPROVED' },
    { id: '3', item: 'Deformed Rebar 16mm', quantity: 85, unit: 'Tons', cost: 102000, requestedBy: 'Sarah Connor', project: 'Sydney Tower Extension', status: 'PENDING' }
  ]);

  const [modalOpen, setModalOpen] = useState(false);
  const [item, setItem] = useState('');
  const [quantity, setQuantity] = useState(10);
  const [unit, setUnit] = useState('Bags');
  const [cost, setCost] = useState(150);
  const [project, setProject] = useState('Sydney Tower Extension');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const newReq: PurchaseRequest = {
      id: `req_${Date.now()}`,
      item,
      quantity,
      unit,
      cost,
      requestedBy: 'Sarah Connor',
      project,
      status: 'PENDING'
    };
    setRequests([newReq, ...requests]);
    setModalOpen(false);
  };

  const handleApproval = (id: string, status: 'APPROVED' | 'REJECTED') => {
    setRequests(prev => prev.map(r => r.id === id ? { ...r, status } : r));
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Material Requisition & Purchase Requests"
        description="Raise construction materials purchase requests and run manager approval workflows."
        actions={
          <button 
            onClick={() => { setItem(''); setQuantity(10); setCost(150); setModalOpen(true); }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
          >
            <Plus className="h-4 w-4" />
            <span>Request Material</span>
          </button>
        }
      />

      {/* Grid of active requests */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Requested Item</th>
              <th className="p-4 text-right">Quantity</th>
              <th className="p-4">Unit</th>
              <th className="p-4 text-right">Estimated Cost</th>
              <th className="p-4">Project Workspace</th>
              <th className="p-4">Requested By</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Approval Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {requests.map((r) => (
              <tr key={r.id} className="hover:bg-secondary/15 transition-all">
                <td className="p-4 font-bold text-foreground">
                  <div className="flex items-center gap-2">
                    <ShoppingCart className="h-4 w-4 text-primary" />
                    <span>{r.item}</span>
                  </div>
                </td>
                <td className="p-4 text-right font-semibold">{r.quantity.toLocaleString()}</td>
                <td className="p-4 text-muted-foreground">{r.unit}</td>
                <td className="p-4 text-right font-bold">{formatCurrency(r.cost)}</td>
                <td className="p-4 font-medium text-foreground">{r.project}</td>
                <td className="p-4 text-muted-foreground">{r.requestedBy}</td>
                <td className="p-4">
                  <span className={cn(
                    "text-[9px] font-black px-2 py-0.5 rounded border uppercase",
                    r.status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' :
                    r.status === 'REJECTED' ? 'bg-red-500/10 text-red-600 border-red-500/20' :
                    'bg-secondary border-border text-muted-foreground'
                  )}>{r.status}</span>
                </td>
                <td className="p-4 text-right space-x-1.5">
                  {r.status === 'PENDING' ? (
                    <>
                      <button 
                        onClick={() => handleApproval(r.id, 'APPROVED')}
                        className="p-1 rounded hover:bg-emerald-500/15 text-emerald-600 transition-all border border-emerald-500/25 inline-flex items-center gap-0.5"
                        title="Approve Request"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button 
                        onClick={() => handleApproval(r.id, 'REJECTED')}
                        className="p-1 rounded hover:bg-red-500/15 text-red-600 transition-all border border-red-500/25 inline-flex items-center gap-0.5"
                        title="Reject Request"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ) : (
                    <span className="text-[10px] text-muted-foreground font-bold italic">Audit Finished</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Request Material Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Raise Purchase Request</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Material Item Name</label>
                <input type="text" value={item} onChange={e => setItem(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Requisition Quantity</label>
                  <input type="number" value={quantity} onChange={e => setQuantity(Number(e.target.value))} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Unit (e.g. Bags, Tons)</label>
                  <input type="text" value={unit} onChange={e => setUnit(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Estimated Value ($)</label>
                  <input type="number" value={cost} onChange={e => setCost(Number(e.target.value))} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Target Project</label>
                  <select value={project} onChange={e => setProject(e.target.value)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="Sydney Tower Extension">Sydney Tower Extension</option>
                    <option value="Vanguard Office Refit">Vanguard Office Refit</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">Submit Request</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
