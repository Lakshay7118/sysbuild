'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import {
  RotateCcw, Plus, Check, X, AlertTriangle, FileText, Building, Calendar, Eye
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface MaterialReturn {
  id: string;
  returnNumber: string;
  poNumber: string;
  grnNumber: string;
  vendorName: string;
  itemDescription: string;
  quantityReturned: number;
  unit: string;
  reason: 'DAMAGED' | 'WRONG_ITEM' | 'SUBSTANDARD' | 'EXCESS_DELIVERY';
  creditNoteNumber?: string;
  creditAmount: number;
  returnDate: string;
  status: 'RAISED' | 'PICKED_UP' | 'CREDIT_NOTE_ISSUED' | 'CLOSED';
}

const initialReturns: MaterialReturn[] = [
  {
    id: '1',
    returnNumber: 'RET-20260728-001',
    poNumber: 'PO-2026-102',
    grnNumber: 'GRN-20260725-001',
    vendorName: 'Apex Concrete Ltd',
    itemDescription: 'Concrete Slab Mix Grade 40',
    quantityReturned: 2,
    unit: 'Cu.m',
    reason: 'EXCESS_DELIVERY',
    creditNoteNumber: 'CN-APEX-9921',
    creditAmount: 1800,
    returnDate: '2026-07-28',
    status: 'CREDIT_NOTE_ISSUED',
  },
  {
    id: '2',
    returnNumber: 'RET-20260726-002',
    poNumber: 'PO-2026-103',
    grnNumber: 'GRN-20260728-002',
    vendorName: 'Sydney Steel Supplies',
    quantityReturned: 5,
    itemDescription: 'Reinforced Rebar 16mm',
    unit: 'Tons',
    reason: 'DAMAGED',
    returnDate: '2026-07-26',
    creditAmount: 6000,
    status: 'RAISED',
  },
];

export default function ReturnsPage() {
  const [returnsList, setReturnsList] = useState<MaterialReturn[]>(initialReturns);
  const [showModal, setShowModal] = useState(false);
  const [selectedReturn, setSelectedReturn] = useState<MaterialReturn | null>(null);

  const [form, setForm] = useState({
    poNumber: 'PO-2026-103',
    grnNumber: 'GRN-20260728-002',
    vendorName: 'Sydney Steel Supplies',
    itemDescription: 'Reinforced Rebar 16mm',
    quantityReturned: '5',
    unit: 'Tons',
    reason: 'DAMAGED' as MaterialReturn['reason'],
    creditAmount: '6000',
  });

  const handleCreateReturn = () => {
    const newReturn: MaterialReturn = {
      id: String(Date.now()),
      returnNumber: `RET-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(returnsList.length + 1).padStart(3, '0')}`,
      poNumber: form.poNumber,
      grnNumber: form.grnNumber,
      vendorName: form.vendorName,
      itemDescription: form.itemDescription,
      quantityReturned: Number(form.quantityReturned) || 1,
      unit: form.unit,
      reason: form.reason,
      creditAmount: Number(form.creditAmount) || 0,
      returnDate: new Date().toISOString().slice(0, 10),
      status: 'RAISED',
    };
    setReturnsList([newReturn, ...returnsList]);
    setShowModal(false);
  };

  const updateStatus = (id: string, status: MaterialReturn['status'], creditNoteNumber?: string) => {
    setReturnsList(prev => prev.map(r => r.id === id ? {
      ...r,
      status,
      creditNoteNumber: creditNoteNumber || r.creditNoteNumber
    } : r));
    if (selectedReturn?.id === id) {
      setSelectedReturn(prev => prev ? { ...prev, status, creditNoteNumber: creditNoteNumber || prev.creditNoteNumber } : null);
    }
  };

  const reasonLabels = {
    DAMAGED: 'Damaged Goods',
    WRONG_ITEM: 'Wrong Specification',
    SUBSTANDARD: 'Substandard / Low Quality',
    EXCESS_DELIVERY: 'Excess Delivery',
  };

  const statusConfig = {
    RAISED: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
    PICKED_UP: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
    CREDIT_NOTE_ISSUED: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
    CLOSED: 'bg-secondary text-muted-foreground border-border',
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Material Returns & Rejections Management"
        description="Log damaged, wrong, or excess material returns sent back to vendors and track corresponding credit notes."
        actions={
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow"
          >
            <Plus className="h-3.5 w-3.5" />
            Raise Return Note
          </button>
        }
      />

      {/* Summary Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="p-4 rounded-xl border border-amber-500/20 bg-card shadow-sm flex items-center gap-4">
          <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-500 shrink-0">
            <RotateCcw className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Active Returns</p>
            <p className="text-xl font-black text-amber-600 mt-0.5">
              {returnsList.filter(r => r.status !== 'CLOSED').length} Requests
            </p>
          </div>
        </div>
        <div className="p-4 rounded-xl border border-emerald-500/20 bg-card shadow-sm flex items-center gap-4">
          <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Credit Notes Issued</p>
            <p className="text-xl font-black text-emerald-600 mt-0.5">
              {formatCurrency(returnsList.filter(r => r.status === 'CREDIT_NOTE_ISSUED').reduce((sum, r) => sum + r.creditAmount, 0))}
            </p>
          </div>
        </div>
        <div className="p-4 rounded-xl border border-blue-500/20 bg-card shadow-sm flex items-center gap-4">
          <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500 shrink-0">
            <Building className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Vendor Pickups Pending</p>
            <p className="text-xl font-black text-blue-600 mt-0.5">
              {returnsList.filter(r => r.status === 'RAISED').length} Pickups
            </p>
          </div>
        </div>
      </div>

      {/* Returns Table */}
      <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
        <table className="w-full text-xs">
          <thead className="border-b border-border bg-secondary/30">
            <tr>
              {['Return No.', 'PO & GRN Ref', 'Vendor', 'Item Returned', 'Reason', 'Credit Note No.', 'Credit Amount', 'Status', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left font-black text-muted-foreground uppercase tracking-wide text-[10px]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {returnsList.map(ret => (
              <tr key={ret.id} className="hover:bg-secondary/20 transition-colors">
                <td className="px-4 py-3 font-bold text-foreground">{ret.returnNumber}</td>
                <td className="px-4 py-3 text-muted-foreground space-y-0.5">
                  <span className="block font-semibold text-foreground">{ret.poNumber}</span>
                  <span className="text-[10px] block">{ret.grnNumber}</span>
                </td>
                <td className="px-4 py-3 text-foreground font-semibold">{ret.vendorName}</td>
                <td className="px-4 py-3 text-foreground">
                  <span className="font-bold block">{ret.itemDescription}</span>
                  <span className="text-[10px] text-amber-600 font-bold">{ret.quantityReturned} {ret.unit}</span>
                </td>
                <td className="px-4 py-3">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-secondary text-muted-foreground border border-border">
                    {reasonLabels[ret.reason]}
                  </span>
                </td>
                <td className="px-4 py-3 font-bold text-emerald-600">
                  {ret.creditNoteNumber || <span className="text-muted-foreground text-[10px] italic">Pending</span>}
                </td>
                <td className="px-4 py-3 font-black text-foreground">{formatCurrency(ret.creditAmount)}</td>
                <td className="px-4 py-3">
                  <span className={cn('text-[9px] font-black px-2 py-0.5 rounded border uppercase', statusConfig[ret.status])}>
                    {ret.status.replace(/_/g, ' ')}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => setSelectedReturn(ret)} className="p-1.5 rounded border border-border hover:bg-secondary text-muted-foreground hover:text-foreground transition-all" title="View Details">
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    {ret.status === 'RAISED' && (
                      <button onClick={() => updateStatus(ret.id, 'PICKED_UP')} className="px-2 py-1 rounded bg-blue-600 text-white text-[10px] font-bold hover:bg-blue-700 transition-all">
                        Mark Picked Up
                      </button>
                    )}
                    {ret.status === 'PICKED_UP' && (
                      <button
                        onClick={() => {
                          const cnNum = prompt('Enter Credit Note Number received from vendor:', 'CN-VENDOR-1001');
                          if (cnNum) updateStatus(ret.id, 'CREDIT_NOTE_ISSUED', cnNum);
                        }}
                        className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-bold hover:bg-emerald-700 transition-all"
                      >
                        Add Credit Note
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Return Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg mx-4 p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black flex items-center gap-2"><RotateCcw className="h-4 w-4 text-[#0F4C81]" /> Log Material Return & Rejection</h3>
              <button onClick={() => setShowModal(false)} className="p-1 rounded hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">PO Reference</label>
                  <input value={form.poNumber} onChange={e => setForm(f => ({ ...f, poNumber: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">GRN Reference</label>
                  <input value={form.grnNumber} onChange={e => setForm(f => ({ ...f, grnNumber: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase text-[10px]">Vendor Name</label>
                <input value={form.vendorName} onChange={e => setForm(f => ({ ...f, vendorName: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Item Description</label>
                  <input value={form.itemDescription} onChange={e => setForm(f => ({ ...f, itemDescription: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Returned Qty & Unit</label>
                  <div className="flex gap-2">
                    <input type="number" value={form.quantityReturned} onChange={e => setForm(f => ({ ...f, quantityReturned: e.target.value }))} className="w-2/3 px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
                    <input value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} className="w-1/3 px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Reason for Return</label>
                  <select
                    value={form.reason}
                    onChange={e => setForm(f => ({ ...f, reason: e.target.value as any }))}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none"
                  >
                    <option value="DAMAGED">Damaged Goods</option>
                    <option value="WRONG_ITEM">Wrong Specification</option>
                    <option value="SUBSTANDARD">Substandard Quality</option>
                    <option value="EXCESS_DELIVERY">Excess Delivery</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Expected Credit (INR)</label>
                  <input type="number" value={form.creditAmount} onChange={e => setForm(f => ({ ...f, creditAmount: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
                </div>
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setShowModal(false)} className="flex-1 py-2 rounded-lg border border-border text-xs font-bold text-muted-foreground hover:bg-secondary">Cancel</button>
              <button onClick={handleCreateReturn} className="flex-1 py-2 rounded-lg bg-[#0F4C81] text-white text-xs font-bold hover:bg-[#0C3B65]">Raise Return Note</button>
            </div>
          </div>
        </div>
      )}

      {/* Return View Detail Modal */}
      {selectedReturn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black">{selectedReturn.returnNumber}</h3>
              <button onClick={() => setSelectedReturn(null)} className="p-1 rounded hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-2 text-xs border border-border rounded-xl p-4 bg-secondary/10">
              <div className="flex justify-between"><span className="text-muted-foreground font-bold">PO Ref:</span><span className="font-bold">{selectedReturn.poNumber}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground font-bold">GRN Ref:</span><span>{selectedReturn.grnNumber}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground font-bold">Vendor:</span><span>{selectedReturn.vendorName}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground font-bold">Item:</span><span className="font-bold text-foreground">{selectedReturn.itemDescription} ({selectedReturn.quantityReturned} {selectedReturn.unit})</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground font-bold">Reason:</span><span className="text-amber-600 font-bold">{reasonLabels[selectedReturn.reason]}</span></div>
              <div className="flex justify-between border-t border-border pt-2"><span className="font-bold">Credit Note No.:</span><span className="font-bold text-emerald-600">{selectedReturn.creditNoteNumber || 'Not Issued Yet'}</span></div>
              <div className="flex justify-between"><span className="font-bold">Credit Amount:</span><span className="font-black text-foreground">{formatCurrency(selectedReturn.creditAmount)}</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
