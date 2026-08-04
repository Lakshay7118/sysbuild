'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { authFetch } from '@/lib/auth-fetch';
import {
  FileText, Plus, CheckCircle2, Award, ShoppingCart, Calendar, Building, X, ChevronRight, RefreshCw
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface SupplierQuote {
  id: string;
  rfqNumber: string;
  materialName: string;
  quantity: number;
  unit: string;
  project: string;
  quotes: {
    vendorName: string;
    unitRate: number;
    totalAmount: number;
    deliveryDays: number;
    validUntil: string;
    rank: 'L1' | 'L2' | 'L3';
    isWinner?: boolean;
  }[];
  status: 'OPEN' | 'AWARDED';
}

export default function SupplierQuotationsPage() {
  const [rfqs, setRfqs] = useState<SupplierQuote[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [vendorOptions, setVendorOptions] = useState<string[]>([]);

  const [form, setForm] = useState({
    materialName: '',
    quantity: '',
    unit: '',
    project: '',
    vendor1: '',
    rate1: '',
    vendor2: '',
    rate2: '',
    vendor3: '',
    rate3: '',
  });

  const fetchVendorsFromDb = async () => {
    try {
      setIsLoading(true);
      const res = await authFetch('/api/procurement/vendors');
      if (res.ok) {
        const json = await res.json();
        const list = Array.isArray(json) ? json : (json?.data || []);
        const names: string[] = list.map((v: any) => v.name).filter(Boolean);
        setVendorOptions(names);
        if (names.length > 0) {
          if (names.length >= 1) setForm(f => ({ ...f, vendor1: names[0] }));
          if (names.length >= 2) setForm(f => ({ ...f, vendor2: names[1] }));
          if (names.length >= 3) setForm(f => ({ ...f, vendor3: names[2] }));
        }
      }
    } catch (err) {
      console.error('Failed to fetch vendors for quotations:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchRfqsFromDb = async () => {
    try {
      setIsLoading(true);
      const res = await authFetch('/api/procurement/supplier-quotes');
      if (!res.ok) return;

      const json = await res.json();
      const list = Array.isArray(json) ? json : (json?.data || []);
      const mapped: SupplierQuote[] = list.map((rfq: any) => ({
        id: rfq.id,
        rfqNumber: rfq.rfqNumber || '',
        materialName: rfq.materialName || '',
        quantity: Number(rfq.quantity) || 0,
        unit: rfq.unit || '',
        project: rfq.project || '',
        quotes: Array.isArray(rfq.quotes) ? rfq.quotes : [],
        status: rfq.status || 'OPEN',
      }));
      setRfqs(mapped);
    } catch (err) {
      console.error('Failed to fetch supplier quote comparisons:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVendorsFromDb();
    fetchRfqsFromDb();
  }, []);

  const saveRfqsToStorage = (updated: SupplierQuote[]) => {
    setRfqs(updated);
  };

  const handleAwardQuote = async (rfqId: string, vendorName: string) => {
    const updated = rfqs.map(rfq => {
      if (rfq.id !== rfqId) return rfq;
      return {
        ...rfq,
        status: 'AWARDED' as const,
        quotes: rfq.quotes.map(q => ({
          ...q,
          isWinner: q.vendorName === vendorName
        }))
      };
    });
    saveRfqsToStorage(updated);

    try {
      await authFetch(`/api/procurement/supplier-quotes/${rfqId}/award`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vendorName }),
      });
      fetchRfqsFromDb();
    } catch (err) {
      console.error('Failed to award supplier quote:', err);
    }
  };

  const handleCreateRfq = async () => {
    const qty = Number(form.quantity) || 1;
    const r1 = Number(form.rate1) || 0;
    const r2 = Number(form.rate2) || 0;
    const r3 = Number(form.rate3) || 0;

    const validUntil = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    const rawQuotes = [
      { vendorName: form.vendor1, unitRate: r1, totalAmount: r1 * qty, deliveryDays: 0, validUntil },
      { vendorName: form.vendor2, unitRate: r2, totalAmount: r2 * qty, deliveryDays: 0, validUntil },
      { vendorName: form.vendor3, unitRate: r3, totalAmount: r3 * qty, deliveryDays: 0, validUntil },
    ].filter(q => q.vendorName && q.unitRate > 0).sort((a, b) => a.unitRate - b.unitRate);

    const ranks: ('L1' | 'L2' | 'L3')[] = ['L1', 'L2', 'L3'];
    const sortedQuotes = rawQuotes.map((q, idx) => ({ ...q, rank: ranks[idx] }));

    const newRfq: SupplierQuote = {
      id: String(Date.now()),
      rfqNumber: `RFQ-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(rfqs.length + 1).padStart(3, '0')}`,
      materialName: form.materialName,
      quantity: qty,
      unit: form.unit,
      project: form.project,
      status: 'OPEN',
      quotes: sortedQuotes,
    };

    const updated = [newRfq, ...rfqs];
    saveRfqsToStorage(updated);
    setShowModal(false);

    try {
      await authFetch('/api/procurement/supplier-quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          materialName: form.materialName,
          quantity: qty,
          unit: form.unit,
          project: form.project,
          quotes: sortedQuotes,
        }),
      });
      fetchRfqsFromDb();
    } catch (err) {
      console.error('Failed to save supplier quote comparison:', err);
    }
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Supplier Quotation Comparison (L1 / L2 / L3)"
        description="Compare prices, delivery timelines, and payment terms from multiple vendors fetched from database before issuing formal Purchase Orders."
        actions={
          <div className="flex items-center gap-2">
            <button 
              onClick={fetchVendorsFromDb}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition-all shadow-xs cursor-pointer"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
              <span>Sync DB</span>
            </button>
            <button
              onClick={() => { fetchVendorsFromDb(); setShowModal(true); }}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Quote Comparison</span>
            </button>
          </div>
        }
      />

      {/* RFQ Comparison Cards */}
      <div className="space-y-6">
        {rfqs.map(rfq => (
          <div key={rfq.id} className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-4">
            {/* Card Header */}
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-black text-sm text-foreground">{rfq.materialName}</span>
                  <span className="text-[10px] font-bold text-muted-foreground bg-secondary px-2 py-0.5 rounded border border-border">
                    {rfq.rfqNumber}
                  </span>
                  <span className={cn(
                    'text-[9px] font-black px-2 py-0.5 rounded border uppercase',
                    rfq.status === 'AWARDED' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                  )}>
                    {rfq.status}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Required Qty: <strong className="text-foreground">{rfq.quantity} {rfq.unit}</strong> · Project: <strong className="text-foreground">{rfq.project}</strong>
                </p>
              </div>
            </div>

            {/* 3-Vendor Comparison Table */}
            <div className="grid gap-3 sm:grid-cols-3">
              {rfq.quotes.map(q => (
                <div
                  key={q.vendorName}
                  className={cn(
                    'p-4 rounded-xl border transition-all relative flex flex-col justify-between space-y-3',
                    q.isWinner ? 'border-emerald-500 bg-emerald-500/5 shadow-md' :
                    q.rank === 'L1' ? 'border-emerald-500/40 bg-card hover:border-emerald-500' : 'border-border bg-card'
                  )}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className={cn(
                        'text-[10px] font-black px-2 py-0.5 rounded border uppercase',
                        q.rank === 'L1' ? 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30' :
                        q.rank === 'L2' ? 'bg-slate-300/30 text-slate-600 border-slate-300' :
                        'bg-orange-300/20 text-orange-700 border-orange-300/30'
                      )}>
                        {q.rank} — Lowest
                      </span>
                      {q.isWinner && (
                        <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1">
                          <Award className="h-3.5 w-3.5 text-emerald-600" /> Awarded
                        </span>
                      )}
                    </div>
                    <div>
                      <h5 className="font-bold text-xs text-foreground">{q.vendorName}</h5>
                      <p className="text-lg font-black text-foreground mt-1">{formatCurrency(q.totalAmount)}</p>
                      <p className="text-[10px] text-muted-foreground">{formatCurrency(q.unitRate)} / {rfq.unit}</p>
                    </div>
                    <div className="text-[11px] text-muted-foreground space-y-0.5 pt-1 border-t border-border/60">
                      <div>Delivery: <span className="font-semibold text-foreground">{q.deliveryDays} Days</span></div>
                      <div>Valid Until: <span className="font-semibold text-foreground">{q.validUntil}</span></div>
                    </div>
                  </div>

                  {rfq.status === 'OPEN' && (
                    <button
                      onClick={() => handleAwardQuote(rfq.id, q.vendorName)}
                      className={cn(
                        'w-full py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer',
                        q.rank === 'L1' ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs' : 'border border-border hover:bg-secondary text-muted-foreground hover:text-foreground'
                      )}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Award PO to {q.rank}
                    </button>
                  )}
                  {q.isWinner && (
                    <a
                      href={`./purchase-orders?vendor=${encodeURIComponent(q.vendorName)}&material=${encodeURIComponent(rfq.materialName)}&cost=${q.totalAmount}`}
                      className="w-full py-2 rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" /> Create PO Now →
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
        {rfqs.length === 0 && (
          <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-xs font-semibold text-muted-foreground">
            No quotation comparisons found. Add vendor quotes manually after receiving supplier rates.
          </div>
        )}
      </div>

      {/* Add Quote Comparison Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg mx-4 p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black flex items-center gap-2"><FileText className="h-4 w-4 text-[#0F4C81]" /> Add Vendor Quotes for Comparison</h3>
              <button onClick={() => setShowModal(false)} className="p-1 rounded hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase text-[10px]">Material Description</label>
                <input value={form.materialName} onChange={e => setForm(f => ({ ...f, materialName: e.target.value }))} placeholder="e.g. Structural Steel Columns" className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Quantity & Unit</label>
                  <div className="flex gap-2">
                    <input type="number" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} className="w-2/3 px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
                    <input value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} className="w-1/3 px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Project Workspace</label>
                  <input value={form.project} onChange={e => setForm(f => ({ ...f, project: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
                </div>
              </div>

              {/* Vendor rates with Live DB Vendor Selection Dropdowns */}
              <div className="space-y-2.5 border-t border-border pt-3">
                <p className="font-bold text-foreground flex items-center justify-between">
                  <span>Quotes Received from 3 Vendors (DB Synced):</span>
                  <span className="text-[9px] text-muted-foreground font-normal">{vendorOptions.length} Vendors Available</span>
                </p>

                {/* Vendor 1 */}
                <div className="grid grid-cols-2 gap-2">
                  <select 
                    value={form.vendor1} 
                    onChange={e => setForm(f => ({ ...f, vendor1: e.target.value }))} 
                    className="px-2.5 py-1.5 rounded border border-border text-xs bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-[#0F4C81]"
                  >
                    <option value="">Select vendor</option>
                    {vendorOptions.map(v => (
                      <option key={`v1_${v}`} value={v}>{v}</option>
                    ))}
                  </select>
                  <input type="number" value={form.rate1} onChange={e => setForm(f => ({ ...f, rate1: e.target.value }))} placeholder="Unit Rate (INR)" className="px-2.5 py-1.5 rounded border border-border text-xs bg-background text-foreground focus:outline-none" />
                </div>

                {/* Vendor 2 */}
                <div className="grid grid-cols-2 gap-2">
                  <select 
                    value={form.vendor2} 
                    onChange={e => setForm(f => ({ ...f, vendor2: e.target.value }))} 
                    className="px-2.5 py-1.5 rounded border border-border text-xs bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-[#0F4C81]"
                  >
                    <option value="">Select vendor</option>
                    {vendorOptions.map(v => (
                      <option key={`v2_${v}`} value={v}>{v}</option>
                    ))}
                  </select>
                  <input type="number" value={form.rate2} onChange={e => setForm(f => ({ ...f, rate2: e.target.value }))} placeholder="Unit Rate (INR)" className="px-2.5 py-1.5 rounded border border-border text-xs bg-background text-foreground focus:outline-none" />
                </div>

                {/* Vendor 3 */}
                <div className="grid grid-cols-2 gap-2">
                  <select 
                    value={form.vendor3} 
                    onChange={e => setForm(f => ({ ...f, vendor3: e.target.value }))} 
                    className="px-2.5 py-1.5 rounded border border-border text-xs bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-[#0F4C81]"
                  >
                    <option value="">Select vendor</option>
                    {vendorOptions.map(v => (
                      <option key={`v3_${v}`} value={v}>{v}</option>
                    ))}
                  </select>
                  <input type="number" value={form.rate3} onChange={e => setForm(f => ({ ...f, rate3: e.target.value }))} placeholder="Unit Rate (INR)" className="px-2.5 py-1.5 rounded border border-border text-xs bg-background text-foreground focus:outline-none" />
                </div>
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setShowModal(false)} className="flex-1 py-2 rounded-lg border border-border text-xs font-bold text-muted-foreground hover:bg-secondary cursor-pointer">Cancel</button>
              <button onClick={handleCreateRfq} disabled={!form.materialName || !form.vendor1 || !form.rate1} className="flex-1 py-2 rounded-lg bg-[#0F4C81] text-white text-xs font-bold hover:bg-[#0C3B65] disabled:opacity-40 cursor-pointer">Auto-Rank L1/L2/L3</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
