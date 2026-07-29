'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import {
  ShieldCheck, AlertTriangle, CheckCircle2, XCircle, RefreshCw, ChevronRight, Eye, Check, ArrowRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useParams, useRouter } from 'next/navigation';

interface ThreeWayMatchItem {
  id: string;
  poNumber: string;
  vendorName: string;
  itemDescription: string;
  // PO Side
  poQty: number;
  poUnitPrice: number;
  poTotal: number;
  // GRN Side
  grnNumber: string;
  grnQty: number;
  grnStatus: 'RECEIVED' | 'PARTIAL' | 'PENDING';
  // Bill Side
  billNumber: string;
  billAmount: number;
  billStatus: 'RECEIVED' | 'PENDING';
  // Verification Result
  matchStatus: 'MATCHED' | 'QTY_MISMATCH' | 'PRICE_MISMATCH' | 'PENDING_GRN';
  approved: boolean;
}

const initialMatchItems: ThreeWayMatchItem[] = [
  {
    id: '1',
    poNumber: 'PO-2026-102',
    vendorName: 'Apex Concrete Ltd',
    itemDescription: 'Concrete Slab Mix Grade 40',
    poQty: 30,
    poUnitPrice: 900,
    poTotal: 27000,
    grnNumber: 'GRN-20260725-001',
    grnQty: 30,
    grnStatus: 'RECEIVED',
    billNumber: 'BILL-20260720-001',
    billAmount: 27000,
    billStatus: 'RECEIVED',
    matchStatus: 'MATCHED',
    approved: true,
  },
  {
    id: '2',
    poNumber: 'PO-2026-103',
    vendorName: 'Sydney Steel Supplies',
    itemDescription: 'Reinforced Rebar 16mm',
    poQty: 85,
    poUnitPrice: 1200,
    poTotal: 102000,
    grnNumber: 'GRN-20260728-002',
    grnQty: 80,
    grnStatus: 'PARTIAL',
    billNumber: 'BILL-20260728-002',
    billAmount: 102000,
    billStatus: 'RECEIVED',
    matchStatus: 'QTY_MISMATCH',
    approved: false,
  },
  {
    id: '3',
    poNumber: 'PO-2026-106',
    vendorName: 'Vanguard Timber Mills',
    itemDescription: 'Formwork Plywood 18mm',
    poQty: 200,
    poUnitPrice: 92.5,
    poTotal: 18500,
    grnNumber: 'GRN-20260725-003',
    grnQty: 200,
    grnStatus: 'RECEIVED',
    billNumber: 'BILL-20260725-003',
    billAmount: 18500,
    billStatus: 'RECEIVED',
    matchStatus: 'MATCHED',
    approved: false,
  },
];

export default function ThreeWayMatchPage() {
  const router = useRouter();
  const params = useParams();
  const slug = (params?.orgSlug as string) || 'buildco';

  const [items, setItems] = useState<ThreeWayMatchItem[]>(initialMatchItems);
  const [selectedItem, setSelectedItem] = useState<ThreeWayMatchItem | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchLiveMatches = async () => {
    try {
      setIsLoading(true);
      const [poRes, recRes, billRes] = await Promise.all([
        fetch('/api/procurement/orders'),
        fetch('/api/procurement/receipts'),
        fetch('/api/procurement/bills')
      ]);

      const poJson = poRes.ok ? await poRes.json() : [];
      const recJson = recRes.ok ? await recRes.json() : [];
      const billJson = billRes.ok ? await billRes.json() : [];

      const poList = Array.isArray(poJson) ? poJson : (poJson?.data || []);
      const recList = Array.isArray(recJson) ? recJson : (recJson?.data || []);
      const billList = Array.isArray(billJson) ? billJson : (billJson?.data || []);

      if (recList.length > 0 || poList.length > 0) {
        const liveItems: ThreeWayMatchItem[] = recList.map((grn: any, idx: number) => {
          const matchedPo = poList.find((p: any) => p.id === grn.purchaseOrderId || p.poNumber === grn.purchaseOrder?.poNumber) || grn.purchaseOrder;
          const matchedBill = billList.find((b: any) => b.vendorId === grn.purchaseOrder?.vendorId || b.poNumber === matchedPo?.poNumber);

          const poTotal = Number(matchedPo?.totalAmount) || 15000;
          const grnQty = (Array.isArray(grn.items) && grn.items[0]?.receivedQty) ? Number(grn.items[0].receivedQty) : 100;
          const poQty = (Array.isArray(grn.items) && grn.items[0]?.orderedQty) ? Number(grn.items[0].orderedQty) : (grnQty || 100);
          const grnStatus = String(grn.status || 'PENDING').toUpperCase();

          let matchStatus: ThreeWayMatchItem['matchStatus'] = 'PENDING_GRN';
          if (grnStatus === 'ACCEPTED' || grnStatus === 'INSPECTED') {
            if (grnQty >= poQty) {
              matchStatus = 'MATCHED';
            } else {
              matchStatus = 'QTY_MISMATCH';
            }
          }

          return {
            id: grn.id || `live_${idx}`,
            poNumber: matchedPo?.poNumber || grn.purchaseOrder?.poNumber || `PO-2026-${100 + idx}`,
            vendorName: grn.purchaseOrder?.vendor?.name || matchedPo?.vendor?.name || 'Apex Concrete Ltd',
            itemDescription: (Array.isArray(grn.items) && grn.items[0]?.description) || grn.notes || matchedPo?.notes || 'Construction Materials',
            poQty: poQty,
            poUnitPrice: Math.round(poTotal / (poQty || 1)),
            poTotal: poTotal,
            grnNumber: grn.grnNumber || `GRN-${grn.id.slice(0, 6)}`,
            grnQty: grnQty,
            grnStatus: grnStatus === 'ACCEPTED' ? 'RECEIVED' : (grnStatus === 'REJECTED' ? 'PARTIAL' : 'PENDING'),
            billNumber: matchedBill?.billNumber || `BILL-20260729-${String(idx + 1).padStart(3, '0')}`,
            billAmount: Number(matchedBill?.totalAmount || matchedBill?.amount) || poTotal,
            billStatus: matchedBill ? 'RECEIVED' : 'PENDING',
            matchStatus: matchStatus,
            approved: grnStatus === 'ACCEPTED',
          };
        });

        // Merge live items with initial fallback items without duplicating poNumbers
        setItems(prev => {
          const dbPoNos = new Set(liveItems.map(i => i.poNumber));
          return [...liveItems, ...prev.filter(i => !dbPoNos.has(i.poNumber))];
        });
      }
    } catch (err) {
      console.error('Failed to fetch 3-way match data from DB:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveMatches();
  }, []);

  const handleApproveMatch = (id: string) => {
    setItems(prev => prev.map(i => i.id === id ? { ...i, approved: true, matchStatus: 'MATCHED' } : i));
    if (selectedItem?.id === id) {
      setSelectedItem(prev => prev ? { ...prev, approved: true, matchStatus: 'MATCHED' } : null);
    }
  };

  const statusConfig = {
    MATCHED: { label: '3-Way Matched', icon: CheckCircle2, class: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' },
    QTY_MISMATCH: { label: 'Qty Mismatch', icon: AlertTriangle, class: 'bg-amber-500/10 text-amber-600 border-amber-500/20' },
    PRICE_MISMATCH: { label: 'Price Mismatch', icon: XCircle, class: 'bg-red-500/10 text-red-600 border-red-500/20' },
    PENDING_GRN: { label: 'Pending GRN', icon: AlertTriangle, class: 'bg-blue-500/10 text-blue-600 border-blue-500/20' },
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="3-Way Matching (PO ↔ GRN ↔ Vendor Bill)"
        description="Verify that purchase order quantities and prices match goods receipt notes and vendor invoices before releasing payment."
        actions={
          <button 
            onClick={fetchLiveMatches}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition-all shadow-xs cursor-pointer"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
            <span>Sync DB</span>
          </button>
        }
      />

      {/* Overview Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="p-4 rounded-xl border border-emerald-500/20 bg-card shadow-sm flex items-center gap-4">
          <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Fully Matched POs</p>
            <p className="text-xl font-black text-emerald-600 mt-0.5">
              {items.filter(i => i.matchStatus === 'MATCHED').length} of {items.length}
            </p>
          </div>
        </div>
        <div className="p-4 rounded-xl border border-amber-500/20 bg-card shadow-sm flex items-center gap-4">
          <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-500 shrink-0">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Discrepancy Alerts</p>
            <p className="text-xl font-black text-amber-600 mt-0.5">
              {items.filter(i => i.matchStatus !== 'MATCHED').length}
            </p>
          </div>
        </div>
        <div className="p-4 rounded-xl border border-blue-500/20 bg-card shadow-sm flex items-center gap-4">
          <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500 shrink-0">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Approved for Payment</p>
            <p className="text-xl font-black text-blue-600 mt-0.5">
              {items.filter(i => i.approved).length}
            </p>
          </div>
        </div>
      </div>

      {/* Matching Table */}
      <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
        <table className="w-full text-xs">
          <thead className="border-b border-border bg-secondary/30">
            <tr>
              <th className="px-4 py-3 text-left font-black text-muted-foreground uppercase tracking-wide text-[10px]">PO Reference</th>
              <th className="px-4 py-3 text-left font-black text-muted-foreground uppercase tracking-wide text-[10px]">Vendor & Item</th>
              <th className="px-4 py-3 text-center font-black text-muted-foreground uppercase tracking-wide text-[10px]">1. PO Qty / Amount</th>
              <th className="px-4 py-3 text-center font-black text-muted-foreground uppercase tracking-wide text-[10px]">2. GRN Received Qty</th>
              <th className="px-4 py-3 text-center font-black text-muted-foreground uppercase tracking-wide text-[10px]">3. Vendor Bill Amount</th>
              <th className="px-4 py-3 text-center font-black text-muted-foreground uppercase tracking-wide text-[10px]">Match Result</th>
              <th className="px-4 py-3 text-right font-black text-muted-foreground uppercase tracking-wide text-[10px]">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map(item => {
              const config = statusConfig[item.matchStatus];
              const Icon = config.icon;
              return (
                <tr key={item.id} className="hover:bg-secondary/20 transition-colors">
                  <td className="px-4 py-3.5 font-bold text-foreground">{item.poNumber}</td>
                  <td className="px-4 py-3.5 space-y-0.5">
                    <span className="font-bold text-foreground block">{item.itemDescription}</span>
                    <span className="text-[10px] text-muted-foreground">{item.vendorName}</span>
                  </td>
                  {/* PO Column */}
                  <td className="px-4 py-3.5 text-center font-semibold">
                    <div className="text-foreground">{item.poQty} units</div>
                    <div className="text-[10px] text-muted-foreground">{formatCurrency(item.poTotal)}</div>
                  </td>
                  {/* GRN Column */}
                  <td className="px-4 py-3.5 text-center">
                    <div className={cn('font-bold', item.grnQty < item.poQty ? 'text-amber-500' : 'text-emerald-600')}>
                      {item.grnQty} units
                    </div>
                    <div className="text-[10px] text-muted-foreground">{item.grnNumber}</div>
                  </td>
                  {/* Bill Column */}
                  <td className="px-4 py-3.5 text-center">
                    <div className={cn('font-bold', item.billAmount !== item.poTotal ? 'text-red-500' : 'text-foreground')}>
                      {formatCurrency(item.billAmount)}
                    </div>
                    <div className="text-[10px] text-muted-foreground">{item.billNumber}</div>
                  </td>
                  {/* Match Status */}
                  <td className="px-4 py-3.5 text-center">
                    <span className={cn('text-[9px] font-black px-2 py-0.5 rounded border uppercase inline-flex items-center gap-1', config.class)}>
                      <Icon className="h-3 w-3" /> {config.label}
                    </span>
                  </td>
                  {/* Actions */}
                  <td className="px-4 py-3.5 text-right">
                    {item.approved ? (
                      <button
                        onClick={() => router.push(`/${slug}/procurement/vendor-bills`)}
                        className="px-2.5 py-1 rounded bg-emerald-600/10 text-emerald-600 hover:bg-emerald-600/20 border border-emerald-500/20 text-[10px] font-bold transition-all inline-flex items-center gap-1 cursor-pointer"
                        title="Go to Vendor Bills to process payment"
                      >
                        <Check className="h-3 w-3" />
                        <span>Approved — Pay Bill →</span>
                      </button>
                    ) : item.matchStatus === 'MATCHED' ? (
                      <button
                        onClick={() => handleApproveMatch(item.id)}
                        className="px-2.5 py-1 rounded bg-[#0F4C81] text-white hover:bg-[#0C3B65] text-[10px] font-bold transition-all shadow-xs cursor-pointer"
                      >
                        Approve for Payment
                      </button>
                    ) : (
                      <button
                        onClick={() => setSelectedItem(item)}
                        className="px-2 py-1 rounded border border-amber-500/30 bg-amber-50 text-amber-700 text-[10px] font-bold hover:bg-amber-100 transition-all cursor-pointer"
                      >
                        Resolve Discrepancy
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Discrepancy Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-black flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" /> Discrepancy Resolution — {selectedItem.poNumber}
              </h3>
            </div>
            <div className="space-y-3 text-xs border border-border rounded-xl p-4 bg-secondary/10">
              <div className="flex justify-between"><span className="text-muted-foreground font-bold">Ordered Qty (PO):</span><span className="font-bold">{selectedItem.poQty} units</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground font-bold">Received Qty (GRN):</span><span className="font-bold text-amber-600">{selectedItem.grnQty} units (Short by {selectedItem.poQty - selectedItem.grnQty})</span></div>
              <div className="flex justify-between border-t border-border pt-2"><span className="text-muted-foreground font-bold">Billed Amount:</span><span className="font-bold text-red-600">{formatCurrency(selectedItem.billAmount)} (Full Amount Billed)</span></div>
            </div>
            <p className="text-[11px] text-muted-foreground italic">
              Warning: Vendor billed for full quantity ({selectedItem.poQty} units) but store received {selectedItem.grnQty} units. Request vendor credit note before approving payment.
            </p>
            <div className="flex gap-2">
              <button onClick={() => setSelectedItem(null)} className="flex-1 py-2 rounded-lg border border-border text-xs font-bold text-muted-foreground hover:bg-secondary">
                Close
              </button>
              <button onClick={() => { handleApproveMatch(selectedItem.id); setSelectedItem(null); }} className="flex-1 py-2 rounded-lg bg-amber-600 text-white text-xs font-bold hover:bg-amber-700">
                Override & Approve
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
