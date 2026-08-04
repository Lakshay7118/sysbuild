'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Plus, X, ShieldAlert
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
}

export default function AssetsPage() {
  const [assets, setAssets] = useState<CorporateAsset[]>([
    { id: '1', name: 'Scaffolding Pack V3', serial: 'SCF-90112-A', purchaseDate: '2025-01-10', cost: 45000, warrantyMonths: 24, depreciationRate: 10 },
    { id: '2', name: 'Commercial Concrete Mixer 300L', serial: 'CMX-1120-X', purchaseDate: '2024-06-15', cost: 18500, warrantyMonths: 12, depreciationRate: 15 },
    { id: '3', name: 'Digital Total Station Surveyor', serial: 'SUR-0045-D', purchaseDate: '2025-03-20', cost: 9500, warrantyMonths: 36, depreciationRate: 20 }
  ]);
  const [loading, setLoading] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [serial, setSerial] = useState('');
  const [cost, setCost] = useState(5000);
  const [purchaseDate, setPurchaseDate] = useState('2026-07-17');
  const [warrantyMonths, setWarrantyMonths] = useState(24);
  const [depreciationRate, setDepreciationRate] = useState(15);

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
          }));
          setAssets(mapped);
        }
      }
    } catch (err) {
      console.warn('API Offline or loading initial defaults:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const newAsset: CorporateAsset = {
      id: `asset_${Date.now()}`,
      name,
      serial,
      cost,
      purchaseDate,
      warrantyMonths,
      depreciationRate
    };

    try {
      const res = await fetch('/api/resources/assets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          serialNumber: serial,
          category: 'ASSET',
          purchaseDate,
          acquisitionCost: cost,
          warrantyMonths,
          depreciationRate,
        }),
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        if (res.status === 409 || json?.error?.code === 'P2002') {
          alert(`Serial Code "${serial}" already exists in the database. Please enter a unique serial code.`);
          return;
        }
      }

      fetchAssets();
    } catch (err) {
      setAssets([newAsset, ...assets]);
    }
    setModalOpen(false);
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

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Asset Register & Depreciation Desk"
        description="Onboard company capital assets, track straight-line depreciation values, and check warranty coverages."
        actions={
          <button 
            onClick={() => { setName(''); setSerial(''); setCost(5000); setModalOpen(true); }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
          >
            <Plus className="h-4 w-4" />
            <span>Onboard Asset</span>
          </button>
        }
      />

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
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {assets.length === 0 && (
              <tr>
                <td colSpan={8} className="p-8 text-center text-muted-foreground font-semibold">
                  No assets found. Onboard an asset to begin the resource register.
                </td>
              </tr>
            )}
            {assets.map((a) => {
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
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Register Asset</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4 text-left">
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
                  <input type="number" value={cost} onChange={e => setCost(Number(e.target.value))} required className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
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
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">Onboard</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
