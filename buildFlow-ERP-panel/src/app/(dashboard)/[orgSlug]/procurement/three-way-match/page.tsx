'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import {
  ShieldCheck, AlertTriangle, CheckCircle2, XCircle, RefreshCw, ChevronRight, Eye, Check, ArrowRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useParams, useRouter } from 'next/navigation';
import { authFetch } from '@/lib/auth-fetch';

interface ThreeWayMatchItem {
  id: string;
  purchaseOrderId?: string;
  vendorId?: string;
  vendorBillId?: string;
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

export default function ThreeWayMatchPage() {
  const router = useRouter();
  const params = useParams();
  const slug = (params?.orgSlug as string) || 'buildco';

  const [items, setItems] = useState<ThreeWayMatchItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<ThreeWayMatchItem | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchLiveMatches = async () => {
    try {
      setIsLoading(true);
      const [poRes, recRes, billRes] = await Promise.all([
        authFetch('/api/procurement/orders'),
        authFetch('/api/procurement/receipts'),
        authFetch('/api/procurement/bills')
      ]);

      const poJson = poRes.ok ? await poRes.json() : [];
      const recJson = recRes.ok ? await recRes.json() : [];
      const billJson = billRes.ok ? await billRes.json() : [];

      const poList = Array.isArray(poJson) ? poJson : (poJson?.data || []);
      const recList = Array.isArray(recJson) ? recJson : (recJson?.data || []);
      const billList = Array.isArray(billJson) ? billJson : (billJson?.data || []);

      if (recList.length > 0) {
        const liveItems: ThreeWayMatchItem[] = recList.map((grn: any, idx: number) => {
          const matchedPo = poList.find((p: any) => p.id === grn.purchaseOrderId || p.poNumber === grn.purchaseOrder?.poNumber) || grn.purchaseOrder;
          const matchedBill = billList.find((b: any) => b.purchaseOrderId === matchedPo?.id || b.purchaseOrder?.poNumber === matchedPo?.poNumber);

          const poTotal = Number(matchedPo?.totalAmount) || 0;
          const grnQty = (Array.isArray(grn.items) && grn.items[0]?.receivedQty) ? Number(grn.items[0].receivedQty) : 0;
          const poQty = (Array.isArray(grn.items) && grn.items[0]?.orderedQty) ? Number(grn.items[0].orderedQty) : grnQty;
          const grnStatus = String(grn.status || 'PENDING').toUpperCase();

          let matchStatus: ThreeWayMatchItem['matchStatus'] = 'PENDING_GRN';
          if (grnStatus === 'ACCEPTED' || grnStatus === 'INSPECTED') {
            if (grnQty >= poQty) {
              matchStatus = 'MATCHED';
            } else {
              matchStatus = 'QTY_MISMATCH';
            }
          }

          const billWorkflowStatus = String(matchedBill?.status || '').toUpperCase();

          return {
            id: grn.id || `live_${idx}`,
            poNumber: matchedPo?.poNumber || grn.purchaseOrder?.poNumber || '',
            vendorName: grn.purchaseOrder?.vendor?.name || matchedPo?.vendor?.name || '',
            itemDescription: (Array.isArray(grn.items) && grn.items[0]?.description) || grn.notes || matchedPo?.notes || '',
            poQty: poQty,
            poUnitPrice: Math.round(poTotal / (poQty || 1)),
            poTotal: poTotal,
            grnNumber: grn.grnNumber || `GRN-${grn.id.slice(0, 6)}`,
            grnQty: grnQty,
            grnStatus: grnStatus === 'ACCEPTED' ? 'RECEIVED' : (grnStatus === 'REJECTED' ? 'PARTIAL' : 'PENDING'),
            billNumber: matchedBill?.billNumber || '',
            purchaseOrderId: matchedPo?.id,
            vendorId: matchedPo?.vendorId || matchedPo?.vendor?.id || grn.purchaseOrder?.vendorId || grn.purchaseOrder?.vendor?.id,
            vendorBillId: matchedBill?.id,
            billAmount: Number(matchedBill?.totalAmount || matchedBill?.amount) || 0,
            billStatus: matchedBill ? 'RECEIVED' : 'PENDING',
            matchStatus: matchStatus,
            approved: billWorkflowStatus === 'APPROVED' || billWorkflowStatus === 'PAID',
          };
        });

        setItems(liveItems);
      } else {
        setItems([]);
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

  const handleApproveMatch = async (id: string) => {
    const item = items.find(i => i.id === id);
    if (!item) return;

    setItems(prev => prev.map(i => i.id === id ? { ...i, approved: true, matchStatus: 'MATCHED' } : i));
    if (selectedItem?.id === id) {
      setSelectedItem(prev => prev ? { ...prev, approved: true, matchStatus: 'MATCHED' } : null);
    }

    try {
      let billId = item.vendorBillId;

      if (!billId) {
        if (!item.vendorId || !item.purchaseOrderId) {
          throw new Error('Purchase order vendor details are missing for this match.');
        }

        const amount = item.billAmount || item.poTotal || item.poQty * item.poUnitPrice;
        const billRes = await authFetch('/api/procurement/bills', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            vendorId: item.vendorId,
            purchaseOrderId: item.purchaseOrderId,
            amount,
            tax: 0,
            dueDate: new Date(Date.now() + 30 * 86400000).toISOString(),
          }),
        });
        const billJson = await billRes.json().catch(() => null);
        if (!billRes.ok) {
          throw new Error(billJson?.error?.message || 'Failed to create vendor bill.');
        }
        billId = billJson?.data?.id || billJson?.id;
      }

      if (billId) {
        const approveRes = await authFetch(`/api/procurement/bills/${billId}/approve`, { method: 'PATCH' });
        if (!approveRes.ok) {
          const approveJson = await approveRes.json().catch(() => null);
          throw new Error(approveJson?.error?.message || 'Failed to approve vendor bill.');
        }
      }

      await fetchLiveMatches();
    } catch (err) {
      console.error('Failed to approve match and vendor bill:', err);
      alert(err instanceof Error ? err.message : 'Failed to approve vendor bill.');
      await fetchLiveMatches();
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
            {items.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground font-semibold">
                  No match records yet. Log a GRN and vendor bill for a purchase order to start 3-way matching.
                </td>
              </tr>
            )}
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
