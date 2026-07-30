'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Plus, Check, X, ClipboardList, AlertCircle, ShoppingCart, User, Archive, Layers, ShieldCheck, RefreshCw, Search, Filter, Pencil
} from 'lucide-react';
import { cn } from '@/lib/utils';

import { useParams, useRouter } from 'next/navigation';

interface PurchaseRequest {
  id: string;
  item: string;
  quantity: number;
  unit: string;
  cost: number;
  requestedBy: string;
  project: string;
  boqItemId?: string;
  boqItemCode?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'ORDERED';
}

interface ApprovedBoqOption {
  id: string;
  code: string;
  description: string;
  unit: string;
  rate: number;
  approvedQty: number;
  usedQty: number;
  projectId?: string;
}

export default function PurchaseRequestsPage() {
  const router = useRouter();
  const params = useParams();
  const slug = (params?.orgSlug as string) || 'buildco';

  const [requests, setRequests] = useState<PurchaseRequest[]>([
    { id: '1', item: 'Structural Steel Columns', quantity: 24, unit: 'Pieces', cost: 12000, requestedBy: 'John Oakridge', project: 'Metro Tower Construction', boqItemId: 'boq_101', boqItemCode: 'BOQ-STEEL-01', status: 'PENDING' },
    { id: '2', item: 'Ready-mix Concrete (Grade 40)', quantity: 180, unit: 'm3', cost: 27000, requestedBy: 'Dave Miller', project: 'Metro Tower Construction', boqItemId: 'boq_102', boqItemCode: 'BOQ-CONC-02', status: 'APPROVED' },
    { id: '3', item: 'Deformed Rebar 16mm', quantity: 85, unit: 'Tons', cost: 102000, requestedBy: 'Sarah Connor', project: 'Metro Tower Construction', boqItemId: 'boq_103', boqItemCode: 'BOQ-REBAR-03', status: 'PENDING' }
  ]);

  const [approvedBoqs, setApprovedBoqs] = useState<ApprovedBoqOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedBoqId, setSelectedBoqId] = useState<string>('');
  const [item, setItem] = useState('');
  const [quantity, setQuantity] = useState(10);
  const [unit, setUnit] = useState('Bags');
  const [cost, setCost] = useState(150);
  const [project, setProject] = useState('Metro Tower Construction');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Table Filtering States
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [boqFilter, setBoqFilter] = useState<'ALL' | 'LINKED' | 'UNLINKED'>('ALL');

  // Edit PR State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingPr, setEditingPr] = useState<PurchaseRequest | null>(null);
  const [editForm, setEditForm] = useState({
    item: '',
    quantity: 10,
    unit: 'Bags',
    cost: 150,
    project: 'Metro Tower Construction'
  });

  const handleOpenEdit = (r: PurchaseRequest) => {
    setEditingPr(r);
    setEditForm({
      item: r.item,
      quantity: r.quantity,
      unit: r.unit,
      cost: r.cost,
      project: r.project
    });
    setEditModalOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPr) return;

    setRequests(prev => prev.map(r => {
      if (r.id !== editingPr.id) return r;
      return {
        ...r,
        item: editForm.item,
        quantity: editForm.quantity,
        unit: editForm.unit,
        cost: editForm.cost,
        project: editForm.project
      };
    }));

    try {
      await fetch('/api/procurement', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingPr.id,
          itemName: editForm.item,
          quantity: editForm.quantity,
          estimatedCost: editForm.cost,
          unit: editForm.unit
        })
      });
      fetchAllData();
    } catch (err) {
      console.error('Failed to update PR in DB:', err);
    }

    setEditModalOpen(false);
  };

  // Load live DB data for Requests and Approved BOQ items
  const fetchAllData = async () => {
    try {
      setIsLoading(true);
      const [reqRes, boqRes] = await Promise.all([
        fetch('/api/procurement'),
        fetch('/api/boq')
      ]);

      const reqJson = await reqRes.json();
      const boqJson = await boqRes.json();

      let activeRequests: PurchaseRequest[] = [];
      const reqList = Array.isArray(reqJson) ? reqJson : (reqJson?.data || []);
      if (reqList.length > 0) {
        activeRequests = reqList.map((r: any) => ({
          id: r.id,
          item: r.itemName || r.item || 'Material Item',
          quantity: Number(r.quantity) || 0,
          unit: r.unit || 'Units',
          cost: Number(r.estimatedCost) || 0,
          requestedBy: r.requestedBy ? `${r.requestedBy.firstName || ''} ${r.requestedBy.lastName || ''}`.trim() : 'Sarah Connor',
          project: r.project?.name || 'Metro Tower Construction',
          boqItemId: r.boqItemId || undefined,
          boqItemCode: r.boqItem?.code || (r.boqItemId ? 'BOQ-LINKED' : undefined),
          status: (r.status === 'PENDING_APPROVAL' || !r.status) ? 'PENDING' : r.status
        }));
        setRequests(activeRequests);
      }

      const rawBoqList = Array.isArray(boqJson) ? boqJson : (boqJson?.data || []);
      if (rawBoqList.length > 0) {
        const approvedOnly = rawBoqList
          .filter((b: any) => String(b.status).toUpperCase() === 'APPROVED')
          .map((b: any) => {
            // Calculate sum of used quantity from existing active requests for this BOQ item
            const used = activeRequests
              .filter(r => r.boqItemId === b.id && r.status !== 'REJECTED')
              .reduce((sum, r) => sum + r.quantity, 0);

            return {
              id: b.id,
              code: b.code || 'BOQ-ITEM',
              description: b.description || 'BOQ Line Item',
              unit: b.unit || 'Units',
              rate: Number(b.rate) || 0,
              approvedQty: Number(b.quantity) || 0,
              usedQty: used,
              projectId: b.projectId
            };
          });

        setApprovedBoqs(approvedOnly);
      }
    } catch (err) {
      console.error('Error fetching procurement database data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Handle selection of BOQ Item from dropdown
  const handleBoqSelect = (boqId: string) => {
    setSelectedBoqId(boqId);
    setValidationError(null);

    const boq = approvedBoqs.find(b => b.id === boqId);
    if (boq) {
      setItem(boq.description);
      setUnit(boq.unit);
      const remainingQty = boq.approvedQty - boq.usedQty;
      const initialQty = Math.max(1, Math.min(10, remainingQty));
      setQuantity(initialQty);
      setCost(initialQty * boq.rate);
    }
  };

  // Recalculate cost when quantity changes
  const handleQuantityChange = (newQty: number) => {
    setQuantity(newQty);
    setValidationError(null);

    const boq = approvedBoqs.find(b => b.id === selectedBoqId);
    if (boq) {
      setCost(newQty * boq.rate);
      const remaining = boq.approvedQty - boq.usedQty;
      if (newQty > remaining) {
        setValidationError(`Requested quantity (${newQty} ${boq.unit}) exceeds remaining approved BOQ budget (${remaining} ${boq.unit})`);
      }
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();

    const boq = approvedBoqs.find(b => b.id === selectedBoqId);
    if (boq) {
      const remaining = boq.approvedQty - boq.usedQty;
      if (quantity > remaining) {
        setValidationError(`Cannot submit: requested quantity (${quantity}) exceeds remaining BOQ limit (${remaining} ${boq.unit})`);
        return;
      }
    }

    const newReq: PurchaseRequest = {
      id: `req_${Date.now()}`,
      item,
      quantity,
      unit,
      cost,
      requestedBy: 'Sarah Connor',
      project,
      boqItemId: selectedBoqId || undefined,
      boqItemCode: boq?.code || undefined,
      status: 'PENDING'
    };

    // Optimistic UI update
    setRequests([newReq, ...requests]);
    setModalOpen(false);

    try {
      const res = await fetch('/api/procurement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boqItemId: selectedBoqId || undefined,
          itemName: item,
          quantity: Number(quantity),
          unit,
          estimatedCost: Number(cost),
          notes: `Linked to BOQ Item ${boq?.code || ''}`
        })
      });

      const json = await res.json();
      if (!res.ok) {
        setValidationError(json.error?.message || 'Backend validation error saving request to database');
        setModalOpen(true);
      } else {
        fetchAllData();
      }
    } catch (err: any) {
      console.error('Failed to save Purchase Request to database:', err);
    }
  };

  const handleApproval = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    setRequests(prev => prev.map(r => r.id === id ? { ...r, status } : r));

    try {
      await fetch('/api/procurement', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status })
      });
      fetchAllData();
    } catch (err) {
      console.error('Failed to update request status in DB:', err);
    }
  };

  const handleConvertToPo = async (req: PurchaseRequest) => {
    try {
      setIsLoading(true);

      // Find or create default vendor in DB
      const vRes = await fetch('/api/procurement/vendors');
      const vJson = await vRes.json();
      const vList = Array.isArray(vJson) ? vJson : (vJson?.data || []);
      let targetVendor = vList[0];

      if (!targetVendor) {
        const createVRes = await fetch('/api/procurement/vendors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'Apex Concrete Ltd', category: 'General Supplier' })
        });
        const createVJson = await createVRes.json();
        targetVendor = createVJson.data || createVJson;
      }

      if (targetVendor?.id) {
        // Auto-create Purchase Order in DB
        await fetch('/api/procurement/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            vendorId: targetVendor.id,
            totalAmount: Number(req.cost),
            items: [{ material: req.item, quantity: req.quantity, unit: req.unit, cost: req.cost }],
            notes: req.item
          })
        });
      }

      // Update PR status in DB and UI
      await fetch('/api/procurement', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: req.id, status: 'ORDERED' })
      });
      setRequests(prev => prev.map(r => r.id === req.id ? { ...r, status: 'ORDERED' as any } : r));

      // Navigate to PO page
      router.push(`/${slug}/procurement/purchase-orders?item=${encodeURIComponent(req.item)}&cost=${req.cost}&vendor=${encodeURIComponent(targetVendor?.name || 'Apex Concrete Ltd')}`);
    } catch (err) {
      console.error('Failed to convert PR to PO:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Filter requests table
  const filteredRequests = requests.filter(r => {
    const matchesSearch = r.item.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          r.project.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (r.boqItemCode && r.boqItemCode.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
    const matchesBoq = boqFilter === 'ALL' || (boqFilter === 'LINKED' ? !!r.boqItemId : !r.boqItemId);

    return matchesSearch && matchesStatus && matchesBoq;
  });

  // Approved BOQ items with remaining budget for modal selection
  const availableBoqOptions = approvedBoqs.filter(b => (b.approvedQty - b.usedQty) > 0);

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Material Requisition & Purchase Requests"
        description="Raise construction materials purchase requests linked directly to approved BOQ line items and run manager approval workflows."
        actions={
          <div className="flex items-center gap-2">
            <button 
              onClick={fetchAllData}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition-all shadow-xs cursor-pointer"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
              <span>Sync DB</span>
            </button>
            <button 
              onClick={() => { 
                setSelectedBoqId('');
                setItem(''); 
                setQuantity(10); 
                setCost(150); 
                setValidationError(null);
                setModalOpen(true); 
              }}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Request Material</span>
            </button>
          </div>
        }
      />

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl border border-border bg-card shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by material item, project or BOQ code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-[#0F4C81]"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto overflow-x-auto">
          <div className="flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs font-semibold text-muted-foreground">BOQ Link:</span>
            <select
              value={boqFilter}
              onChange={(e) => setBoqFilter(e.target.value as any)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none"
            >
              <option value="ALL">All Items</option>
              <option value="LINKED">Linked to BOQ</option>
              <option value="UNLINKED">Unlinked</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none"
            >
              <option value="ALL">All Status</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid of active requests */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">BOQ Link</th>
              <th className="p-4">Requested Item</th>
              <th className="p-4 text-right">Quantity</th>
              <th className="p-4">Unit</th>
              <th className="p-4 text-right">Estimated Cost</th>
              <th className="p-4">Project Workspace</th>
              <th className="p-4">Requested By</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Approval Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filteredRequests.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-8 text-center text-muted-foreground italic">
                  No matching purchase requests found.
                </td>
              </tr>
            ) : (
              filteredRequests.map((r) => (
                <tr key={r.id} className="hover:bg-secondary/15 transition-all">
                  <td className="p-4 font-bold">
                    {r.boqItemCode ? (
                      <span className="text-[9px] font-black px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 uppercase flex items-center gap-1 w-max">
                        <Layers className="w-3 h-3" />
                        {r.boqItemCode}
                      </span>
                    ) : (
                      <span className="text-[9px] text-muted-foreground italic">Unlinked</span>
                    )}
                  </td>
                  <td className="p-4 font-bold text-foreground">
                    <div className="flex items-center gap-2">
                      <ShoppingCart className="h-4 w-4 text-primary shrink-0" />
                      <span>{r.item}</span>
                    </div>
                  </td>
                  <td className="p-4 text-right font-semibold">{r.quantity.toLocaleString()}</td>
                  <td className="p-4 text-muted-foreground">{r.unit}</td>
                  <td className="p-4 text-right font-bold">{formatCurrency(r.cost)}</td>
                  <td className="p-4 font-medium text-foreground">{r.project}</td>
                  <td className="p-4 text-muted-foreground">{r.requestedBy}</td>
                  <td className="p-4">
                    <span className={cn(
                      "text-[9px] font-black px-2 py-0.5 rounded border uppercase",
                      r.status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' :
                      r.status === 'REJECTED' ? 'bg-red-500/10 text-red-600 border-red-500/20' :
                      'bg-secondary border-border text-muted-foreground'
                    )}>{r.status}</span>
                  </td>
                  <td className="p-4 text-right space-x-1.5">
                    <button
                      onClick={() => handleOpenEdit(r)}
                      className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-all border border-border inline-flex items-center gap-0.5 cursor-pointer"
                      title="Edit Request"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    {r.status === 'PENDING' ? (
                      <>
                        <button 
                          onClick={() => handleApproval(r.id, 'APPROVED')}
                          className="p-1 rounded hover:bg-emerald-500/15 text-emerald-600 transition-all border border-emerald-500/25 inline-flex items-center gap-0.5 cursor-pointer"
                          title="Approve Request"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button 
                          onClick={() => handleApproval(r.id, 'REJECTED')}
                          className="p-1 rounded hover:bg-red-500/15 text-red-600 transition-all border border-red-500/25 inline-flex items-center gap-0.5 cursor-pointer"
                          title="Reject Request"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : r.status === 'APPROVED' ? (
                      <button
                        onClick={() => handleConvertToPo(r)}
                        className="px-2.5 py-1 rounded bg-[#0F4C81] text-white hover:bg-[#0C3B65] text-[10px] font-bold transition-all inline-flex items-center gap-1 shadow-xs cursor-pointer"
                      >
                        <ShoppingCart className="h-3 w-3" />
                        <span>Convert to PO →</span>
                      </button>
                    ) : r.status === 'ORDERED' ? (
                      <span className="text-[10px] text-emerald-600 font-bold italic">Converted to PO</span>
                    ) : (
                      <span className="text-[10px] text-muted-foreground font-bold italic">Rejected</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Request Material Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#0F4C81]" />
                Raise Purchase Request
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>

            <form onSubmit={handleCreate} className="p-5 space-y-4 text-left">
              {/* BOQ LINK DROPDOWN - FILTERED TO APPROVED & AVAILABLE BOQS */}
              <div className="p-3 rounded-lg border border-blue-500/30 bg-blue-500/10 space-y-1.5">
                <label className="text-[10px] font-extrabold text-blue-400 uppercase tracking-wide flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5" />
                    Link Approved BOQ Line Item (Filtered)
                  </span>
                  <span className="text-[9px] text-blue-300 font-semibold">
                    {availableBoqOptions.length} Approved Available
                  </span>
                </label>
                
                <select 
                  value={selectedBoqId} 
                  onChange={e => handleBoqSelect(e.target.value)} 
                  className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-[#0F4C81]"
                >
                  <option value="">-- Select Approved BOQ Line Item --</option>
                  {availableBoqOptions.map(boq => {
                    const remaining = boq.approvedQty - boq.usedQty;
                    return (
                      <option key={boq.id} value={boq.id}>
                        [{boq.code}] {boq.description} — Avail: {remaining} {boq.unit} (Rate: ${boq.rate})
                      </option>
                    );
                  })}
                </select>

                {selectedBoqId && (() => {
                  const selectedBoq = approvedBoqs.find(b => b.id === selectedBoqId);
                  if (!selectedBoq) return null;
                  const remaining = selectedBoq.approvedQty - selectedBoq.usedQty;
                  return (
                    <div className="text-[10px] text-blue-300 font-medium flex items-center justify-between pt-1">
                      <span>Approved Budget Limit: <strong>{selectedBoq.approvedQty} {selectedBoq.unit}</strong></span>
                      <span>Remaining Available: <strong className="text-emerald-400">{remaining} {selectedBoq.unit}</strong></span>
                    </div>
                  );
                })()}
              </div>

              {/* Validation Warning Alert */}
              {validationError && (
                <div className="p-2.5 rounded-md border border-red-500/30 bg-red-500/10 text-red-400 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{validationError}</span>
                </div>
              )}

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Material Item Name</label>
                <input 
                  type="text" 
                  value={item} 
                  onChange={e => setItem(e.target.value)} 
                  required 
                  placeholder="e.g. TMT Steel Reinforcement Bars"
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Requisition Quantity</label>
                  <input 
                    type="number" 
                    min="1"
                    value={quantity} 
                    onChange={e => handleQuantityChange(Number(e.target.value))} 
                    required 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Unit (e.g. Bags, Tons)</label>
                  <input 
                    type="text" 
                    value={unit} 
                    onChange={e => setUnit(e.target.value)} 
                    required 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Estimated Value ($)</label>
                  <input 
                    type="number" 
                    value={cost} 
                    onChange={e => setCost(Number(e.target.value))} 
                    required 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Target Project</label>
                  <select 
                    value={project} 
                    onChange={e => setProject(e.target.value)} 
                    className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none"
                  >
                    <option value="Metro Tower Construction">Metro Tower Construction</option>
                    <option value="Vanguard Office Refit">Vanguard Office Refit</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setModalOpen(false)} 
                  className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] font-bold cursor-pointer shadow-md shadow-blue-900/20"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Edit Purchase Request Modal */}
      {editModalOpen && editingPr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-2">
                <Pencil className="h-4 w-4 text-[#0F4C81]" />
                Edit Purchase Request
              </h3>
              <button onClick={() => setEditModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Material Item Name</label>
                <input 
                  type="text" 
                  value={editForm.item} 
                  onChange={e => setEditForm(f => ({ ...f, item: e.target.value }))} 
                  required 
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Requisition Quantity</label>
                  <input 
                    type="number" 
                    min="1"
                    value={editForm.quantity} 
                    onChange={e => setEditForm(f => ({ ...f, quantity: Number(e.target.value) }))} 
                    required 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Unit</label>
                  <input 
                    type="text" 
                    value={editForm.unit} 
                    onChange={e => setEditForm(f => ({ ...f, unit: e.target.value }))} 
                    required 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Estimated Total Cost</label>
                  <input 
                    type="number" 
                    value={editForm.cost} 
                    onChange={e => setEditForm(f => ({ ...f, cost: Number(e.target.value) }))} 
                    required 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Project</label>
                  <input 
                    type="text" 
                    value={editForm.project} 
                    onChange={e => setEditForm(f => ({ ...f, project: e.target.value }))} 
                    required 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setEditModalOpen(false)} 
                  className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] font-bold cursor-pointer shadow-md shadow-blue-900/20"
                >
                  Update Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
