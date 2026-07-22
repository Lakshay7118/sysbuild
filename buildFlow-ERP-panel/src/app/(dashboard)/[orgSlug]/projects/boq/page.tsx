'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  FileText, CheckCircle2, XCircle, Download, Check, X, Search
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface BoqItem {
  id: string;
  category: 'Structural' | 'Civil' | 'Architectural';
  item: string;
  quantity: number;
  unit: string;
  rate: number;
  tax: number; // %
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export default function BoqPage() {
  const [items, setItems] = useState<BoqItem[]>([
    { id: '1', category: 'Structural', item: 'Portland Cement Bags', quantity: 12000, unit: 'Bags', rate: 15, tax: 10, status: 'APPROVED' },
    { id: '2', category: 'Structural', item: 'Deformed Steel Rebar 12mm', quantity: 450, unit: 'Tons', rate: 1200, tax: 10, status: 'PENDING' },
    { id: '3', category: 'Civil', item: 'Granular Pit Sand Fill', quantity: 3800, unit: 'm3', rate: 45, tax: 10, status: 'PENDING' },
    { id: '4', category: 'Architectural', item: 'Double-glazed glass cladding panels', quantity: 85, unit: 'Panels', rate: 2400, tax: 10, status: 'APPROVED' }
  ]);

  const [activeCategory, setActiveCategory] = useState<'ALL' | 'Structural' | 'Civil' | 'Architectural'>('ALL');

  const setApproval = (id: string, stat: BoqItem['status']) => {
    setItems(prev => prev.map(item => item.id === id ? { ...item, status: stat } : item));
  };

  const handleExport = () => {
    const headers = 'Category,Item,Quantity,Unit,Rate,Tax,Total,Status\n';
    const rows = items.map(i => `"${i.category}","${i.item}",${i.quantity},"${i.unit}",${i.rate},${i.tax},${i.quantity * i.rate * (1 + i.tax/100)},"${i.status}"`).join('\n');
    
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.setAttribute('download', 'BOQ_Ledger_Export.csv');
    a.click();
  };

  const filtered = items.filter(i => activeCategory === 'ALL' || i.category === activeCategory);

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Bill of Quantities (BOQ)"
        description="Verify project category itemizations, adjust pricing unit rates, and export ledgers."
        actions={
          <button 
            onClick={handleExport}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition-all shadow-sm"
          >
            <Download className="h-4 w-4" />
            <span>Export BOQ Ledger</span>
          </button>
        }
      />

      {/* Category selector */}
      <div className="flex border-b border-border text-xs font-semibold gap-6 select-none pb-0">
        {(['ALL', 'Structural', 'Civil', 'Architectural'] as const).map((cat) => {
          const count = items.filter(i => cat === 'ALL' || i.category === cat).length;
          return (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={cn(
                "pb-3.5 border-b-2 px-1 transition-all",
                activeCategory === cat 
                  ? "border-[#0F4C81] text-primary font-bold" 
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {cat === 'ALL' ? 'All Items' : cat} ({count})
            </button>
          );
        })}
      </div>

      {/* BOQ Spreadsheet table */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Category</th>
              <th className="p-4">Item Scope</th>
              <th className="p-4 text-right">Quantity</th>
              <th className="p-4">Unit</th>
              <th className="p-4 text-right">Unit Rate</th>
              <th className="p-4 text-right">Tax (%)</th>
              <th className="p-4 text-right">Grand Total</th>
              <th className="p-4">Approval State</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((i) => {
              const subtotal = i.quantity * i.rate;
              const grand = subtotal * (1 + i.tax / 100);

              return (
                <tr key={i.id} className="hover:bg-secondary/15 transition-all">
                  <td className="p-4 font-bold text-muted-foreground text-[10px] uppercase">{i.category}</td>
                  <td className="p-4 font-bold text-foreground">{i.item}</td>
                  <td className="p-4 text-right font-semibold">{i.quantity.toLocaleString()}</td>
                  <td className="p-4 text-muted-foreground">{i.unit}</td>
                  <td className="p-4 text-right">{formatCurrency(i.rate)}</td>
                  <td className="p-4 text-right text-muted-foreground">{i.tax}%</td>
                  <td className="p-4 text-right font-black text-foreground">{formatCurrency(grand)}</td>
                  <td className="p-4">
                    <span className={cn(
                      "text-[9px] font-black px-2 py-0.5 rounded border uppercase",
                      i.status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' :
                      i.status === 'REJECTED' ? 'bg-red-500/10 text-red-600 border-red-500/20' :
                      'bg-secondary border-border text-muted-foreground'
                    )}>{i.status}</span>
                  </td>
                  <td className="p-4 text-right space-x-1.5">
                    {i.status === 'PENDING' ? (
                      <>
                        <button 
                          onClick={() => setApproval(i.id, 'APPROVED')} 
                          className="p-1 rounded hover:bg-emerald-500/15 text-emerald-600 transition-all border border-emerald-500/25 inline-flex items-center gap-0.5"
                          title="Approve Item"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button 
                          onClick={() => setApproval(i.id, 'REJECTED')} 
                          className="p-1 rounded hover:bg-red-500/15 text-red-600 transition-all border border-red-500/25 inline-flex items-center gap-0.5"
                          title="Reject Item"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : (
                      <span className="text-[10px] text-muted-foreground font-bold italic">Audit Finished</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
