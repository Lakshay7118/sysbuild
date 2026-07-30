'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import {
  Receipt, Plus, Check, X, CreditCard, Calendar, Building, Eye, AlertCircle, RefreshCw
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface VendorBill {
  id: string;
  billNumber: string;
  poNumber: string;
  vendorName: string;
  amount: number;
  tax: number;
  totalAmount: number;
  dueDate: string;
  status: 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED';
  paidAt?: string;
}

const initialBills: VendorBill[] = [
  {
    id: '1',
    billNumber: 'BILL-20260720-001',
    poNumber: 'PO-2026-102',
    vendorName: 'Apex Concrete Ltd',
    amount: 27000,
    tax: 4860,
    totalAmount: 31860,
    dueDate: '2026-08-20',
    status: 'PAID',
    paidAt: '2026-07-22',
  },
  {
    id: '2',
    billNumber: 'BILL-20260728-002',
    poNumber: 'PO-2026-103',
    vendorName: 'Sydney Steel Supplies',
    amount: 102000,
    tax: 18360,
    totalAmount: 120360,
    dueDate: '2026-08-28',
    status: 'PENDING',
  },
  {
    id: '3',
    billNumber: 'BILL-20260725-003',
    poNumber: 'PO-2026-106',
    vendorName: 'Vanguard Timber Mills',
    amount: 18500,
    tax: 3330,
    totalAmount: 21830,
    dueDate: '2026-08-25',
    status: 'APPROVED',
  },
];

export default function VendorBillsPage() {
  const [bills, setBills] = useState<VendorBill[]>(initialBills);
  const [showModal, setShowModal] = useState(false);
  const [selectedBill, setSelectedBill] = useState<VendorBill | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [form, setForm] = useState({
    poNumber: 'PO-2026-103',
    vendorName: 'Sydney Steel Supplies',
    amount: '102000',
    tax: '18360',
    dueDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  });

  const fetchBills = async () => {
    try {
      setIsLoading(true);
      const [billRes, poRes, recRes] = await Promise.all([
        fetch('/api/procurement/bills'),
        fetch('/api/procurement/orders'),
        fetch('/api/procurement/receipts')
      ]);

      const billJson = billRes.ok ? await billRes.json() : [];
      const poJson = poRes.ok ? await poRes.json() : [];
      const recJson = recRes.ok ? await recRes.json() : [];

      const dbBills = Array.isArray(billJson) ? billJson : (billJson?.data || []);
      const dbPOs = Array.isArray(poJson) ? poJson : (poJson?.data || []);
      const dbReceipts = Array.isArray(recJson) ? recJson : (recJson?.data || []);

      let fetchedMapped: VendorBill[] = [];

      // Auto-create bill in DB if a PO exists without a vendor_bills record
      if (dbPOs.length > 0) {
        for (const po of dbPOs) {
          const hasBill = dbBills.some((b: any) => b.purchaseOrderId === po.id || b.purchaseOrder?.poNumber === po.poNumber);
          if (!hasBill && po.vendorId) {
            try {
              const amt = Number(po.totalAmount) || 15000;
              await fetch('/api/procurement/bills', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  vendorId: po.vendorId,
                  purchaseOrderId: po.id,
                  amount: amt,
                  tax: Math.round(amt * 0.18),
                  dueDate: new Date(Date.now() + 30 * 86400000).toISOString()
                })
              });
            } catch (e) {
              console.error('Error auto-creating DB bill:', e);
            }
          }
        }

        // Re-fetch bills from DB after auto-creation
        const reRes = await fetch('/api/procurement/bills');
        if (reRes.ok) {
          const reJson = await reRes.json();
          const reList = Array.isArray(reJson) ? reJson : (reJson?.data || []);
          if (reList.length > 0) {
            fetchedMapped = reList.map((b: any) => ({
              id: b.id,
              billNumber: b.billNumber || `BILL-${b.id.slice(0, 6)}`,
              poNumber: b.purchaseOrder?.poNumber || b.poNumber || 'PO-2026-103',
              vendorName: b.vendor?.name || b.vendorName || 'Supplier Partner',
              amount: Number(b.amount) || 0,
              tax: Number(b.tax) || 0,
              totalAmount: Number(b.totalAmount) || (Number(b.amount) + Number(b.tax || 0)),
              dueDate: b.dueDate ? new Date(b.dueDate).toISOString().slice(0, 10) : '2026-08-28',
              status: b.status || 'PENDING',
              paidAt: b.paidAt ? new Date(b.paidAt).toISOString().slice(0, 10) : undefined,
            }));
          }
        }
      } else if (dbBills.length > 0) {
        fetchedMapped = dbBills.map((b: any) => ({
          id: b.id,
          billNumber: b.billNumber || `BILL-${b.id.slice(0, 6)}`,
          poNumber: b.purchaseOrder?.poNumber || b.poNumber || 'PO-2026-103',
          vendorName: b.vendor?.name || b.vendorName || 'Supplier Partner',
          amount: Number(b.amount) || 0,
          tax: Number(b.tax) || 0,
          totalAmount: Number(b.totalAmount) || (Number(b.amount) + Number(b.tax || 0)),
          dueDate: b.dueDate ? new Date(b.dueDate).toISOString().slice(0, 10) : '2026-08-28',
          status: b.status || 'PENDING',
          paidAt: b.paidAt ? new Date(b.paidAt).toISOString().slice(0, 10) : undefined,
        }));
      }

      if (fetchedMapped.length > 0) {
        setBills(prev => {
          const poNos = new Set(fetchedMapped.map(b => b.poNumber));
          return [...fetchedMapped, ...prev.filter(b => !poNos.has(b.poNumber))];
        });
      }
    } catch (err) {
      console.error('Failed to fetch DB bills:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBills();
  }, []);

  const handleCreateBill = async () => {
    const amt = Number(form.amount) || 0;
    const taxAmt = Number(form.tax) || 0;
    const newBill: VendorBill = {
      id: String(Date.now()),
      billNumber: `BILL-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(bills.length + 1).padStart(3, '0')}`,
      poNumber: form.poNumber,
      vendorName: form.vendorName,
      amount: amt,
      tax: taxAmt,
      totalAmount: amt + taxAmt,
      dueDate: form.dueDate,
      status: 'PENDING',
    };
    setBills([newBill, ...bills]);
    setShowModal(false);

    try {
      // Find or create vendor
      const vRes = await fetch('/api/procurement/vendors');
      const vJson = await vRes.json();
      const vList = Array.isArray(vJson) ? vJson : (vJson?.data || []);
      let targetVendor = vList.find((v: any) => v.name.toLowerCase() === form.vendorName.toLowerCase());

      if (!targetVendor) {
        const createVRes = await fetch('/api/procurement/vendors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: form.vendorName, category: 'General Supplier' })
        });
        const createVJson = await createVRes.json();
        targetVendor = createVJson.data || createVJson;
      }

      if (targetVendor?.id) {
        await fetch('/api/procurement/bills', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            vendorId: targetVendor.id,
            amount: amt,
            tax: taxAmt,
            dueDate: new Date(form.dueDate).toISOString()
          })
        });
        fetchBills();
      }
    } catch (err) {
      console.error('Failed to save vendor bill to database:', err);
    }
  };

  const updateBillStatus = async (id: string, status: VendorBill['status']) => {
    setBills(prev => prev.map(b => b.id === id ? {
      ...b,
      status,
      paidAt: status === 'PAID' ? new Date().toISOString().slice(0, 10) : b.paidAt
    } : b));
    if (selectedBill?.id === id) {
      setSelectedBill(prev => prev ? { ...prev, status, paidAt: status === 'PAID' ? new Date().toISOString().slice(0, 10) : prev.paidAt } : null);
    }

    try {
      if (status === 'APPROVED') {
        await fetch(`/api/procurement/bills/${id}/approve`, { method: 'PATCH' });
      } else if (status === 'PAID') {
        await fetch(`/api/procurement/bills/${id}/pay`, { method: 'PATCH' });
      }
      fetchBills();
    } catch (err) {
      console.error('Failed to update bill status in DB:', err);
    }
  };

  const statusStyle = {
    PENDING: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
    APPROVED: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
    PAID: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
    REJECTED: 'bg-red-500/10 text-red-600 border-red-500/20',
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Vendor Bills & Invoices"
        description="Manage incoming vendor invoices, match them against purchase orders, and process payments."
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={fetchBills}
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
              <span>Add Vendor Bill</span>
            </button>
          </div>
        }
      />

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="p-4 rounded-xl border border-amber-500/20 bg-card shadow-sm flex items-center gap-4">
          <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-500 shrink-0">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Pending Bills</p>
            <p className="text-xl font-black text-amber-600 mt-0.5">
              {formatCurrency(bills.filter(b => b.status === 'PENDING').reduce((sum, b) => sum + b.totalAmount, 0))}
            </p>
          </div>
        </div>
        <div className="p-4 rounded-xl border border-blue-500/20 bg-card shadow-sm flex items-center gap-4">
          <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500 shrink-0">
            <Check className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Approved for Payment</p>
            <p className="text-xl font-black text-blue-600 mt-0.5">
              {formatCurrency(bills.filter(b => b.status === 'APPROVED').reduce((sum, b) => sum + b.totalAmount, 0))}
            </p>
          </div>
        </div>
        <div className="p-4 rounded-xl border border-emerald-500/20 bg-card shadow-sm flex items-center gap-4">
          <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0">
            <CreditCard className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Paid This Month</p>
            <p className="text-xl font-black text-emerald-600 mt-0.5">
              {formatCurrency(bills.filter(b => b.status === 'PAID').reduce((sum, b) => sum + b.totalAmount, 0))}
            </p>
          </div>
        </div>
      </div>

      {/* Bills Table */}
      <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
        <table className="w-full text-xs">
          <thead className="border-b border-border bg-secondary/30">
            <tr>
              {['Bill No.', 'PO Reference', 'Vendor Name', 'Net Amount', 'Tax (GST)', 'Total Payable', 'Due Date', 'Status', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left font-black text-muted-foreground uppercase tracking-wide text-[10px]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {bills.map(b => (
              <tr key={b.id} className="hover:bg-secondary/20 transition-colors">
                <td className="px-4 py-3 font-bold text-foreground">{b.billNumber}</td>
                <td className="px-4 py-3 text-muted-foreground">{b.poNumber}</td>
                <td className="px-4 py-3 text-foreground font-semibold">{b.vendorName}</td>
                <td className="px-4 py-3 text-foreground">{formatCurrency(b.amount)}</td>
                <td className="px-4 py-3 text-muted-foreground">{formatCurrency(b.tax)}</td>
                <td className="px-4 py-3 font-black text-foreground">{formatCurrency(b.totalAmount)}</td>
                <td className="px-4 py-3 text-muted-foreground">{b.dueDate}</td>
                <td className="px-4 py-3">
                  <span className={cn('text-[9px] font-black px-2 py-0.5 rounded border uppercase', statusStyle[b.status])}>
                    {b.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => setSelectedBill(b)} className="p-1.5 rounded border border-border hover:bg-secondary text-muted-foreground hover:text-foreground transition-all cursor-pointer" title="View Details">
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    {b.status === 'PENDING' && (
                      <button onClick={() => updateBillStatus(b.id, 'APPROVED')} className="px-2 py-1 rounded bg-blue-600 text-white text-[10px] font-bold hover:bg-blue-700 transition-all cursor-pointer">
                        Approve
                      </button>
                    )}
                    {b.status === 'APPROVED' && (
                      <button onClick={() => updateBillStatus(b.id, 'PAID')} className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-bold hover:bg-emerald-700 transition-all cursor-pointer">
                        Pay Bill
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Bill Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg mx-4 p-6 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black flex items-center gap-2"><Receipt className="h-4 w-4 text-[#0F4C81]" /> Add Vendor Invoice</h3>
              <button onClick={() => setShowModal(false)} className="p-1 rounded hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wide text-[10px]">PO Reference</label>
                  <input value={form.poNumber} onChange={e => setForm(f => ({ ...f, poNumber: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]" />
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wide text-[10px]">Vendor Name</label>
                  <input value={form.vendorName} onChange={e => setForm(f => ({ ...f, vendorName: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wide text-[10px]">Net Amount (INR)</label>
                  <input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value, tax: String(Math.round(Number(e.target.value) * 0.18)) }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]" />
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wide text-[10px]">Tax / GST (18%)</label>
                  <input type="number" value={form.tax} onChange={e => setForm(f => ({ ...f, tax: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]" />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground uppercase tracking-wide text-[10px]">Payment Due Date</label>
                <input type="date" value={form.dueDate} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]" />
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={() => setShowModal(false)} className="flex-1 py-2 rounded-lg border border-border text-xs font-bold text-muted-foreground hover:bg-secondary cursor-pointer">Cancel</button>
              <button onClick={handleCreateBill} className="flex-1 py-2 rounded-lg bg-[#0F4C81] text-white text-xs font-bold hover:bg-[#0C3B65] cursor-pointer">Save Vendor Bill</button>
            </div>
          </div>
        </div>
      )}

      {/* Bill View Detail Modal */}
      {selectedBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black">{selectedBill.billNumber}</h3>
              <button onClick={() => setSelectedBill(null)} className="p-1 rounded hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-3 text-xs border border-border rounded-xl p-4 bg-secondary/10">
              <div className="flex justify-between"><span className="text-muted-foreground font-bold">PO Reference:</span><span className="font-bold">{selectedBill.poNumber}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground font-bold">Vendor Name:</span><span>{selectedBill.vendorName}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground font-bold">Net Amount:</span><span>{formatCurrency(selectedBill.amount)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground font-bold">GST Amount:</span><span>{formatCurrency(selectedBill.tax)}</span></div>
              <div className="flex justify-between border-t border-border pt-2"><span className="font-bold text-foreground">Total Payable:</span><span className="font-black text-foreground">{formatCurrency(selectedBill.totalAmount)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground font-bold">Due Date:</span><span>{selectedBill.dueDate}</span></div>
              {selectedBill.paidAt && <div className="flex justify-between"><span className="text-muted-foreground font-bold">Paid On:</span><span className="text-emerald-600 font-bold">{selectedBill.paidAt}</span></div>}
            </div>
            {selectedBill.status === 'PENDING' && (
              <button onClick={() => updateBillStatus(selectedBill.id, 'APPROVED')} className="w-full py-2.5 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-all cursor-pointer">
                Approve Vendor Bill
              </button>
            )}
            {selectedBill.status === 'APPROVED' && (
              <button onClick={() => updateBillStatus(selectedBill.id, 'PAID')} className="w-full py-2.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-all cursor-pointer">
                Mark as Paid
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
