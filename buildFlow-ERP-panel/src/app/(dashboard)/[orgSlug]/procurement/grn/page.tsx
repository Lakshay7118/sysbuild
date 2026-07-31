'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { PackageCheck, Plus, ChevronDown, X, Check, Clock, Eye, ArrowRight, ShieldCheck, RefreshCw, Pencil } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils';
import { useParams, useRouter } from 'next/navigation';
import { authFetch } from '@/lib/auth-fetch';

interface GRN {
  id: string;
  grnNumber: string;
  poNumber: string;
  vendor: string;
  receivedDate: string;
  receivedBy: string;
  items: { description: string; orderedQty: number; receivedQty: number; unit: string }[];
  notes: string;
  status: 'PENDING' | 'INSPECTED' | 'ACCEPTED' | 'REJECTED';
}

export default function GRNPage() {
  const router = useRouter();
  const params = useParams();
  const slug = (params?.orgSlug as string) || 'buildco';

  const [grns, setGrns] = useState<GRN[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [viewGrn, setViewGrn] = useState<GRN | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [form, setForm] = useState({
    poNumber: '',
    vendor: '',
    receivedDate: new Date().toISOString().slice(0, 10),
    receivedBy: '',
    receivedQty: '',
    notes: '',
  });

  const [availablePoOptions, setAvailablePoOptions] = useState<Array<{ poNumber: string; vendor: string; material: string; qty: number; unit: string }>>([]);

  // Edit GRN State
  const [editGrnModalOpen, setEditGrnModalOpen] = useState(false);
  const [editingGrn, setEditingGrn] = useState<GRN | null>(null);
  const [editGrnForm, setEditGrnForm] = useState({
    receivedDate: '',
    receivedBy: '',
    receivedQty: 100,
    notes: '',
    status: 'PENDING' as GRN['status']
  });

  const handleOpenEditGrn = (grn: GRN) => {
    setEditingGrn(grn);
    setEditGrnForm({
      receivedDate: grn.receivedDate,
      receivedBy: grn.receivedBy,
      receivedQty: grn.items[0]?.receivedQty || 100,
      notes: grn.notes,
      status: grn.status
    });
    setEditGrnModalOpen(true);
  };

  const handleSaveEditGrn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGrn) return;

    const newQty = Number(editGrnForm.receivedQty) || 100;
    const updatedItems = editingGrn.items.map(it => ({
      ...it,
      receivedQty: newQty
    }));

    setGrns(prev => prev.map(g => {
      if (g.id !== editingGrn.id) return g;
      return {
        ...g,
        receivedDate: editGrnForm.receivedDate,
        receivedBy: editGrnForm.receivedBy,
        notes: editGrnForm.notes,
        status: editGrnForm.status,
        items: updatedItems
      };
    }));

    try {
      await authFetch('/api/procurement/receipts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingGrn.id,
          status: editGrnForm.status,
          notes: editGrnForm.notes,
          receivedDate: editGrnForm.receivedDate,
          items: updatedItems
        })
      });
      fetchDbPOs();
    } catch (err) {
      console.error('Failed to update GRN in DB:', err);
    }

    setEditGrnModalOpen(false);
  };

  const fetchDbPOs = async () => {
    try {
      setIsLoading(true);
      const [poRes, recRes] = await Promise.all([
        authFetch('/api/procurement/orders'),
        authFetch('/api/procurement/receipts')
      ]);

      const poJson = poRes.ok ? await poRes.json() : [];
      const recJson = recRes.ok ? await recRes.json() : [];

      const poList = Array.isArray(poJson) ? poJson : (poJson?.data || []);
      const recList = Array.isArray(recJson) ? recJson : (recJson?.data || []);

      const dbMapped = poList.map((po: any) => {
        const firstItem = Array.isArray(po.items) ? po.items[0] : null;
        return {
          poNumber: po.poNumber || `PO-${po.id.slice(0, 6)}`,
          vendor: po.vendor?.name || '',
          material: firstItem?.material || firstItem?.description || po.notes || '',
          qty: Number(firstItem?.quantity || firstItem?.orderedQty || 0),
          unit: firstItem?.unit || 'Units'
        };
      });
      setAvailablePoOptions(dbMapped);
      setForm(f => f.poNumber ? f : {
        ...f,
        poNumber: dbMapped[0]?.poNumber || '',
        vendor: dbMapped[0]?.vendor || ''
      });

      const mapped: GRN[] = recList.map((r: any) => ({
        id: r.id,
        grnNumber: r.grnNumber || `GRN-${r.id.slice(0, 6)}`,
        poNumber: r.purchaseOrder?.poNumber || '',
        vendor: r.purchaseOrder?.vendor?.name || '',
        receivedDate: r.receivedDate ? new Date(r.receivedDate).toISOString().slice(0, 10) : '',
        receivedBy: r.notes ? r.notes.replace('Received by ', '') : '',
        items: Array.isArray(r.items) ? r.items : [],
        notes: r.notes || '',
        status: r.status || 'PENDING',
      }));
      setGrns(mapped);
    } catch (err) {
      console.error('Failed to load DB procurement data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDbPOs();
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const paramPo = params.get('po');
      const paramVendor = params.get('vendor');
      const paramMaterial = params.get('material');

      if (paramPo) {
        const newPO = {
          poNumber: paramPo,
          vendor: paramVendor || '',
          material: paramMaterial || '',
          qty: 0,
          unit: 'Units'
        };
        setAvailablePoOptions(prev => {
          if (prev.some(p => p.poNumber === paramPo)) return prev;
          return [newPO, ...prev];
        });

        setForm(f => ({
          ...f,
          poNumber: paramPo,
          vendor: paramVendor || f.vendor
        }));
        setShowModal(true);
        // Clean URL query string so page refresh doesn't reopen modal
        window.history.replaceState({}, '', window.location.pathname);
      }
    }
  }, []);

  const handleSubmit = async () => {
    const selectedPO = availablePoOptions.find(p => p.poNumber === form.poNumber) || {
      poNumber: form.poNumber,
      vendor: form.vendor,
      material: '',
      qty: 0,
      unit: 'Units'
    };
    setShowModal(false);

    try {
      // Find PO from DB
      const poRes = await authFetch('/api/procurement/orders');
      const poJson = await poRes.json();
      const poList = Array.isArray(poJson) ? poJson : (poJson?.data || []);
      const dbPO = poList.find((p: any) => p.poNumber === form.poNumber);

      if (dbPO?.id) {
        await authFetch('/api/procurement/receipts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            purchaseOrderId: dbPO.id,
            receivedDate: new Date(form.receivedDate).toISOString(),
            items: [{
              description: selectedPO.material,
              orderedQty: selectedPO.qty,
              receivedQty: Number(form.receivedQty),
              unit: selectedPO.unit,
            }],
            notes: form.notes || `Received by ${form.receivedBy}`
          })
        });
        fetchDbPOs();
      }
    } catch (err) {
      console.error('Failed to save GRN to database:', err);
    }

    setForm({ poNumber: availablePoOptions[0]?.poNumber || '', vendor: availablePoOptions[0]?.vendor || '', receivedDate: new Date().toISOString().slice(0, 10), receivedBy: '', receivedQty: '', notes: '' });
  };

  const updateStatus = async (id: string, status: GRN['status']) => {
    setGrns(prev => prev.map(g => g.id === id ? { ...g, status } : g));
    if (viewGrn?.id === id) setViewGrn(prev => prev ? { ...prev, status } : null);

    try {
      await authFetch('/api/procurement/receipts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status })
      });
      fetchDbPOs();
    } catch (err) {
      console.error('Failed to update GRN status in DB:', err);
    }
  };

  const statusConfig = {
    PENDING: { label: 'Pending', class: 'bg-amber-500/10 text-amber-600 border-amber-500/20' },
    INSPECTED: { label: 'Inspected', class: 'bg-blue-500/10 text-blue-600 border-blue-500/20' },
    ACCEPTED: { label: 'Accepted', class: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' },
    REJECTED: { label: 'Rejected', class: 'bg-red-500/10 text-red-600 border-red-500/20' },
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Goods Receipt Note (GRN)"
        description="Log material arrivals from vendors, inspect received goods, and update stock accordingly."
        actions={
          <div className="flex items-center gap-2">
            <button 
              onClick={fetchDbPOs}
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
              <span>Log Receipt</span>
            </button>
          </div>
        }
      />

      {/* GRN Table */}
      <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
        <table className="w-full text-xs">
          <thead className="border-b border-border bg-secondary/30">
            <tr>
              {['GRN No.', 'PO No.', 'Vendor', 'Received Date', 'Items', 'Status', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left font-black text-muted-foreground uppercase tracking-wide text-[10px]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {grns.map(grn => (
              <tr key={grn.id} className="hover:bg-secondary/20 transition-colors">
                <td className="px-4 py-3 font-bold text-foreground">{grn.grnNumber}</td>
                <td className="px-4 py-3 text-muted-foreground">{grn.poNumber}</td>
                <td className="px-4 py-3 text-foreground font-semibold">{grn.vendor}</td>
                <td className="px-4 py-3 text-muted-foreground">{grn.receivedDate}</td>
                <td className="px-4 py-3 text-foreground">
                  {grn.items.map(it => (
                    <div key={it.description}>
                      <span>{it.description}</span>
                      <span className={cn('ml-1.5 font-bold', it.receivedQty < it.orderedQty ? 'text-amber-500' : 'text-emerald-600')}>
                        {it.receivedQty}/{it.orderedQty} {it.unit}
                      </span>
                    </div>
                  ))}
                </td>
                <td className="px-4 py-3">
                  <span className={cn('text-[9px] font-black px-2 py-0.5 rounded border uppercase', statusConfig[grn.status].class)}>
                    {statusConfig[grn.status].label}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => handleOpenEditGrn(grn)} className="p-1.5 rounded border border-border hover:bg-secondary text-muted-foreground hover:text-foreground transition-all cursor-pointer" title="Edit GRN">
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => setViewGrn(grn)} className="p-1.5 rounded border border-border hover:bg-secondary text-muted-foreground hover:text-foreground transition-all cursor-pointer" title="View">
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    {grn.status === 'PENDING' && (
                      <>
                        <button onClick={() => updateStatus(grn.id, 'ACCEPTED')} className="p-1.5 rounded border border-emerald-500/30 hover:bg-emerald-50 text-emerald-600 transition-all cursor-pointer" title="Accept">
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => updateStatus(grn.id, 'REJECTED')} className="p-1.5 rounded border border-red-500/30 hover:bg-red-50 text-red-600 transition-all cursor-pointer" title="Reject">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                    {grn.status === 'INSPECTED' && (
                      <button onClick={() => updateStatus(grn.id, 'ACCEPTED')} className="px-2 py-1 rounded border border-emerald-500/30 bg-emerald-50 text-emerald-700 text-[10px] font-bold transition-all cursor-pointer">
                        Accept
                      </button>
                    )}
                    {grn.status === 'ACCEPTED' && (
                      <button 
                        onClick={() => router.push(`/${slug}/procurement/three-way-match`)} 
                        className="px-2 py-1 rounded bg-[#0F4C81] text-white hover:bg-[#0C3B65] text-[10px] font-bold transition-all flex items-center gap-1 cursor-pointer"
                        title="Proceed to 3-Way Matching"
                      >
                        <ShieldCheck className="h-3 w-3" />
                        <span>3-Way Match →</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {grns.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground font-semibold">
                  No goods receipts found. Log a receipt against an existing purchase order.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Log Receipt Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg mx-4 p-6 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black flex items-center gap-2"><PackageCheck className="h-4 w-4 text-[#0F4C81]" /> Log Goods Receipt</h3>
              <button onClick={() => setShowModal(false)} className="p-1 rounded hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground uppercase tracking-wide text-[10px]">Select Purchase Order</label>
                <select
                  value={form.poNumber}
                  onChange={e => {
                    const po = availablePoOptions.find(p => p.poNumber === e.target.value);
                    setForm(f => ({ ...f, poNumber: e.target.value, vendor: po?.vendor || '' }));
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]"
                >
                  {availablePoOptions.map(p => <option key={p.poNumber} value={p.poNumber}>{p.poNumber} — {p.vendor} ({p.material})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wide text-[10px]">Received Date</label>
                  <input type="date" value={form.receivedDate} onChange={e => setForm(f => ({ ...f, receivedDate: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]" />
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wide text-[10px]">Received Qty</label>
                  <input type="number" value={form.receivedQty} onChange={e => setForm(f => ({ ...f, receivedQty: e.target.value }))} placeholder="e.g. 85"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]" />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground uppercase tracking-wide text-[10px]">Received By</label>
                <input value={form.receivedBy} onChange={e => setForm(f => ({ ...f, receivedBy: e.target.value }))} placeholder="Store Manager name"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]" />
              </div>
              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground uppercase tracking-wide text-[10px]">Notes / Observations</label>
                <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} placeholder="Any discrepancies, damage, short delivery..."
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81] resize-none" />
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={() => setShowModal(false)} className="flex-1 py-2 rounded-lg border border-border text-xs font-bold text-muted-foreground hover:bg-secondary transition-all cursor-pointer">Cancel</button>
              <button onClick={handleSubmit} disabled={!form.receivedBy || !form.receivedQty}
                className="flex-1 py-2 rounded-lg bg-[#0F4C81] text-white text-xs font-bold hover:bg-[#0C3B65] disabled:opacity-40 transition-all cursor-pointer">
                Log Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View GRN Modal */}
      {viewGrn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg mx-4 p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black">{viewGrn.grnNumber}</h3>
              <button onClick={() => setViewGrn(null)} className="p-1 rounded hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <div className="text-xs space-y-2 border border-border rounded-xl p-4 bg-secondary/10">
              <div className="grid grid-cols-2 gap-2">
                <div><span className="text-muted-foreground font-bold">PO No.:</span> <span className="text-foreground font-bold">{viewGrn.poNumber}</span></div>
                <div><span className="text-muted-foreground font-bold">Vendor:</span> <span className="text-foreground">{viewGrn.vendor}</span></div>
                <div><span className="text-muted-foreground font-bold">Received Date:</span> <span className="text-foreground">{viewGrn.receivedDate}</span></div>
                <div><span className="text-muted-foreground font-bold">Received By:</span> <span className="text-foreground">{viewGrn.receivedBy}</span></div>
              </div>
              <div className="border-t border-border pt-2 space-y-1">
                {viewGrn.items.map(it => (
                  <div key={it.description} className="flex items-center justify-between">
                    <span className="text-foreground font-bold">{it.description}</span>
                    <span className={cn('font-bold', it.receivedQty < it.orderedQty ? 'text-amber-500' : 'text-emerald-600')}>
                      {it.receivedQty} / {it.orderedQty} {it.unit}
                    </span>
                  </div>
                ))}
              </div>
              {viewGrn.notes && <p className="text-muted-foreground italic border-t border-border pt-2">{viewGrn.notes}</p>}
            </div>
            {viewGrn.status === 'PENDING' && (
              <div className="flex gap-2">
                <button onClick={() => { updateStatus(viewGrn.id, 'ACCEPTED'); setViewGrn(null); }}
                  className="flex-1 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-all flex items-center justify-center gap-1.5 cursor-pointer">
                  <Check className="h-3.5 w-3.5" /> Accept GRN
                </button>
                <button onClick={() => { updateStatus(viewGrn.id, 'REJECTED'); setViewGrn(null); }}
                  className="flex-1 py-2 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition-all flex items-center justify-center gap-1.5 cursor-pointer">
                  <X className="h-3.5 w-3.5" /> Reject GRN
                </button>
              </div>
            )}
            {viewGrn.status === 'ACCEPTED' && (
              <button 
                onClick={() => { setViewGrn(null); router.push(`/${slug}/procurement/three-way-match`); }}
                className="w-full py-2 rounded-lg bg-[#0F4C81] text-white text-xs font-bold hover:bg-[#0C3B65] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
              </button>
            )}
          </div>
        </div>
      )}
      {/* Edit GRN Modal */}
      {editGrnModalOpen && editingGrn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-2">
                <Pencil className="h-4 w-4 text-[#0F4C81]" />
                Edit Goods Receipt Note ({editingGrn.grnNumber})
              </h3>
              <button onClick={() => setEditGrnModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>

            <form onSubmit={handleSaveEditGrn} className="p-5 space-y-4 text-left">
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">PO Number</label>
                  <input type="text" value={editingGrn.poNumber} disabled className="w-full px-3 py-2 mt-1.5 rounded-md border border-border bg-secondary/30 text-muted-foreground" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Vendor</label>
                  <input type="text" value={editingGrn.vendor} disabled className="w-full px-3 py-2 mt-1.5 rounded-md border border-border bg-secondary/30 text-muted-foreground" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Received Date</label>
                  <input 
                    type="date" 
                    value={editGrnForm.receivedDate} 
                    onChange={e => setEditGrnForm(f => ({ ...f, receivedDate: e.target.value }))} 
                    required 
                    className="w-full px-3 py-2 mt-1.5 rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Received Quantity</label>
                  <input 
                    type="number" 
                    value={editGrnForm.receivedQty} 
                    onChange={e => setEditGrnForm(f => ({ ...f, receivedQty: Number(e.target.value) }))} 
                    required 
                    className="w-full px-3 py-2 mt-1.5 rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Received By (Inspector)</label>
                  <input 
                    type="text" 
                    value={editGrnForm.receivedBy} 
                    onChange={e => setEditGrnForm(f => ({ ...f, receivedBy: e.target.value }))} 
                    required 
                    className="w-full px-3 py-2 mt-1.5 rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Inspection Status</label>
                  <select 
                    value={editGrnForm.status} 
                    onChange={e => setEditGrnForm(f => ({ ...f, status: e.target.value as any }))}
                    className="w-full px-3 py-2 mt-1.5 rounded-md border border-border bg-background focus:outline-none"
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="INSPECTED">INSPECTED</option>
                    <option value="ACCEPTED">ACCEPTED</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </div>
              </div>

              <div className="text-xs space-y-1">
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Inspection Notes</label>
                <textarea 
                  value={editGrnForm.notes} 
                  onChange={e => setEditGrnForm(f => ({ ...f, notes: e.target.value }))} 
                  rows={3} 
                  className="w-full px-3 py-2 rounded-md border border-border bg-background focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setEditGrnModalOpen(false)} 
                  className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-[#FFFFFF] hover:bg-[#0C3B65] font-bold cursor-pointer shadow-md"
                >
                  Update GRN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
