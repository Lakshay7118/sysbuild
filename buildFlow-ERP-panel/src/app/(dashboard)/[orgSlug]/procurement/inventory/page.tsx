'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Building, User, Layers, ShieldAlert, ArrowDown, ArrowUp, RefreshCw, Clock
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface InventoryItem {
  id: string;
  name: string;
  currentStock: number;
  reservedStock: number;
  unit: string;
  warehouse: string;
  safetyLimit: number; // Trigger low stock alert if currentStock <= safetyLimit
}

export default function InventoryPage() {
  const [items] = useState<InventoryItem[]>([
    { id: '1', name: 'Portland Cement Bags', currentStock: 8000, reservedStock: 4500, unit: 'Bags', warehouse: 'Sydney North Yard', safetyLimit: 2000 },
    { id: '2', name: 'Deformed Steel Rebar 12mm', currentStock: 120, reservedStock: 95, unit: 'Tons', warehouse: 'Sydney North Yard', safetyLimit: 150 },
    { id: '3', name: 'Granular Sand Fill', currentStock: 400, reservedStock: 300, unit: 'm3', safetyLimit: 500, warehouse: 'Westside Depot' }
  ]);

  const [movements] = useState([
    { time: 'Today, 11:30 AM', item: 'Portland Cement Bags', quantity: 250, type: 'INBOUND', operator: 'Sarah Connor' },
    { time: 'Yesterday, 3:00 PM', item: 'Steel Rebar 12mm', quantity: 15, type: 'OUTBOUND', operator: 'Dave Miller' }
  ]);

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Inventory Stock Ledger"
        description="Verify stock current/reserved margins, audit depot warehousing, and check low stock flags."
      />

      {/* Stock indicators */}
      <div className="grid gap-6 md:grid-cols-3">
        {items.map((i) => {
          const available = i.currentStock - i.reservedStock;
          const lowStock = i.currentStock <= i.safetyLimit;

          return (
            <div key={i.id} className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between space-y-4 hover:border-primary/20 transition-all">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide">{i.name}</h4>
                  <span className="text-[10px] text-muted-foreground block font-semibold mt-0.5">Depot: {i.warehouse}</span>
                </div>
                {lowStock && (
                  <span className="text-[8px] font-black px-1.5 py-0.5 rounded border uppercase bg-red-500/10 text-red-600 border-red-500/20 animate-pulse flex items-center gap-0.5">
                    <ShieldAlert className="h-3 w-3 shrink-0" /> Low Stock
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-xs text-center border-t border-border/80 pt-3">
                <div className="p-2 rounded bg-secondary/15">
                  <span className="text-[9px] text-muted-foreground block font-bold uppercase">Current</span>
                  <span className="font-black text-foreground block mt-0.5">{i.currentStock.toLocaleString()}</span>
                </div>
                <div className="p-2 rounded bg-secondary/15">
                  <span className="text-[9px] text-muted-foreground block font-bold uppercase">Reserved</span>
                  <span className="font-black text-foreground block mt-0.5">{i.reservedStock.toLocaleString()}</span>
                </div>
                <div className="p-2 rounded bg-primary/10 border border-primary/20">
                  <span className="text-[9px] text-primary block font-bold uppercase">Available</span>
                  <span className="font-black text-primary block mt-0.5">{available.toLocaleString()}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Stock movements ledger */}
      <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
        <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-2.5 flex items-center gap-1.5">
          <RefreshCw className="h-4.5 w-4.5 text-primary" /> Stock Movement Logs
        </h4>
        <div className="divide-y divide-border">
          {movements.map((move, idx) => (
            <div key={idx} className="py-3 flex items-center justify-between text-xs hover:bg-secondary/10 px-2 rounded transition-all">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className={cn(
                    "text-[8px] font-black px-1.5 py-0.5 rounded border uppercase flex items-center gap-0.5",
                    move.type === 'INBOUND' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                  )}>
                    {move.type === 'INBOUND' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />}
                    {move.type}
                  </span>
                  <span className="font-bold text-foreground">{move.item}</span>
                </div>
                <span className="text-[9px] text-muted-foreground block font-bold flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {move.time}</span>
              </div>
              <div className="text-right text-xs">
                <span className="font-black text-foreground block">{move.quantity > 0 ? `+${move.quantity}` : move.quantity} Units</span>
                <span className="text-[9px] text-muted-foreground block">Operator: {move.operator}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
