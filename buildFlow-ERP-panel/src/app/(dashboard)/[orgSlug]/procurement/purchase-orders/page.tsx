'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Plus, Check, X, FileText, Download, Calendar, Truck, ShieldCheck, Mail, ReceiptCheck, Building
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface PurchaseOrder {
  id: string;
  poNumber: string;
  vendorName: string;
  material: string;
  cost: number;
  deliveryDate: string;
  status: 'SENT' | 'SHIPPED' | 'DELIVERED';
  invoiceMatched: boolean;
}

export default function PurchaseOrdersPage() {
  const [orders, setOrders] = useState<PurchaseOrder[]>([
    { id: '1', poNumber: 'PO-2026-102', vendorName: 'Apex Concrete Ltd', material: 'Concrete Slab Mix Grade 40', cost: 27000, deliveryDate: '2026-07-20', status: 'SHIPPED', invoiceMatched: true },
    { id: '2', poNumber: 'PO-2026-103', vendorName: 'Sydney Steel Supplies', material: 'Reinforced Rebar 16mm', cost: 102000, deliveryDate: '2026-07-28', status: 'SENT', invoiceMatched: false },
    { id: '3', poNumber: 'PO-2026-106', vendorName: 'Apex Concrete Ltd', material: 'm30', cost: 15000, deliveryDate: '2026-07-25', status: 'SENT', invoiceMatched: false }
  ]);

  const [vendorOptions, setVendorOptions] = useState<string[]>([
    'Apex Concrete Ltd',
    'Sydney Steel Supplies',
    'Vanguard Timber Mills'
  ]);

  const [modalOpen, setModalOpen] = useState(false);
  const [vendorModalOpen, setVendorModalOpen] = useState(false);
  
  // PO Builder inputs
  const [vendorName, setVendorName] = useState('Apex Concrete Ltd');
  const [material, setMaterial] = useState('');
  const [cost, setCost] = useState(15000);
  const [deliveryDate, setDeliveryDate] = useState('2026-07-25');
  const [invoiceMatched, setInvoiceMatched] = useState(false);

  // New Vendor inputs
  const [newVendorName, setNewVendorName] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const newPO: PurchaseOrder = {
      id: `po_${Date.now()}`,
      poNumber: `PO-2026-${100 + orders.length + 4}`,
      vendorName,
      material: material || 'General Construction Materials',
      cost: Number(cost),
      deliveryDate,
      status: 'SENT',
      invoiceMatched
    };
    setOrders([newPO, ...orders]);
    setModalOpen(false);
  };

  const handleQuickAddVendor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVendorName.trim()) return;

    const trimmed = newVendorName.trim();
    if (!vendorOptions.includes(trimmed)) {
      setVendorOptions([...vendorOptions, trimmed]);
    }
    setVendorName(trimmed);
    setVendorModalOpen(false);
    setNewVendorName('');
  };

  const toggleInvoiceMatch = (id: string) => {
    setOrders(prev => prev.map(po => po.id === id ? { ...po, invoiceMatched: !po.invoiceMatched } : po));
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Purchase Orders (PO) Dashboard"
        description="Draft purchase orders, match billing invoices, and track vendor freight deliveries."
        actions={
          <button 
            onClick={() => { setMaterial(''); setCost(15000); setModalOpen(true); }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Create PO</span>
          </button>
        }
      />

      {/* Grid listing */}
      <div className="grid gap-6 md:grid-cols-2">
        {orders.map((po) => (
          <div key={po.id} className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col space-y-4 hover:border-primary/20 transition-all text-left">
            <div className="flex items-start justify-between border-b border-border pb-3">
              <div className="space-y-1">
                <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wider">{po.vendorName}</h4>
                <span className="text-[10px] text-muted-foreground block font-bold">PO Code: {po.poNumber}</span>
              </div>
              <span className={cn(
                "text-[8px] font-black px-1.5 py-0.5 rounded border uppercase",
                po.status === 'DELIVERED' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' :
                po.status === 'SHIPPED' ? 'bg-amber-500/10 text-amber-600 border-amber-500/20' :
                'bg-blue-500/10 text-blue-600 border-blue-500/20'
              )}>{po.status}</span>
            </div>

            <div className="text-xs space-y-2.5 text-muted-foreground flex-1">
              <div className="flex justify-between">
                <span>Material Order:</span>
                <span className="font-bold text-foreground truncate max-w-[200px]">{po.material}</span>
              </div>
              <div className="flex justify-between">
                <span>PO Total Cost (with Tax):</span>
                <span className="font-black text-foreground">{formatCurrency(po.cost)}</span>
              </div>
              <div className="flex justify-between">
                <span>Estimated Delivery:</span>
                <span className="font-semibold text-foreground flex items-center gap-1"><Truck className="h-3.5 w-3.5" /> {po.deliveryDate}</span>
              </div>
              <div className="flex justify-between items-center border-t border-border/80 pt-2.5">
                <span>Invoice status:</span>
                <div className="flex items-center gap-2">
                  <span className={cn(
                    "text-[9px] font-bold px-2 py-0.5 rounded border uppercase",
                    po.invoiceMatched ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20':'bg-red-500/10 text-red-600 border-red-500/20'
                  )}>{po.invoiceMatched ? 'MATCHED & CHECKED':'NO INVOICE MATCHED'}</span>
                  
                  <button 
                    onClick={() => toggleInvoiceMatch(po.id)}
                    className="text-[10px] font-bold px-2 py-0.5 rounded border border-border bg-secondary/50 hover:bg-secondary text-foreground cursor-pointer transition-all"
                  >
                    {po.invoiceMatched ? 'Unlink Invoice' : 'Match Invoice'}
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-border/80 flex justify-end space-x-2">
              <button onClick={() => alert(`PDF Purchase Order ${po.poNumber} layout downloaded successfully!`)} className="p-1.5 border border-border rounded-lg text-muted-foreground hover:text-foreground cursor-pointer" title="Download PO"><Download className="h-4.5 w-4.5" /></button>
              <button onClick={() => alert(`Email purchase order layout sent directly to contact desk of ${po.vendorName}`)} className="p-1.5 border border-border rounded-lg text-muted-foreground hover:text-foreground cursor-pointer" title="Email PO"><Mail className="h-4.5 w-4.5" /></button>
            </div>
          </div>
        ))}
      </div>

      {/* Create PO Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Draft Purchase Order</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>

            <form onSubmit={handleCreate} className="p-5 space-y-4 text-left">
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Select Vendor Partner</label>
                  <button 
                    type="button" 
                    onClick={() => setVendorModalOpen(true)}
                    className="text-[10px] font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    Add Vendor
                  </button>
                </div>

                <select 
                  value={vendorName} 
                  onChange={e => setVendorName(e.target.value)} 
                  className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none text-foreground"
                >
                  {vendorOptions.map(v => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Material Description</label>
                <input 
                  type="text" 
                  value={material} 
                  onChange={e => setMaterial(e.target.value)} 
                  required 
                  placeholder="e.g. Ready-mix Concrete Grade 40"
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" 
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">PO Cost Value ($)</label>
                  <input 
                    type="number" 
                    value={cost} 
                    onChange={e => setCost(Number(e.target.value))} 
                    required 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Delivery Schedule</label>
                  <input 
                    type="date" 
                    value={deliveryDate} 
                    onChange={e => setDeliveryDate(e.target.value)} 
                    required 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input 
                  type="checkbox" 
                  checked={invoiceMatched} 
                  onChange={e => setInvoiceMatched(e.target.checked)} 
                  className="rounded border-border text-primary focus:ring-primary cursor-pointer" 
                  id="invoiceCheck" 
                />
                <label htmlFor="invoiceCheck" className="text-[10px] font-bold text-muted-foreground uppercase cursor-pointer">
                  Auto Match Billing Invoice (MATCHED & CHECKED)
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] font-bold cursor-pointer shadow-md">Draft PO</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Add Vendor Modal */}
      {vendorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-4 border-b border-border bg-card">
              <h3 className="text-xs font-extrabold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5 text-primary" />
                Add New Vendor Partner
              </h3>
              <button onClick={() => setVendorModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>

            <form onSubmit={handleQuickAddVendor} className="p-4 space-y-3 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Vendor / Supplier Name</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Apex Structural Steel Works"
                  value={newVendorName} 
                  onChange={e => setNewVendorName(e.target.value)} 
                  className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" 
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setVendorModalOpen(false)} className="px-3 py-1.5 text-xs rounded-lg border border-border hover:bg-secondary cursor-pointer">Cancel</button>
                <button type="submit" className="px-3 py-1.5 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] font-bold cursor-pointer">Add Vendor</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
