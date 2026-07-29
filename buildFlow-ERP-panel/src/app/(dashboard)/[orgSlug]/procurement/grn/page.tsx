'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { PackageCheck, Plus, ChevronDown, X, Check, Clock, Eye } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils';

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

const initialGRNs: GRN[] = [
  {
    id: '1',
    grnNumber: 'GRN-20260725-001',
    poNumber: 'PO-20260722-003',
    vendor: 'Vanguard Timber Mills',
    receivedDate: '2026-07-25',
    receivedBy: 'Store Manager - Dave',
    items: [{ description: 'Formwork Plywood 18mm', orderedQty: 200, receivedQty: 200, unit: 'Sheets' }],
    notes: 'All items received in good condition.',
    status: 'ACCEPTED',
  },
  {
    id: '2',
    grnNumber: 'GRN-20260728-002',
    poNumber: 'PO-20260728-001',
    vendor: 'Apex Concrete Ltd',
    receivedDate: '2026-07-28',
    receivedBy: 'Store Manager - Mike',
    items: [{ description: 'Ready-mix Concrete G40', orderedQty: 30, receivedQty: 28, unit: 'Cu.m' }],
    notes: '2 cu.m short delivery. Vendor informed.',
    status: 'PENDING',
  },
];

const poOptions = [
  { poNumber: 'PO-20260728-002', vendor: 'Sydney Steel Supplies', material: 'Rebar 16mm', qty: 85, unit: 'Tons' },
];

export default function GRNPage() {
  const [grns, setGrns] = useState<GRN[]>(initialGRNs);
  const [showModal, setShowModal] = useState(false);
  const [viewGrn, setViewGrn] = useState<GRN | null>(null);
  const [form, setForm] = useState({
    poNumber: poOptions[0].poNumber,
    vendor: poOptions[0].vendor,
    receivedDate: new Date().toISOString().slice(0, 10),
    receivedBy: '',
    receivedQty: '',
    notes: '',
  });

  const [availablePoOptions, setAvailablePoOptions] = useState(poOptions);

  const fetchDbPOs = async () => {
    try {
      const [poRes, recRes] = await Promise.all([
        fetch('/api/procurement/orders'),
        fetch('/api/procurement/receipts')
      ]);

      if (poRes.ok) {
        const json = await poRes.json();
        const list = Array.isArray(json) ? json : (json?.data || []);
        if (list.length > 0) {
          const dbMapped = list.map((po: any) => ({
            poNumber: po.poNumber || `PO-${po.id.slice(0, 6)}`,
            vendor: po.vendor?.name || 'Apex Concrete Ltd',
            material: po.notes || 'Construction Materials',
            qty: 100,
            unit: 'Units'
          }));
          setAvailablePoOptions(prev => {
            const nos = new Set(prev.map(p => p.poNumber));
            return [...prev, ...dbMapped.filter((m: any) => !nos.has(m.poNumber))];
          });
        }
      }

      if (recRes.ok) {
        const json = await recRes.json();
        const list = Array.isArray(json) ? json : (json?.data || []);
        if (list.length > 0) {
          const mapped: GRN[] = list.map((r: any) => ({
            id: r.id,
            grnNumber: r.grnNumber || `GRN-${r.id.slice(0, 6)}`,
            poNumber: r.purchaseOrder?.poNumber || 'PO-20260728-001',
            vendor: r.purchaseOrder?.vendor?.name || 'Apex Concrete Ltd',
            receivedDate: r.receivedDate ? new Date(r.receivedDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
            receivedBy: r.notes ? r.notes.replace('Received by ', '') : 'Store Inspector',
            items: Array.isArray(r.items) && r.items.length > 0 ? r.items : [{ description: r.purchaseOrder?.notes || 'Construction Materials', orderedQty: 100, receivedQty: 100, unit: 'Units' }],
            notes: r.notes || '',
            status: r.status || 'PENDING',
          }));
          setGrns(prev => {
            const ids = new Set(mapped.map(m => m.id));
            return [...mapped, ...prev.filter(g => !ids.has(g.id))];
          });
        }
      }
    } catch (err) {
      console.error('Failed to load DB procurement data:', err);
    }
  };

  React.useEffect(() => {
    fetchDbPOs();
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const paramPo = params.get('po');
      const paramVendor = params.get('vendor');
      const paramMaterial = params.get('material');

      if (paramPo) {
        const newPO = {
          poNumber: paramPo,
          vendor: paramVendor || 'Apex Concrete Ltd',
          material: paramMaterial || 'Construction Materials',
          qty: 100,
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
      material: 'General Construction Material',
      qty: 100,
      unit: 'Units'
    };
    const newGRN: GRN = {
      id: String(Date.now()),
      grnNumber: `GRN-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(grns.length + 1).padStart(3, '0')}`,
      poNumber: form.poNumber,
      vendor: form.vendor,
      receivedDate: form.receivedDate,
      receivedBy: form.receivedBy,
      items: [{
        description: selectedPO.material,
        orderedQty: selectedPO.qty,
        receivedQty: Number(form.receivedQty),
        unit: selectedPO.unit,
      }],
      notes: form.notes,
      status: 'PENDING',
    };
    setGrns(prev => [newGRN, ...prev]);
    setShowModal(false);

    try {
      // Find PO from DB
      const poRes = await fetch('/api/procurement/orders');
      const poJson = await poRes.json();
      const poList = Array.isArray(poJson) ? poJson : (poJson?.data || []);
      const dbPO = poList.find((p: any) => p.poNumber === form.poNumber) || poList[0];

      if (dbPO?.id) {
        await fetch('/api/procurement/receipts', {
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

    setForm({ poNumber: poOptions[0].poNumber, vendor: poOptions[0].vendor, receivedDate: new Date().toISOString().slice(0, 10), receivedBy: '', receivedQty: '', notes: '' });
  };

  const updateStatus = async (id: string, status: GRN['status']) => {
    setGrns(prev => prev.map(g => g.id === id ? { ...g, status } : g));
    if (viewGrn?.id === id) setViewGrn(prev => prev ? { ...prev, status } : null);

    try {
      await fetch('/api/procurement/receipts', {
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
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow"
          >
            <Plus className="h-3.5 w-3.5" />
            Log Receipt
          </button>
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
                <td className="px-4 py-3 text-foreground">{grn.vendor}</td>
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
                    <button onClick={() => setViewGrn(grn)} className="p-1.5 rounded border border-border hover:bg-secondary text-muted-foreground hover:text-foreground transition-all" title="View">
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    {grn.status === 'PENDING' && (
                      <>
                        <button onClick={() => updateStatus(grn.id, 'ACCEPTED')} className="p-1.5 rounded border border-emerald-500/30 hover:bg-emerald-50 text-emerald-600 transition-all" title="Accept">
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => updateStatus(grn.id, 'REJECTED')} className="p-1.5 rounded border border-red-500/30 hover:bg-red-50 text-red-600 transition-all" title="Reject">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                    {grn.status === 'INSPECTED' && (
                      <button onClick={() => updateStatus(grn.id, 'ACCEPTED')} className="px-2 py-1 rounded border border-emerald-500/30 bg-emerald-50 text-emerald-700 text-[10px] font-bold transition-all">
                        Accept
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Log Receipt Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg mx-4 p-6 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black flex items-center gap-2"><PackageCheck className="h-4 w-4 text-[#0F4C81]" /> Log Goods Receipt</h3>
              <button onClick={() => setShowModal(false)} className="p-1 rounded hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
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
                  {availablePoOptions.map(p => <option key={p.poNumber} value={p.poNumber}>{p.poNumber} — {p.material}</option>)}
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
              <button onClick={() => setShowModal(false)} className="flex-1 py-2 rounded-lg border border-border text-xs font-bold text-muted-foreground hover:bg-secondary transition-all">Cancel</button>
              <button onClick={handleSubmit} disabled={!form.receivedBy || !form.receivedQty}
                className="flex-1 py-2 rounded-lg bg-[#0F4C81] text-white text-xs font-bold hover:bg-[#0C3B65] disabled:opacity-40 transition-all">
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
              <button onClick={() => setViewGrn(null)} className="p-1 rounded hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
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
                  className="flex-1 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-all flex items-center justify-center gap-1.5">
                  <Check className="h-3.5 w-3.5" /> Accept GRN
                </button>
                <button onClick={() => { updateStatus(viewGrn.id, 'REJECTED'); setViewGrn(null); }}
                  className="flex-1 py-2 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition-all flex items-center justify-center gap-1.5">
                  <X className="h-3.5 w-3.5" /> Reject GRN
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
