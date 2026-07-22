'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Building, User, ChevronRight, X, ArrowLeftRight, Clock, HelpCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Warehouse {
  id: string;
  name: string;
  site: string;
  manager: string;
  bins: string[]; // code slots
  stock: Array<{ item: string; bin: string; qty: number }>;
}

export default function WarehousePage() {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([
    {
      id: '1',
      name: 'Sydney North Yard',
      site: 'Block C, Sector 12, Skyline City',
      manager: 'John Oakridge',
      bins: ['A-101', 'A-102', 'B-201'],
      stock: [
        { item: 'Portland Cement Bags', bin: 'A-101', qty: 8000 },
        { item: 'Deformed Steel Rebar 12mm', bin: 'B-201', qty: 120 }
      ]
    },
    {
      id: '2',
      name: 'Westside Depot',
      site: 'Lot 104, Parramatta Rd, Sydney NSW',
      manager: 'Dave Miller',
      bins: ['C-101', 'C-102'],
      stock: [
        { item: 'Granular Sand Fill', bin: 'C-101', qty: 400 }
      ]
    }
  ]);

  const [transferModalOpen, setTransferModalOpen] = useState(false);
  
  // Transfer inputs
  const [fromWarehouse, setFromWarehouse] = useState('1');
  const [toWarehouse, setToWarehouse] = useState('2');
  const [selectedItem, setSelectedItem] = useState('Portland Cement Bags');
  const [transferQty, setTransferQty] = useState(100);

  const handleTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (fromWarehouse === toWarehouse) {
      alert('Source and destination warehouses must be different!');
      return;
    }
    
    alert(`Transfer of ${transferQty} units of ${selectedItem} successfully logged in stock database!`);
    setTransferModalOpen(false);
  };

  const [selectedWarehouse, setSelectedWarehouse] = useState<Warehouse>(warehouses[0]);

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Warehouses & Stock Transfer Manager"
        description="Verify active depots warehouses list, manage bin storage location tags, and dispatch stock transfers."
        actions={
          <button 
            onClick={() => setTransferModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
          >
            <ArrowLeftRight className="h-4 w-4" />
            <span>Transfer Stock</span>
          </button>
        }
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Left side list */}
        <div className="p-4 rounded-xl border border-border bg-card/65 flex flex-col h-[480px]">
          <h4 className="text-xs font-black text-foreground uppercase tracking-wide mb-3 border-b border-border pb-2">Active Depots</h4>
          <div className="flex-1 space-y-2 overflow-y-auto">
            {warehouses.map(w => (
              <div 
                key={w.id} 
                onClick={() => setSelectedWarehouse(w)}
                className={cn(
                  "p-3 rounded-lg border text-left cursor-pointer transition-all flex items-center justify-between",
                  selectedWarehouse.id === w.id 
                    ? "border-primary bg-primary/5 shadow-sm font-bold" 
                    : "border-border hover:bg-secondary/15"
                )}
              >
                <div className="space-y-0.5 max-w-[80%]">
                  <span className="text-xs font-bold text-foreground block truncate">{w.name}</span>
                  <span className="text-[10px] text-muted-foreground block truncate">PM: {w.manager}</span>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
              </div>
            ))}
          </div>
        </div>

        {/* Right side workspaces */}
        <div className="md:col-span-2 p-5 rounded-xl border border-border bg-card flex flex-col h-[480px] shadow-sm overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
            <div>
              <h3 className="font-extrabold text-sm text-foreground">{selectedWarehouse.name} Details</h3>
              <span className="text-[10px] text-muted-foreground">Location: {selectedWarehouse.site}</span>
            </div>
            <div className="text-right text-[10px] font-bold text-muted-foreground">
              Manager: <span className="text-foreground">{selectedWarehouse.manager}</span>
            </div>
          </div>

          {/* Bins List */}
          <div className="mb-4">
            <span className="text-[9px] font-bold text-muted-foreground uppercase block mb-2">Bin Storage Slots:</span>
            <div className="flex gap-2">
              {selectedWarehouse.bins.map((bin) => (
                <span key={bin} className="px-2.5 py-1 text-[10px] font-bold rounded-lg border border-border bg-secondary/35 text-foreground uppercase">{bin}</span>
              ))}
            </div>
          </div>

          {/* Stock Table */}
          <div className="flex-1 overflow-y-auto pt-2 space-y-4">
            <span className="text-[9px] font-bold text-muted-foreground uppercase block mb-1">Items In Stock:</span>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground font-semibold">
                  <th className="pb-2">Material Item</th>
                  <th className="pb-2">Bin Slot</th>
                  <th className="pb-2 text-right">Quantity</th>
                </tr>
              </thead>
              <tbody>
                {selectedWarehouse.stock.map((st, i) => (
                  <tr key={i} className="border-b border-border/40 hover:bg-secondary/10">
                    <td className="py-2.5 font-bold text-foreground">{st.item}</td>
                    <td className="py-2.5 font-semibold text-muted-foreground uppercase">{st.bin}</td>
                    <td className="py-2.5 text-right font-black text-foreground">{st.qty.toLocaleString()} Units</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Transfer Stock Modal */}
      {transferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-1">
                <ArrowLeftRight className="h-4.5 w-4.5 text-[#0F4C81]" />
                Dispatch Stock Transfer
              </h3>
              <button onClick={() => setTransferModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleTransfer} className="p-5 space-y-4 text-left">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Source Warehouse</label>
                  <select value={fromWarehouse} onChange={e => setFromWarehouse(e.target.value)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                    {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Target Destination</label>
                  <select value={toWarehouse} onChange={e => setToWarehouse(e.target.value)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                    {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Select SKU Item</label>
                  <select value={selectedItem} onChange={e => setSelectedItem(e.target.value)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="Portland Cement Bags">Portland Cement Bags</option>
                    <option value="Deformed Steel Rebar 12mm">Deformed Steel Rebar 12mm</option>
                    <option value="Granular Sand Fill">Granular Sand Fill</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Transfer Quantity</label>
                  <input type="number" value={transferQty} onChange={e => setTransferQty(Number(e.target.value))} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setTransferModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">Dispatch Transfer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
