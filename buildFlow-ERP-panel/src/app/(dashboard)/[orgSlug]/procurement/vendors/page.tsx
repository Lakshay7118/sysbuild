'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Building, User, Star, MapPin, Mail, Phone, ChevronRight, ShoppingBag, Receipt, DollarSign
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface VendorProfile {
  id: string;
  name: string;
  rating: number; // stars out of 5
  manager: string;
  email: string;
  phone: string;
  materials: string[];
  purchases: Array<{ code: string; date: string; value: number }>;
  payments: Array<{ ref: string; date: string; amount: number; status: 'COMPLETED' | 'PENDING' }>;
}

export default function VendorsPage() {
  const [vendors] = useState<VendorProfile[]>([
    {
      id: '1',
      name: 'Apex Concrete Ltd',
      rating: 4.8,
      manager: 'John Oakridge',
      email: 'john@apexconcrete.com.au',
      phone: '+61-2-9021-3911',
      materials: ['Ready-mix Concrete G32', 'Portland Cement 50kg Bags', 'Aggregate Gravel'],
      purchases: [
        { code: 'PO-2026-102', date: '2026-07-16', value: 27000 }
      ],
      payments: [
        { ref: 'TX-NSW-1002', date: '2026-06-28', amount: 350000, status: 'COMPLETED' }
      ]
    },
    {
      id: '2',
      name: 'Sydney Steel Supplies',
      rating: 4.5,
      manager: 'Sarah Jenkins',
      email: 'sarah@sydneysteel.com.au',
      phone: '+61-2-9801-4402',
      materials: ['Structural Steel Rebar 12mm', 'Dowel Bars 16mm', 'Steel Wire Mesh'],
      purchases: [
        { code: 'PO-2026-103', date: '2026-07-17', value: 102000 }
      ],
      payments: []
    }
  ]);

  const [selectedVendor, setSelectedVendor] = useState<VendorProfile>(vendors[0]);
  const [activeTab, setActiveTab] = useState<'profile' | 'materials' | 'history' | 'payments'>('profile');

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Vendors Registry & Evaluation Directory"
        description="Verify supplier profile coordinates, rating star checklists, supplied portfolios, and transaction payment histories."
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Left sidebar list */}
        <div className="p-4 rounded-xl border border-border bg-card/65 flex flex-col h-[500px]">
          <h4 className="text-xs font-black text-foreground uppercase tracking-wide mb-3 border-b border-border pb-2">Supplier Registry</h4>
          <div className="flex-1 space-y-2 overflow-y-auto">
            {vendors.map(v => (
              <div 
                key={v.id} 
                onClick={() => { setSelectedVendor(v); setActiveTab('profile'); }}
                className={cn(
                  "p-3 rounded-lg border text-left cursor-pointer transition-all flex items-center justify-between",
                  selectedVendor.id === v.id 
                    ? "border-primary bg-primary/5 shadow-sm font-bold" 
                    : "border-border hover:bg-secondary/15"
                )}
              >
                <div className="space-y-0.5 max-w-[80%]">
                  <span className="text-xs font-bold text-foreground block truncate">{v.name}</span>
                  <span className="text-[10px] text-muted-foreground block truncate flex items-center gap-1"><Star className="h-3 w-3 fill-amber-400 text-amber-400 shrink-0" /> {v.rating} Score Rating</span>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
              </div>
            ))}
          </div>
        </div>

        {/* Right side workspaces */}
        <div className="md:col-span-2 p-5 rounded-xl border border-border bg-card flex flex-col h-[500px] shadow-sm overflow-hidden">
          {/* Header */}
          <div className="flex items-center gap-2.5 border-b border-border pb-3 mb-4">
            <div className="h-9 w-9 rounded-lg bg-[#0F4C81]/15 text-primary flex items-center justify-center font-black text-xs shrink-0">
              {selectedVendor.name.charAt(0)}
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-foreground">{selectedVendor.name}</h3>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400 shrink-0" />
                <span className="text-[10px] text-muted-foreground font-black">{selectedVendor.rating} Rating Stars</span>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-border text-[9px] font-black uppercase tracking-wider gap-4 pb-2 select-none overflow-x-auto">
            <button onClick={() => setActiveTab('profile')} className={cn("pb-1.5 border-b-2 px-0.5", activeTab === 'profile' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Profile</button>
            <button onClick={() => setActiveTab('materials')} className={cn("pb-1.5 border-b-2 px-0.5", activeTab === 'materials' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Materials ({selectedVendor.materials.length})</button>
            <button onClick={() => setActiveTab('history')} className={cn("pb-1.5 border-b-2 px-0.5", activeTab === 'history' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Purchase History</button>
            <button onClick={() => setActiveTab('payments')} className={cn("pb-1.5 border-b-2 px-0.5", activeTab === 'payments' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Payments History</button>
          </div>

          {/* Viewport */}
          <div className="flex-1 overflow-y-auto pt-4 text-xs space-y-4">
            {activeTab === 'profile' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1"><User className="h-3 w-3" /> Sales Representative</span>
                    <span className="font-semibold text-foreground block">{selectedVendor.manager}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1"><Building className="h-3 w-3" /> Supplier Type</span>
                    <span className="font-semibold text-foreground block">Registered Vendor Partner</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 pt-3 border-t border-border/80">
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1"><Mail className="h-3 w-3" /> Email Address</span>
                    <span className="font-semibold text-foreground block">{selectedVendor.email}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1"><Phone className="h-3 w-3" /> Telephone Contact</span>
                    <span className="font-semibold text-foreground block">{selectedVendor.phone}</span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'materials' && (
              <div className="space-y-2">
                {selectedVendor.materials.map((m, i) => (
                  <div key={i} className="p-3 border border-border rounded-lg bg-secondary/15 flex items-center justify-between hover:bg-secondary/25 transition-all">
                    <div className="flex items-center gap-2">
                      <ShoppingBag className="h-4.5 w-4.5 text-primary" />
                      <span className="font-bold text-foreground">{m}</span>
                    </div>
                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded border bg-secondary/40 border-border uppercase">Active SKU</span>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'history' && (
              <div className="space-y-2">
                {selectedVendor.purchases.map((p, i) => (
                  <div key={i} className="p-3 border border-border rounded-lg bg-secondary/15 flex items-center justify-between">
                    <div className="space-y-1">
                      <span className="font-bold text-foreground block">PO: {p.code}</span>
                      <span className="text-[9px] text-muted-foreground block">Procurement Value: {formatCurrency(p.value)}</span>
                    </div>
                    <span className="text-[9px] text-muted-foreground font-bold">{p.date}</span>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'payments' && (
              <div className="space-y-2">
                {selectedVendor.payments.length > 0 ? (
                  selectedVendor.payments.map((pay, i) => (
                    <div key={i} className="p-3 border border-border rounded-lg bg-secondary/15 flex items-center justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1">
                          <DollarSign className="h-3.5 w-3.5 text-emerald-500" />
                          <span className="font-black text-foreground">{formatCurrency(pay.amount)}</span>
                        </div>
                        <span className="text-[9px] text-muted-foreground block">Payment code: {pay.ref}</span>
                      </div>
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded border uppercase bg-emerald-500/10 text-emerald-600 border-emerald-500/20">{pay.status}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-muted-foreground text-center py-10">No payments logged yet.</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
