'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { authFetch } from '@/lib/auth-fetch';
import {
  RotateCcw, Plus, Check, X, AlertTriangle, FileText, Building, Calendar, Eye, RefreshCw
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

export default function ReturnsPage() {
  const [returnsList, setReturnsList] = useState<MaterialReturn[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedReturn, setSelectedReturn] = useState<MaterialReturn | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [poGrnOptions, setPoGrnOptions] = useState<Array<{ purchaseOrderId?: string; goodsReceiptId?: string; poNumber: string; grnNumber: string; vendor: string; material: string; unit: string }>>([]);

  const [form, setForm] = useState({
    poNumber: '',
    grnNumber: '',
    vendorName: '',
    itemDescription: '',
    quantityReturned: '',
    unit: '',
    reason: 'DAMAGED' as MaterialReturn['reason'],
    creditAmount: '',
  });

  const fetchDbPOsAndGRNs = async () => {
    try {
      setIsLoading(true);
      const [poRes, recRes] = await Promise.all([
        authFetch('/api/procurement/orders'),
        authFetch('/api/procurement/receipts')
      ]);

      const poJson = poRes.ok ? await poRes.json() : [];
      const recJson = recRes.ok ? await recRes.json() : [];
      const poList = Array.isArray(poJson) ? poJson : (poJson?.data || []);
      const recList = recRes.ok ? (Array.isArray(recJson) ? recJson : (recJson?.data || [])) : [];

      const mappedOptions = recList
        .filter((receipt: any) => ['ACCEPTED', 'REJECTED'].includes(receipt.status))
        .map((receipt: any) => {
          const po = receipt.purchaseOrder || poList.find((order: any) => order.id === receipt.purchaseOrderId);
          const firstItem = Array.isArray(receipt.items) ? receipt.items[0] : null;
          return {
            purchaseOrderId: po?.id || receipt.purchaseOrderId,
            goodsReceiptId: receipt.id,
            poNumber: po?.poNumber || '',
            grnNumber: receipt.grnNumber || '',
            vendor: po?.vendor?.name || '',
            material: firstItem?.description || firstItem?.material || po?.notes || '',
            unit: firstItem?.unit || '',
          };
        })
        .filter((option: any) => option.poNumber && option.grnNumber);

      setPoGrnOptions(mappedOptions);

      if (mappedOptions.length > 0) {
        setForm(f => ({
          ...f,
          poNumber: f.poNumber || mappedOptions[0].poNumber,
          grnNumber: f.grnNumber || mappedOptions[0].grnNumber,
          vendorName: f.vendorName || mappedOptions[0].vendor,
          itemDescription: f.itemDescription || mappedOptions[0].material,
          unit: f.unit || mappedOptions[0].unit,
        }));
      }
    } catch (err) {
      console.error('Failed to fetch DB orders/receipts for returns:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchReturns = async () => {
    try {
      setIsLoading(true);
      const res = await authFetch('/api/procurement/returns');
      if (!res.ok) return;

      const json = await res.json();
      const list = Array.isArray(json) ? json : (json?.data || []);
      const mapped: MaterialReturn[] = list.map((ret: any) => ({
        id: ret.id,
        returnNumber: ret.returnNumber || '',
        poNumber: ret.poNumber || '',
        grnNumber: ret.grnNumber || '',
        vendorName: ret.vendorName || '',
        itemDescription: ret.itemDescription || '',
        quantityReturned: Number(ret.quantityReturned) || 0,
        unit: ret.unit || '',
        reason: ret.reason || 'DAMAGED',
        creditNoteNumber: ret.creditNoteNumber || undefined,
        creditAmount: Number(ret.creditAmount) || 0,
        returnDate: ret.returnDate ? new Date(ret.returnDate).toISOString().slice(0, 10) : '',
        status: ret.status || 'RAISED',
      }));
      setReturnsList(mapped);
    } catch (err) {
      console.error('Failed to fetch material returns:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDbPOsAndGRNs();
    fetchReturns();
  }, []);

  const saveReturnsToStorage = (updated: MaterialReturn[]) => {
    setReturnsList(updated);
  };

  const handleCreateReturn = async () => {
    const selectedOption = poGrnOptions.find(option => option.grnNumber === form.grnNumber && option.poNumber === form.poNumber);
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
    saveReturnsToStorage([newReturn, ...returnsList]);
    setShowModal(false);

    try {
      await authFetch('/api/procurement/returns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          purchaseOrderId: selectedOption?.purchaseOrderId,
          goodsReceiptId: selectedOption?.goodsReceiptId,
          poNumber: form.poNumber,
          grnNumber: form.grnNumber,
          vendorName: form.vendorName,
          itemDescription: form.itemDescription,
          quantityReturned: Number(form.quantityReturned) || 1,
          unit: form.unit,
          reason: form.reason,
          creditAmount: Number(form.creditAmount) || 0,
        }),
      });
      fetchReturns();
    } catch (err) {
      console.error('Failed to save material return:', err);
    }
  };

  const updateStatus = async (id: string, status: MaterialReturn['status'], creditNoteNumber?: string) => {
    const updated = returnsList.map(r => r.id === id ? {
      ...r,
      status,
      creditNoteNumber: creditNoteNumber || r.creditNoteNumber
    } : r);

    saveReturnsToStorage(updated);
    if (selectedReturn?.id === id) {
      setSelectedReturn(prev => prev ? { ...prev, status, creditNoteNumber: creditNoteNumber || prev.creditNoteNumber } : null);
    }

    try {
      await authFetch(`/api/procurement/returns/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, creditNoteNumber }),
      });
      fetchReturns();
    } catch (err) {
      console.error('Failed to update material return:', err);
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
          <div className="flex items-center gap-2">
            <button
              onClick={fetchDbPOsAndGRNs}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition-all shadow-xs cursor-pointer"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
              <span>Sync DB</span>
            </button>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Raise Return Note</span>
            </button>
          </div>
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
            {returnsList.map(r => (
              <tr key={r.id} className="hover:bg-secondary/20 transition-colors">
                <td className="px-4 py-3 font-bold text-foreground">{r.returnNumber}</td>
                <td className="px-4 py-3 text-muted-foreground">
                  <span className="block font-bold text-foreground">{r.poNumber}</span>
                  <span className="text-[10px]">{r.grnNumber}</span>
                </td>
                <td className="px-4 py-3 text-foreground font-semibold">{r.vendorName}</td>
                <td className="px-4 py-3 text-foreground">
                  <span className="block font-bold">{r.itemDescription}</span>
                  <span className="text-amber-500 font-bold">{r.quantityReturned} {r.unit}</span>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{reasonLabels[r.reason]}</td>
                <td className="px-4 py-3 text-emerald-600 font-bold">{r.creditNoteNumber || '—'}</td>
                <td className="px-4 py-3 font-black text-foreground">{formatCurrency(r.creditAmount)}</td>
                <td className="px-4 py-3">
                  <span className={cn('text-[9px] font-black px-2 py-0.5 rounded border uppercase', statusConfig[r.status])}>
                    {r.status.replace(/_/g, ' ')}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => setSelectedReturn(r)} className="p-1.5 rounded border border-border hover:bg-secondary text-muted-foreground hover:text-foreground transition-all cursor-pointer" title="View Details">
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    {r.status === 'RAISED' && (
                      <button onClick={() => updateStatus(r.id, 'PICKED_UP')} className="px-2 py-1 rounded bg-blue-600 text-white text-[10px] font-bold hover:bg-blue-700 transition-all cursor-pointer">
                        Mark Picked Up
                      </button>
                    )}
                    {r.status === 'PICKED_UP' && (
                      <button onClick={() => updateStatus(r.id, 'CREDIT_NOTE_ISSUED', `CN-${r.vendorName.substring(0, 4).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`)} className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-bold hover:bg-emerald-700 transition-all cursor-pointer">
                        Issue Credit Note
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {returnsList.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-muted-foreground font-semibold">
                  No material returns found. Raise a return after a GRN is accepted or rejected.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Raise Return Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg mx-4 p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black flex items-center gap-2"><RotateCcw className="h-4 w-4 text-[#0F4C81]" /> Raise Material Return Note</h3>
              <button onClick={() => setShowModal(false)} className="p-1 rounded hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase text-[10px]">Select PO & GRN Reference</label>
                <select
                  value={form.poNumber}
                  onChange={e => {
                    const opt = poGrnOptions.find(p => p.poNumber === e.target.value);
                    if (opt) {
                      setForm(f => ({
                        ...f,
                        poNumber: opt.poNumber,
                        grnNumber: opt.grnNumber,
                        vendorName: opt.vendor,
                        itemDescription: opt.material,
                        unit: opt.unit
                      }));
                    }
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]"
                >
                  <option value="">Select PO and GRN</option>
                  {poGrnOptions.map(p => (
                    <option key={p.poNumber} value={p.poNumber}>{p.poNumber} ({p.grnNumber}) — {p.vendor}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Item Description</label>
                  <input value={form.itemDescription} onChange={e => setForm(f => ({ ...f, itemDescription: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Vendor Name</label>
                  <input value={form.vendorName} onChange={e => setForm(f => ({ ...f, vendorName: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Return Qty</label>
                  <input type="number" value={form.quantityReturned} onChange={e => setForm(f => ({ ...f, quantityReturned: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Unit</label>
                  <input value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Debit Amount</label>
                  <input type="number" value={form.creditAmount} onChange={e => setForm(f => ({ ...f, creditAmount: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase text-[10px]">Return Reason</label>
                <select value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value as any }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]">
                  <option value="DAMAGED">Damaged Goods / Packaging</option>
                  <option value="SUBSTANDARD">Substandard / Low Quality</option>
                  <option value="WRONG_ITEM">Wrong Specification</option>
                  <option value="EXCESS_DELIVERY">Excess Delivery</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setShowModal(false)} className="flex-1 py-2 rounded-lg border border-border text-xs font-bold text-muted-foreground hover:bg-secondary cursor-pointer">Cancel</button>
              <button onClick={handleCreateReturn} disabled={!form.poNumber || !form.grnNumber || !form.itemDescription || !form.quantityReturned} className="flex-1 py-2 rounded-lg bg-[#0F4C81] text-white text-xs font-bold hover:bg-[#0C3B65] disabled:opacity-40 cursor-pointer">Save Return Note</button>
            </div>
          </div>
        </div>
      )}

      {/* View Detail Modal */}
      {selectedReturn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black">{selectedReturn.returnNumber}</h3>
              <button onClick={() => setSelectedReturn(null)} className="p-1 rounded hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-2 text-xs border border-border rounded-xl p-4 bg-secondary/10">
              <div className="flex justify-between"><span className="text-muted-foreground font-bold">PO Ref:</span><span className="font-bold">{selectedReturn.poNumber}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground font-bold">GRN Ref:</span><span className="font-bold">{selectedReturn.grnNumber}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground font-bold">Vendor:</span><span>{selectedReturn.vendorName}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground font-bold">Returned Item:</span><span className="font-bold">{selectedReturn.itemDescription} ({selectedReturn.quantityReturned} {selectedReturn.unit})</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground font-bold">Reason:</span><span className="text-amber-600 font-bold">{reasonLabels[selectedReturn.reason]}</span></div>
              <div className="flex justify-between border-t border-border pt-2"><span className="font-bold text-foreground">Credit Amount:</span><span className="font-black text-foreground">{formatCurrency(selectedReturn.creditAmount)}</span></div>
              {selectedReturn.creditNoteNumber && <div className="flex justify-between"><span className="text-muted-foreground font-bold">Credit Note No.:</span><span className="text-emerald-600 font-bold">{selectedReturn.creditNoteNumber}</span></div>}
            </div>
            {selectedReturn.status === 'RAISED' && (
              <button onClick={() => updateStatus(selectedReturn.id, 'PICKED_UP')} className="w-full py-2.5 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-all cursor-pointer">
                Mark as Picked Up by Vendor
              </button>
            )}
            {selectedReturn.status === 'PICKED_UP' && (
              <button onClick={() => updateStatus(selectedReturn.id, 'CREDIT_NOTE_ISSUED', `CN-${selectedReturn.vendorName.substring(0, 4).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`)} className="w-full py-2.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-all cursor-pointer">
                Issue Vendor Credit Note
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
