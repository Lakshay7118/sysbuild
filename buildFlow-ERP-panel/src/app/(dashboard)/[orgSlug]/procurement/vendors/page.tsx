'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { authFetch } from '@/lib/auth-fetch';
import { 
  Building, User, Star, MapPin, Mail, Phone, ChevronRight, ShoppingBag, Receipt, DollarSign, Plus, X, RefreshCw, Pencil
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
  const [vendors, setVendors] = useState<VendorProfile[]>([]);
  const [selectedVendor, setSelectedVendor] = useState<VendorProfile | null>(null);
  const [activeTab, setActiveTab] = useState<'profile' | 'materials' | 'history' | 'payments'>('profile');
  const [modalOpen, setModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const activeVendor: VendorProfile = selectedVendor || {
    id: '',
    name: 'No vendor selected',
    rating: 0,
    manager: '',
    email: '',
    phone: '',
    materials: [],
    purchases: [],
    payments: []
  };

  // Form fields for new Vendor
  const [newVendorName, setNewVendorName] = useState('');
  const [newManager, setNewManager] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newMaterials, setNewMaterials] = useState('');

  // Edit Vendor State
  const [editVendorModalOpen, setEditVendorModalOpen] = useState(false);
  const [editVendorForm, setEditVendorForm] = useState({
    name: '',
    rating: 4.5,
    manager: '',
    email: '',
    phone: ''
  });

  const handleOpenEditVendor = (v: VendorProfile) => {
    setEditVendorForm({
      name: v.name,
      rating: v.rating,
      manager: v.manager,
      email: v.email,
      phone: v.phone
    });
    setEditVendorModalOpen(true);
  };

  const handleSaveEditVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVendor) return;
    const updatedVendors = vendors.map(v => {
      if (v.id !== selectedVendor.id) return v;
      return {
        ...v,
        name: editVendorForm.name,
        rating: Number(editVendorForm.rating) || 0,
        manager: editVendorForm.manager,
        email: editVendorForm.email,
        phone: editVendorForm.phone
      };
    });

    setVendors(updatedVendors);
    const cur = updatedVendors.find(v => v.id === selectedVendor.id);
    if (cur) setSelectedVendor(cur);

    try {
      await authFetch('/api/procurement/vendors', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedVendor.id,
          name: editVendorForm.name,
          manager: editVendorForm.manager,
          email: editVendorForm.email,
          phone: editVendorForm.phone,
          rating: Number(editVendorForm.rating) || 0
        })
      });
      fetchVendors();
    } catch (err) {
      console.error('Failed to update Vendor in DB:', err);
    }

    setEditVendorModalOpen(false);
  };

  const fetchVendors = async () => {
    try {
      setIsLoading(true);
      const res = await authFetch('/api/procurement/vendors');
      if (res.ok) {
        const json = await res.json();
        const list = Array.isArray(json) ? json : (json?.data || []);
        if (list.length > 0) {
          const mapped: VendorProfile[] = list.map((v: any) => ({
            id: v.id,
            name: v.name,
            rating: Number(v.rating) || 0,
            manager: v.contactPerson || v.manager || '',
            email: v.email || '',
            phone: v.phone || '',
            materials: Array.isArray(v.materials) && v.materials.length > 0 ? v.materials : (v.category ? [v.category] : []),
            purchases: Array.isArray(v.purchaseOrders) ? v.purchaseOrders.map((p: any) => ({
              code: p.poNumber || `PO-${p.id.slice(0, 6)}`,
              date: p.createdAt ? new Date(p.createdAt).toISOString().slice(0, 10) : '',
              value: Number(p.totalAmount) || 0
            })) : [],
            payments: []
          }));

          setVendors(mapped);
          setSelectedVendor(current => mapped.find(v => v.id === current?.id) || mapped[0] || null);
        } else {
          setVendors([]);
          setSelectedVendor(null);
        }
      }
    } catch (err) {
      console.error('Failed to fetch vendors from DB:', err);
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    fetchVendors();
  }, []);

  const handleAddVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVendorName.trim()) return;

    const created: VendorProfile = {
      id: `v_${Date.now()}`,
      name: newVendorName.trim(),
      rating: 5.0,
      manager: newManager.trim(),
      email: newEmail.trim(),
      phone: newPhone.trim(),
      materials: newMaterials ? newMaterials.split(',').map(m => m.trim()).filter(Boolean) : [],
      purchases: [],
      payments: []
    };

    setVendors([created, ...vendors]);
    setSelectedVendor(created);
    setModalOpen(false);

    try {
      await authFetch('/api/procurement/vendors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: created.name,
          category: created.materials[0] || 'General Supplier',
          contactPerson: created.manager,
          email: created.email,
          phone: created.phone,
        })
      });
      fetchVendors();
    } catch (err) {
      console.error('Failed to save vendor to DB:', err);
    }

    // Reset form
    setNewVendorName('');
    setNewManager('');
    setNewEmail('');
    setNewPhone('');
    setNewMaterials('');
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Vendors Registry & Evaluation Directory"
        description="Verify supplier profile coordinates, rating star checklists, supplied portfolios, and transaction payment histories."
        actions={
          <div className="flex items-center gap-2">
            <button 
              onClick={fetchVendors}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition-all shadow-xs cursor-pointer"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
              <span>Sync DB</span>
            </button>
            <button 
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Vendor</span>
            </button>
          </div>
        }
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Left sidebar list */}
        <div className="p-4 rounded-xl border border-border bg-card/65 flex flex-col h-[500px]">
          <div className="flex items-center justify-between border-b border-border pb-2 mb-3">
            <h4 className="text-xs font-black text-foreground uppercase tracking-wide">Supplier Registry</h4>
            <span className="text-[10px] font-bold text-muted-foreground">{vendors.length} Vendors</span>
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto">
            {vendors.map(v => (
              <div 
                key={v.id} 
                onClick={() => { setSelectedVendor(v); setActiveTab('profile'); }}
                className={cn(
                  "p-3 rounded-lg border text-left cursor-pointer transition-all flex items-center justify-between",
                  activeVendor.id === v.id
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
          <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-[#0F4C81]/15 text-primary flex items-center justify-center font-black text-xs shrink-0">
                {activeVendor.name.charAt(0)}
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-foreground">{activeVendor.name}</h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400 shrink-0" />
                  <span className="text-[10px] text-muted-foreground font-black">{activeVendor.rating} Rating Stars</span>
                </div>
              </div>
            </div>
            <button 
              onClick={() => selectedVendor && handleOpenEditVendor(selectedVendor)}
              disabled={!selectedVendor}
              className="px-3 py-1.5 rounded-lg border border-border bg-secondary/30 hover:bg-secondary text-xs font-bold text-foreground transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit Vendor</span>
            </button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-border text-[9px] font-black uppercase tracking-wider gap-4 pb-2 select-none overflow-x-auto">
            <button onClick={() => setActiveTab('profile')} className={cn("pb-1.5 border-b-2 px-0.5 cursor-pointer", activeTab === 'profile' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Profile</button>
            <button onClick={() => setActiveTab('materials')} className={cn("pb-1.5 border-b-2 px-0.5 cursor-pointer", activeTab === 'materials' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Materials ({activeVendor.materials.length})</button>
            <button onClick={() => setActiveTab('history')} className={cn("pb-1.5 border-b-2 px-0.5 cursor-pointer", activeTab === 'history' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Purchase History</button>
            <button onClick={() => setActiveTab('payments')} className={cn("pb-1.5 border-b-2 px-0.5 cursor-pointer", activeTab === 'payments' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Payments History</button>
          </div>

          {/* Viewport */}
          <div className="flex-1 overflow-y-auto pt-4 text-xs space-y-4">
            {activeTab === 'profile' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1"><User className="h-3 w-3" /> Sales Representative</span>
                    <span className="font-semibold text-foreground block">{activeVendor.manager || '-'}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1"><Building className="h-3 w-3" /> Supplier Type</span>
                    <span className="font-semibold text-foreground block">Registered Vendor Partner</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 pt-3 border-t border-border/80">
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1"><Mail className="h-3 w-3" /> Email Address</span>
                    <span className="font-semibold text-foreground block">{activeVendor.email || '-'}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1"><Phone className="h-3 w-3" /> Telephone Contact</span>
                    <span className="font-semibold text-foreground block">{activeVendor.phone || '-'}</span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'materials' && (
              <div className="space-y-2">
                {activeVendor.materials.length > 0 ? activeVendor.materials.map((m, i) => (
                  <div key={i} className="p-3 border border-border rounded-lg bg-secondary/15 flex items-center justify-between hover:bg-secondary/25 transition-all">
                    <div className="flex items-center gap-2">
                      <ShoppingBag className="h-4.5 w-4.5 text-primary" />
                      <span className="font-bold text-foreground">{m}</span>
                    </div>
                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded border bg-secondary/40 border-border uppercase">Active SKU</span>
                  </div>
                )) : (
                  <p className="text-muted-foreground text-center py-10">No materials recorded yet.</p>
                )}
              </div>
            )}

            {activeTab === 'history' && (
              <div className="space-y-2">
                {activeVendor.purchases.length > 0 ? (
                  activeVendor.purchases.map((p, i) => (
                    <div key={i} className="p-3 border border-border rounded-lg bg-secondary/15 flex items-center justify-between">
                      <div className="space-y-1">
                        <span className="font-bold text-foreground block">PO: {p.code}</span>
                        <span className="text-[9px] text-muted-foreground block">Procurement Value: {formatCurrency(p.value)}</span>
                      </div>
                      <span className="text-[9px] text-muted-foreground font-bold">{p.date}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-muted-foreground text-center py-10">No purchase orders logged yet.</p>
                )}
              </div>
            )}

            {activeTab === 'payments' && (
              <div className="space-y-2">
                {activeVendor.payments.length > 0 ? (
                  activeVendor.payments.map((pay, i) => (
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

      {/* Add Vendor Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-2">
                <Building className="h-4 w-4 text-[#0F4C81]" />
                Register New Vendor Partner
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>

            <form onSubmit={handleAddVendor} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Vendor Company Name</label>
                <input 
                  type="text" 
                  required
                  placeholder="Enter vendor or supplier name"
                  value={newVendorName} 
                  onChange={e => setNewVendorName(e.target.value)} 
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Sales Representative / Manager</label>
                <input 
                  type="text" 
                  placeholder="e.g. Robert Vance"
                  value={newManager} 
                  onChange={e => setNewManager(e.target.value)} 
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Email Address</label>
                  <input 
                    type="email" 
                    placeholder="sales@vendor.com"
                    value={newEmail} 
                    onChange={e => setNewEmail(e.target.value)} 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Phone Number</label>
                  <input 
                    type="text" 
                    placeholder="+61-2-9000-0000"
                    value={newPhone} 
                    onChange={e => setNewPhone(e.target.value)} 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Materials Supplied (Comma Separated)</label>
                <input 
                  type="text" 
                  placeholder="Concrete, Rebar, Cement Bags"
                  value={newMaterials} 
                  onChange={e => setNewMaterials(e.target.value)} 
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                />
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
                  Register Vendor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Edit Vendor Profile Modal */}
      {editVendorModalOpen && selectedVendor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-2">
                <Pencil className="h-4 w-4 text-[#0F4C81]" />
                Edit Vendor Profile ({selectedVendor.name})
              </h3>
              <button onClick={() => setEditVendorModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>

            <form onSubmit={handleSaveEditVendor} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Vendor Company Name</label>
                <input 
                  type="text" 
                  value={editVendorForm.name} 
                  onChange={e => setEditVendorForm(f => ({ ...f, name: e.target.value }))} 
                  required 
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                />
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Sales Manager</label>
                  <input 
                    type="text" 
                    value={editVendorForm.manager} 
                    onChange={e => setEditVendorForm(f => ({ ...f, manager: e.target.value }))} 
                    required 
                    className="w-full px-3 py-2 mt-1.5 rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Rating Stars (0 - 5)</label>
                  <input 
                    type="number" 
                    step="0.1"
                    min="0"
                    max="5"
                    value={editVendorForm.rating} 
                    onChange={e => setEditVendorForm(f => ({ ...f, rating: Number(e.target.value) }))} 
                    required 
                    className="w-full px-3 py-2 mt-1.5 rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Contact Email</label>
                  <input 
                    type="email" 
                    value={editVendorForm.email} 
                    onChange={e => setEditVendorForm(f => ({ ...f, email: e.target.value }))} 
                    required 
                    className="w-full px-3 py-2 mt-1.5 rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Phone Number</label>
                  <input 
                    type="text" 
                    value={editVendorForm.phone} 
                    onChange={e => setEditVendorForm(f => ({ ...f, phone: e.target.value }))} 
                    required 
                    className="w-full px-3 py-2 mt-1.5 rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setEditVendorModalOpen(false)} 
                  className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] font-bold cursor-pointer shadow-md shadow-blue-900/20"
                >
                  Update Vendor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
