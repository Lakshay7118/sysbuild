'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Edit2, Plus, Search, X, ShieldAlert
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface CorporateAsset {
  id: string;
  name: string;
  serial: string;
  purchaseDate: string;
  cost: number;
  warrantyMonths: number;
  depreciationRate: number; // yearly % (straight-line)
  status: 'AVAILABLE' | 'IN_USE' | 'MAINTENANCE' | 'DISPOSED';
  category: string;
  notes?: string;
}

export default function AssetsPage() {
  const [assets, setAssets] = useState<CorporateAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [serial, setSerial] = useState('');
  const [cost, setCost] = useState(0);
  const [purchaseDate, setPurchaseDate] = useState('');
  const [warrantyMonths, setWarrantyMonths] = useState(24);
  const [depreciationRate, setDepreciationRate] = useState(15);
  const [category, setCategory] = useState('ASSET');
  const [status, setStatus] = useState<CorporateAsset['status']>('AVAILABLE');
  const [notes, setNotes] = useState('');

  const fetchAssets = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/resources/assets').catch(() => null);
      if (res && res.ok) {
        const json = await res.json();
        const data = json.data || json;
        if (Array.isArray(data)) {
          const mapped: CorporateAsset[] = data.map((item: any) => ({
            id: item.id,
            name: item.name,
            serial: item.serialNumber,
            purchaseDate: new Date(item.purchaseDate).toISOString().split('T')[0],
            cost: Number(item.acquisitionCost),
            warrantyMonths: item.warrantyMonths,
            depreciationRate: Number(item.depreciationRate),
            status: item.status || 'AVAILABLE',
            category: item.category || 'ASSET',
            notes: item.notes || '',
          }));
          setAssets(mapped);
        }
      }
    } catch (err) {
      console.error('Failed to load assets:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch(editingId ? `/api/resources/assets/${editingId}` : '/api/resources/assets', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          serialNumber: serial,
          category,
          purchaseDate,
          acquisitionCost: cost,
          warrantyMonths,
          depreciationRate,
          status,
          notes: notes || undefined,
        }),
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        if (res.status === 409 || json?.error?.code === 'P2002') {
          alert(`Serial Code "${serial}" already exists in the database. Please enter a unique serial code.`);
          return;
        }
        throw new Error(json?.error?.message || 'Failed to save asset');
      }

      await fetchAssets();
      setModalOpen(false);
    } catch (err) {
      console.error('Failed to save asset:', err);
      setError(err instanceof Error ? err.message : 'Failed to save asset');
      return;
    }
  };

  const openCreate = () => {
    setEditingId(null); setName(''); setSerial(''); setCost(0); setPurchaseDate('');
    setWarrantyMonths(24); setDepreciationRate(15); setCategory('ASSET'); setStatus('AVAILABLE'); setNotes(''); setError(''); setModalOpen(true);
  };

  const openEdit = (asset: CorporateAsset) => {
    setEditingId(asset.id); setName(asset.name); setSerial(asset.serial); setCost(asset.cost); setPurchaseDate(asset.purchaseDate);
    setWarrantyMonths(asset.warrantyMonths); setDepreciationRate(asset.depreciationRate); setCategory(asset.category); setStatus(asset.status); setNotes(asset.notes || ''); setError(''); setModalOpen(true);
  };

  const archiveAsset = async (id: string) => {
    if (!window.confirm('Mark this asset as disposed?')) return;
    const response = await fetch(`/api/resources/assets/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'DISPOSED' }) });
    const payload = await response.json().catch(() => null);
    if (!response.ok) { setError(payload?.error?.message || 'Failed to dispose asset'); return; }
    await fetchAssets();
  };

  const getWarrantyExpiry = (asset: CorporateAsset) => {
    const pDate = new Date(asset.purchaseDate);
    pDate.setMonth(pDate.getMonth() + asset.warrantyMonths);
    return pDate.toISOString().split('T')[0];
  };

  const getWarrantyStatus = (asset: CorporateAsset) => {
    const expiry = new Date(getWarrantyExpiry(asset));
    return expiry > new Date() ? 'ACTIVE' : 'EXPIRED';
  };

  const getDepreciatedValue = (asset: CorporateAsset) => {
    const yearsDiff = (new Date().getTime() - new Date(asset.purchaseDate).getTime()) / (1000 * 60 * 60 * 24 * 365.25);
    const totalDepPercentage = Math.min(100, asset.depreciationRate * Math.max(0, yearsDiff));
    return asset.cost * (1 - totalDepPercentage / 100);
  };

  const filteredAssets = assets.filter((asset) => {
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch = !query || `${asset.name} ${asset.serial} ${asset.category}`.toLowerCase().includes(query);
    return matchesSearch && (statusFilter === 'ALL' || asset.status === statusFilter);
  });

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Asset Register & Depreciation Desk"
        description="Onboard company capital assets, track straight-line depreciation values, and check warranty coverages."
        actions={
          <button 
            onClick={openCreate}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
          >
            <Plus className="h-4 w-4" />
            <span>Onboard Asset</span>
          </button>
        }
      />
      {error && <div className="border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600">{error}</div>}
      <div className="flex flex-col gap-3 sm:flex-row"><label className="relative flex-1"><Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" /><input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search assets by name, serial, or category" className="w-full rounded-lg border border-border bg-card py-2 pl-9 pr-3 text-xs" /></label><select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="rounded-lg border border-border bg-card px-3 py-2 text-xs"><option value="ALL">All statuses</option><option value="AVAILABLE">Available</option><option value="IN_USE">In use</option><option value="MAINTENANCE">Maintenance</option><option value="DISPOSED">Disposed</option></select></div>

      {/* Grid List */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Asset Name</th>
              <th className="p-4">Serial Code</th>
              <th className="p-4">Purchase Date</th>
              <th className="p-4 text-right">Acquisition Cost</th>
              <th className="p-4">Warranty Expiry</th>
              <th className="p-4">Warranty State</th>
              <th className="p-4 text-right">Depreciation Rate</th>
              <th className="p-4 text-right">Net Book Value</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filteredAssets.length === 0 && (
              <tr>
                <td colSpan={10} className="p-8 text-center text-muted-foreground font-semibold">
                  No assets found. Onboard an asset to begin the resource register.
                </td>
              </tr>
            )}
            {filteredAssets.map((a) => {
              const currentVal = getDepreciatedValue(a);
              const warrantyState = getWarrantyStatus(a);

              return (
                <tr key={a.id} className="hover:bg-secondary/15 transition-all">
                  <td className="p-4 font-bold text-foreground">{a.name}</td>
                  <td className="p-4 font-medium text-muted-foreground">{a.serial}</td>
                  <td className="p-4">{a.purchaseDate}</td>
                  <td className="p-4 text-right font-semibold">{formatCurrency(a.cost)}</td>
                  <td className="p-4 font-semibold text-foreground">{getWarrantyExpiry(a)}</td>
                  <td className="p-4">
                    <span className={cn(
                      "text-[9px] font-black px-2 py-0.5 rounded border uppercase",
                      warrantyState === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 'bg-red-500/10 text-red-600 border-red-500/20'
                    )}>{warrantyState}</span>
                  </td>
                  <td className="p-4 text-right text-red-500 font-bold">-{a.depreciationRate}% / Yr</td>
                  <td className="p-4 text-right font-black text-primary">{formatCurrency(currentVal)}</td>
                  <td className="p-4"><span className="text-[9px] font-black px-2 py-0.5 rounded border uppercase">{a.status.replace('_', ' ')}</span></td>
                  <td className="p-4 text-right"><button onClick={() => openEdit(a)} title="Edit asset" className="p-1.5 rounded hover:bg-secondary"><Edit2 className="h-3.5 w-3.5" /></button><button onClick={() => archiveAsset(a.id)} title="Dispose asset" className="p-1.5 rounded hover:bg-red-500/10 text-red-600"><ShieldAlert className="h-3.5 w-3.5" /></button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add Asset Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">{editingId ? 'Edit Asset' : 'Register Asset'}</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Asset Name</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Serial Reference</label>
                  <input type="text" value={serial} onChange={e => setSerial(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Purchase Date</label>
                  <input type="date" value={purchaseDate} onChange={e => setPurchaseDate(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Cost ($)</label>
                  <input type="number" min="0.01" step="0.01" value={cost} onChange={e => setCost(Number(e.target.value))} required className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Warranty (Mo)</label>
                  <input type="number" value={warrantyMonths} onChange={e => setWarrantyMonths(Number(e.target.value))} required className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Depreciation (%)</label>
                  <input type="number" value={depreciationRate} onChange={e => setDepreciationRate(Number(e.target.value))} required className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4"><label className="text-[10px] font-bold text-muted-foreground uppercase">Category<select value={category} onChange={e => setCategory(e.target.value)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background"><option value="ASSET">General Asset</option><option value="FLEET">Fleet</option><option value="MACHINERY">Machinery</option></select></label><label className="text-[10px] font-bold text-muted-foreground uppercase">Status<select value={status} onChange={e => setStatus(e.target.value as CorporateAsset['status'])} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background"><option value="AVAILABLE">Available</option><option value="IN_USE">In use</option><option value="MAINTENANCE">Maintenance</option><option value="DISPOSED">Disposed</option></select></label></div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase block">Notes<textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background" /></label>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">{editingId ? 'Save Changes' : 'Onboard'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
