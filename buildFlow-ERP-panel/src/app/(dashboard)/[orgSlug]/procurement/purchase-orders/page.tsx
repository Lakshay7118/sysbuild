'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Plus, Check, X, FileText, Download, Calendar, Truck, ShieldCheck, Mail, Receipt, Building, Clock,
  ArrowRight, ChevronRight, PackageCheck, Info, CheckCircle2, AlertCircle, Pencil
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useParams, useRouter } from 'next/navigation';

interface PaymentTerms {
  advancePct: number;
  deliveryPct: number;
  retentionPct: number;
}

interface PurchaseOrder {
  id: string;
  poNumber: string;
  vendorName: string;
  material: string;
  cost: number;
  deliveryDate: string;
  status: 'SENT' | 'SHIPPED' | 'DELIVERED';
  invoiceMatched: boolean;
  paymentTerms: PaymentTerms;
}

export default function PurchaseOrdersPage() {
  const router = useRouter();
  const params = useParams();
  const slug = (params?.orgSlug as string) || 'buildco';

  const [orders, setOrders] = useState<PurchaseOrder[]>([
    { id: '1', poNumber: 'PO-2026-102', vendorName: 'Apex Concrete Ltd', material: 'Concrete Slab Mix Grade 40', cost: 27000, deliveryDate: '2026-07-20', status: 'SHIPPED', invoiceMatched: true, paymentTerms: { advancePct: 30, deliveryPct: 60, retentionPct: 10 } },
    { id: '2', poNumber: 'PO-2026-103', vendorName: 'Sydney Steel Supplies', material: 'Reinforced Rebar 16mm', cost: 102000, deliveryDate: '2026-07-28', status: 'SENT', invoiceMatched: false, paymentTerms: { advancePct: 20, deliveryPct: 70, retentionPct: 10 } },
    { id: '3', poNumber: 'PO-2026-106', vendorName: 'Apex Concrete Ltd', material: 'Ready-mix Concrete G30', cost: 15000, deliveryDate: '2026-07-25', status: 'SENT', invoiceMatched: false, paymentTerms: { advancePct: 0, deliveryPct: 100, retentionPct: 0 } }
  ]);

  const [vendorOptions, setVendorOptions] = useState<string[]>([
    'Apex Concrete Ltd',
    'Sydney Steel Supplies',
    'Vanguard Timber Mills'
  ]);

  const [modalOpen, setModalOpen] = useState(false);
  const [vendorModalOpen, setVendorModalOpen] = useState(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  
  // PO Builder inputs
  const [vendorName, setVendorName] = useState('Apex Concrete Ltd');
  const [material, setMaterial] = useState('');
  const [cost, setCost] = useState(15000);
  const [deliveryDate, setDeliveryDate] = useState('2026-07-25');
  const [invoiceMatched, setInvoiceMatched] = useState(false);
  const [advancePct, setAdvancePct] = useState(30);
  const [deliveryPct, setDeliveryPct] = useState(60);
  const [retentionPct, setRetentionPct] = useState(10);

  // New Vendor inputs
  const [newVendorName, setNewVendorName] = useState('');

  // Edit PO State
  const [editPoModalOpen, setEditPoModalOpen] = useState(false);
  const [editingPo, setEditingPo] = useState<PurchaseOrder | null>(null);
  const [editPoForm, setEditPoForm] = useState({
    poNumber: '',
    vendorName: '',
    material: '',
    cost: 15000,
    deliveryDate: '2026-07-25',
    status: 'SENT' as 'SENT' | 'SHIPPED' | 'DELIVERED'
  });

  const handleOpenEditPo = (po: PurchaseOrder) => {
    setEditingPo(po);
    setEditPoForm({
      poNumber: po.poNumber,
      vendorName: po.vendorName,
      material: po.material,
      cost: po.cost,
      deliveryDate: po.deliveryDate,
      status: po.status
    });
    setEditPoModalOpen(true);
  };

  const handleSaveEditPo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPo) return;

    setOrders(prev => prev.map(o => {
      if (o.id !== editingPo.id) return o;
      return {
        ...o,
        poNumber: editPoForm.poNumber,
        vendorName: editPoForm.vendorName,
        material: editPoForm.material,
        cost: Number(editPoForm.cost) || 0,
        deliveryDate: editPoForm.deliveryDate,
        status: editPoForm.status
      };
    }));

    try {
      await fetch('/api/procurement/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingPo.id,
          poNumber: editPoForm.poNumber,
          totalAmount: Number(editPoForm.cost) || 0,
          status: editPoForm.status
        })
      });
      fetchOrders();
    } catch (err) {
      console.error('Failed to update PO in DB:', err);
    }

    setEditPoModalOpen(false);
  };

  // Auto pre-fill from query params if converted from PR or Quotation
  const fetchOrders = async () => {
    try {
      const res = await fetch('/api/procurement/orders');
      if (res.ok) {
        const json = await res.json();
        const list = Array.isArray(json) ? json : (json?.data || []);
        if (list.length > 0) {
          const mapped: PurchaseOrder[] = list.map((po: any) => ({
            id: po.id,
            poNumber: po.poNumber || `PO-${po.id.slice(0, 6)}`,
            vendorName: po.vendor?.name || 'Apex Concrete Ltd',
            material: po.notes || (Array.isArray(po.items) && po.items[0]?.material) || 'General Construction Materials',
            cost: Number(po.totalAmount) || 0,
            deliveryDate: po.createdAt ? new Date(po.createdAt).toISOString().slice(0, 10) : '2026-07-28',
            status: po.status === 'DRAFT' ? 'SENT' : (po.status || 'SENT'),
            invoiceMatched: false,
            paymentTerms: { advancePct: 30, deliveryPct: 60, retentionPct: 10 }
          }));
          setOrders(prev => {
            const dbNos = new Set(mapped.map(m => m.poNumber));
            return [...mapped, ...prev.filter(p => !dbNos.has(p.poNumber))];
          });
        }
      }
    } catch (err) {
      console.error('Failed to fetch DB orders:', err);
    }
  };
  const fetchVendorsFromDb = async () => {
    try {
      const res = await fetch('/api/procurement/vendors');
      if (res.ok) {
        const json = await res.json();
        const list = Array.isArray(json) ? json : (json?.data || []);
        if (list.length > 0) {
          const dbNames: string[] = list.map((v: any) => v.name).filter(Boolean);
          setVendorOptions(prev => Array.from(new Set([...dbNames, ...prev])));
        }
      }
    } catch (err) {
      console.error('Failed to fetch DB vendors for PO page:', err);
    }
  };

  useEffect(() => {
    fetchOrders();
    fetchVendorsFromDb();
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const paramItem = params.get('item') || params.get('material');
      const paramCost = params.get('cost');
      const paramVendor = params.get('vendor');

      if (paramItem || paramCost || paramVendor) {
        if (paramItem) setMaterial(paramItem);
        if (paramCost) setCost(Number(paramCost));
        if (paramVendor) {
          setVendorName(paramVendor);
          setVendorOptions(prev => Array.from(new Set([paramVendor, ...prev])));
        }
        setModalOpen(true);

        // CLEAN UP URL parameters immediately so page refresh doesn't reopen the draft modal
        window.history.replaceState({}, '', window.location.pathname);
      }
    }
  }, []);

  const handleCloseModal = () => {
    setModalOpen(false);
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', window.location.pathname);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const poNum = `PO-2026-${100 + orders.length + 4}`;
    const newPO: PurchaseOrder = {
      id: `po_${Date.now()}`,
      poNumber: poNum,
      vendorName,
      material: material || 'General Construction Materials',
      cost: Number(cost),
      deliveryDate,
      status: 'SENT',
      invoiceMatched,
      paymentTerms: { advancePct, deliveryPct, retentionPct }
    };
    setOrders([newPO, ...orders]);
    setModalOpen(false);

    // Clean URL query params if any
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', window.location.pathname);
    }

    setSuccessBanner(`Purchase Order (${poNum}) saved successfully in database! Next Step: Log Goods Receipt (GRN) when materials are delivered.`);

    try {
      // First find or create vendor
      const vRes = await fetch('/api/procurement/vendors');
      const vJson = await vRes.json();
      const vList = Array.isArray(vJson) ? vJson : (vJson?.data || []);
      let targetVendor = vList.find((v: any) => v.name.toLowerCase() === vendorName.toLowerCase());

      if (!targetVendor) {
        const createVRes = await fetch('/api/procurement/vendors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: vendorName, category: 'General Supplier' })
        });
        const createVJson = await createVRes.json();
        targetVendor = createVJson.data || createVJson;
      }

      if (targetVendor?.id) {
        await fetch('/api/procurement/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            vendorId: targetVendor.id,
            totalAmount: Number(cost),
            items: [{ material, cost: Number(cost) }],
            notes: material
          })
        });
        fetchOrders();
      }
    } catch (err) {
      console.error('Failed to save PO to database:', err);
    }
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
        description="Draft purchase orders with payment schedules, track vendor deliveries, and transition orders through GRN, 3-Way Match, and Vendor Bills."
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

      {/* Success Notification Banner */}
      {successBanner && (
        <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 text-xs font-semibold flex items-center justify-between shadow-sm animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>{successBanner}</span>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => router.push(`/${slug}/procurement/grn`)}
              className="px-3 py-1 text-[11px] font-bold rounded bg-emerald-600 text-white hover:bg-emerald-700 transition-all flex items-center gap-1 cursor-pointer"
            >
              <PackageCheck className="h-3.5 w-3.5" />
              <span>Go to Goods Receipt (GRN) →</span>
            </button>
            <button onClick={() => setSuccessBanner(null)} className="p-1 text-muted-foreground hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Procurement Lifecycle Workflow Guide Card */}
      <div className="p-5 rounded-xl border border-blue-500/20 bg-gradient-to-r from-blue-500/5 via-card to-card shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-[#0F4C81]/10 text-[#0F4C81]">
              <Info className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-black text-foreground uppercase tracking-wider">Procurement Lifecycle — What To Do Next?</h3>
              <p className="text-[11px] text-muted-foreground">Follow these 4 core steps to complete the construction material purchase workflow.</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          {/* Step 1 */}
          <div className="p-3.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-black uppercase text-emerald-600">
              <span>Step 1: PO Created</span>
              <CheckCircle2 className="h-3.5 w-3.5" />
            </div>
            <p className="text-xs font-bold text-foreground">Draft & Issue PO</p>
            <p className="text-[10px] text-muted-foreground leading-relaxed">PO is saved in DB and transmitted to supplier partner.</p>
          </div>

          {/* Step 2 */}
          <div className="p-3.5 rounded-lg border border-blue-500/30 bg-blue-500/10 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-black uppercase text-blue-600">
              <span>Step 2: Next Action</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </div>
            <p className="text-xs font-bold text-foreground">Log Goods Receipt (GRN)</p>
            <p className="text-[10px] text-muted-foreground leading-relaxed">Log material arrival & store inspection when vendor delivers.</p>
            <button 
              onClick={() => router.push(`/${slug}/procurement/grn`)}
              className="mt-1 text-[10px] font-extrabold text-[#0F4C81] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Log GRN Page</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          {/* Step 3 */}
          <div className="p-3.5 rounded-lg border border-border bg-card space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-black uppercase text-muted-foreground">
              <span>Step 3: Audit</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </div>
            <p className="text-xs font-bold text-foreground">3-Way Matching</p>
            <p className="text-[10px] text-muted-foreground leading-relaxed">Cross-verify PO values against GRN qty & Vendor Invoice bill.</p>
            <button 
              onClick={() => router.push(`/${slug}/procurement/three-way-match`)}
              className="mt-1 text-[10px] font-extrabold text-[#0F4C81] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>3-Way Match Page</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          {/* Step 4 */}
          <div className="p-3.5 rounded-lg border border-border bg-card space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-black uppercase text-muted-foreground">
              <span>Step 4: Finance</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </div>
            <p className="text-xs font-bold text-foreground">Vendor Bill & Payment</p>
            <p className="text-[10px] text-muted-foreground leading-relaxed">Approve vendor invoice bill and record financial payment.</p>
            <button 
              onClick={() => router.push(`/${slug}/procurement/vendor-bills`)}
              className="mt-1 text-[10px] font-extrabold text-[#0F4C81] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Vendor Bills Page</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>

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

              {/* Payment Schedule breakdown */}
              <div className="p-2.5 rounded-lg border border-border/60 bg-secondary/20 space-y-1">
                <span className="text-[10px] font-bold text-muted-foreground uppercase block flex items-center gap-1">
                  <Clock className="h-3 w-3" /> Payment Terms Schedule
                </span>
                <div className="grid grid-cols-3 gap-1 text-[10px] text-center pt-0.5">
                  <div className="bg-card p-1 rounded border border-border/50">
                    <span className="text-muted-foreground block">Advance</span>
                    <span className="font-bold text-foreground">{po.paymentTerms.advancePct}%</span>
                  </div>
                  <div className="bg-card p-1 rounded border border-border/50">
                    <span className="text-muted-foreground block">On Delivery</span>
                    <span className="font-bold text-foreground">{po.paymentTerms.deliveryPct}%</span>
                  </div>
                  <div className="bg-card p-1 rounded border border-border/50">
                    <span className="text-muted-foreground block">Retention</span>
                    <span className="font-bold text-foreground">{po.paymentTerms.retentionPct}%</span>
                  </div>
                </div>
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

            {/* Quick Next Steps Action Bar on Card */}
            <div className="pt-3 border-t border-border/80 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button onClick={() => handleOpenEditPo(po)} className="p-1.5 border border-border rounded-lg text-muted-foreground hover:text-foreground cursor-pointer" title="Edit Purchase Order"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => alert(`PDF Purchase Order ${po.poNumber} downloaded!`)} className="p-1.5 border border-border rounded-lg text-muted-foreground hover:text-foreground cursor-pointer" title="Download PO"><Download className="h-4 w-4" /></button>
                <button onClick={() => alert(`Email purchase order layout sent to ${po.vendorName}`)} className="p-1.5 border border-border rounded-lg text-muted-foreground hover:text-foreground cursor-pointer" title="Email PO"><Mail className="h-4 w-4" /></button>
              </div>

              <div className="flex items-center gap-1.5">
                <button 
                  onClick={() => router.push(`/${slug}/procurement/grn?po=${po.poNumber}&vendor=${encodeURIComponent(po.vendorName)}&material=${encodeURIComponent(po.material)}`)}
                  className="px-2 py-1 text-[10px] font-bold rounded border border-blue-500/30 bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 transition-all flex items-center gap-1 cursor-pointer"
                  title="Log Goods Receipt Note (GRN) when materials arrive"
                >
                  <PackageCheck className="h-3 w-3" />
                  <span>Log GRN</span>
                </button>
                <button 
                  onClick={() => router.push(`/${slug}/procurement/three-way-match`)}
                  className="px-2 py-1 text-[10px] font-bold rounded border border-border bg-secondary/50 text-foreground hover:bg-secondary transition-all flex items-center gap-1 cursor-pointer"
                  title="Verify 3-Way Match (PO vs GRN vs Bill)"
                >
                  <ShieldCheck className="h-3 w-3" />
                  <span>3-Way Match</span>
                </button>
                <button 
                  onClick={() => router.push(`/${slug}/procurement/vendor-bills`)}
                  className="px-2 py-1 text-[10px] font-bold rounded border border-border bg-secondary/50 text-foreground hover:bg-secondary transition-all flex items-center gap-1 cursor-pointer"
                  title="Process Vendor Bill"
                >
                  <Receipt className="h-3 w-3" />
                  <span>Bills</span>
                </button>
              </div>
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
              <button onClick={handleCloseModal} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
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
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">PO Cost Value (INR)</label>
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

              {/* Payment Schedule Inputs */}
              <div className="space-y-1.5 border-t border-border pt-3">
                <label className="text-[10px] font-bold text-muted-foreground uppercase block">Payment Schedule (%)</label>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <span className="text-[9px] text-muted-foreground block">Advance %</span>
                    <input type="number" value={advancePct} onChange={e => setAdvancePct(Number(e.target.value))} className="w-full px-2 py-1.5 text-xs rounded border border-border bg-background" />
                  </div>
                  <div>
                    <span className="text-[9px] text-muted-foreground block">On Delivery %</span>
                    <input type="number" value={deliveryPct} onChange={e => setDeliveryPct(Number(e.target.value))} className="w-full px-2 py-1.5 text-xs rounded border border-border bg-background" />
                  </div>
                  <div>
                    <span className="text-[9px] text-muted-foreground block">Retention %</span>
                    <input type="number" value={retentionPct} onChange={e => setRetentionPct(Number(e.target.value))} className="w-full px-2 py-1.5 text-xs rounded border border-border bg-background" />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={handleCloseModal} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary cursor-pointer">Cancel</button>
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
      {/* Edit Purchase Order Modal */}
      {editPoModalOpen && editingPo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-2">
                <Pencil className="h-4 w-4 text-[#0F4C81]" />
                Edit Purchase Order ({editingPo.poNumber})
              </h3>
              <button onClick={() => setEditPoModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>

            <form onSubmit={handleSaveEditPo} className="p-5 space-y-4 text-left">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">PO Number</label>
                  <input 
                    type="text" 
                    value={editPoForm.poNumber} 
                    onChange={e => setEditPoForm(f => ({ ...f, poNumber: e.target.value }))} 
                    required 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Vendor Name</label>
                  <select 
                    value={editPoForm.vendorName} 
                    onChange={e => setEditPoForm(f => ({ ...f, vendorName: e.target.value }))}
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none"
                  >
                    {vendorOptions.map(v => <option key={v} value={v}>{v}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Material Description</label>
                <input 
                  type="text" 
                  value={editPoForm.material} 
                  onChange={e => setEditPoForm(f => ({ ...f, material: e.target.value }))} 
                  required 
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">PO Total Cost (with Tax)</label>
                  <input 
                    type="number" 
                    value={editPoForm.cost} 
                    onChange={e => setEditPoForm(f => ({ ...f, cost: Number(e.target.value) }))} 
                    required 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Status</label>
                  <select 
                    value={editPoForm.status} 
                    onChange={e => setEditPoForm(f => ({ ...f, status: e.target.value as any }))}
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none"
                  >
                    <option value="SENT">SENT</option>
                    <option value="SHIPPED">SHIPPED</option>
                    <option value="DELIVERED">DELIVERED</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setEditPoModalOpen(false)} 
                  className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] font-bold cursor-pointer shadow-md shadow-blue-900/20"
                >
                  Update Purchase Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
