'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { authFetch } from '@/lib/auth-fetch';
import { 
  Building, ChevronRight, X, ArrowLeftRight, Plus, RefreshCw, Warehouse as WarehouseIcon, Pencil
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Warehouse {
  id: string;
  name: string;
  site: string;
  manager: string;
  bins: string[]; // code slots
  stock: Array<{ item: string; bin: string; qty: number; unit?: string }>;
}

interface TransferLog {
  id: string;
  transferNo: string;
  fromDepot: string;
  toDepot: string;
  item: string;
  qty: number;
  date: string;
  status: 'DISPATCHED' | 'IN_TRANSIT' | 'RECEIVED';
}

export default function WarehousePage() {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState<Warehouse | null>(null);
  const [transfers, setTransfers] = useState<TransferLog[]>([]);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [binModalOpen, setBinModalOpen] = useState(false);
  const [depotModalOpen, setDepotModalOpen] = useState(false);
  const [editStockModalOpen, setEditStockModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Transfer inputs
  const [fromWarehouse, setFromWarehouse] = useState('');
  const [toWarehouse, setToWarehouse] = useState('');
  const [selectedItem, setSelectedItem] = useState('');
  const [transferQty, setTransferQty] = useState(0);

  // Bin inputs
  const [newBinCode, setNewBinCode] = useState('');

  // Depot inputs
  const [newDepotName, setNewDepotName] = useState('');
  const [newDepotSite, setNewDepotSite] = useState('');
  const [newDepotManager, setNewDepotManager] = useState('');

  // Edit Stock inputs
  const [editingStockItem, setEditingStockItem] = useState<{ item: string; bin: string; qty: number; unit?: string } | null>(null);
  const [editQty, setEditQty] = useState('');
  const [editBin, setEditBin] = useState('');

  const activeWarehouse: Warehouse = selectedWarehouse || {
    id: '',
    name: 'No warehouse selected',
    site: '',
    manager: '',
    bins: [],
    stock: [],
  };

  const fetchDbWarehouses = async () => {
    try {
      setIsLoading(true);
      const [wRes, rRes, itemRes, binRes, transferRes] = await Promise.all([
        authFetch('/api/procurement/warehouses'),
        authFetch('/api/procurement/receipts'),
        authFetch('/api/procurement/items?limit=500'),
        authFetch('/api/procurement/warehouse-bins'),
        authFetch('/api/procurement/warehouse-transfers')
      ]);

      const wJson = wRes.ok ? await wRes.json() : [];
      const rJson = rRes.ok ? await rRes.json() : [];
      const itemJson = itemRes.ok ? await itemRes.json() : [];
      const binJson = binRes.ok ? await binRes.json() : [];
      const transferJson = transferRes.ok ? await transferRes.json() : [];

      const dbWarehouses = Array.isArray(wJson) ? wJson : (wJson?.data || []);
      const dbReceipts = Array.isArray(rJson) ? rJson : (rJson?.data || []);
      const dbItems = Array.isArray(itemJson) ? itemJson : (itemJson?.data || []);
      const dbBins = Array.isArray(binJson) ? binJson : (binJson?.data || []);
      const dbTransfers = Array.isArray(transferJson) ? transferJson : (transferJson?.data || []);

      if (dbWarehouses.length > 0) {
        const binsByWarehouse = new Map<string, string[]>();
        dbBins.forEach((bin: any) => {
          if (!bin.warehouseId || !bin.code) return;
          binsByWarehouse.set(bin.warehouseId, [...(binsByWarehouse.get(bin.warehouseId) || []), bin.code]);
        });

        const stockByWarehouse = new Map<string, Warehouse['stock']>();
        const addStock = (warehouseId: string, item: string, qty: number, unit = '', bin = '') => {
          if (!warehouseId || !item || qty <= 0) return;

          const currentStock = stockByWarehouse.get(warehouseId) || [];
          const existing = currentStock.find(s => s.item === item && s.bin === bin && (s.unit || '') === unit);

          if (existing) {
            existing.qty += qty;
          } else {
            currentStock.push({ item, bin, qty, unit });
          }

          stockByWarehouse.set(warehouseId, currentStock);
        };

        dbItems.forEach((item: any) => {
          addStock(
            item.warehouseId || item.warehouse?.id,
            item.itemName || item.name || '',
            Number(item.stockLevel) || 0,
            item.unit || ''
          );
        });

        dbReceipts
          .filter((r: any) => r.status === 'ACCEPTED')
          .forEach((receipt: any) => {
            const items = Array.isArray(receipt.items) ? receipt.items : [];
            const receiptWarehouseId = receipt.warehouseId || receipt.warehouse?.id || dbWarehouses[0]?.id;

            items.forEach((item: any) => {
              addStock(
                item.warehouseId || item.warehouse?.id || receiptWarehouseId,
                item.description || item.material || receipt.purchaseOrder?.notes || '',
                Number(item.receivedQty || item.quantity || 0),
                item.unit || ''
              );
            });
          });

        const mapped: Warehouse[] = dbWarehouses.map((w: any) => ({
          id: w.id,
          name: w.name,
          site: w.location || '',
          manager: w.manager || '',
          bins: binsByWarehouse.get(w.id) || [],
          stock: [
            ...(Array.isArray(w.stock) ? w.stock : []),
            ...(stockByWarehouse.get(w.id) || []),
          ],
        }));

        setWarehouses(mapped);
        setSelectedWarehouse(current => mapped.find(w => w.id === current?.id) || mapped[0] || null);
        setFromWarehouse(current => current || mapped[0]?.id || '');
        setToWarehouse(current => current || mapped[1]?.id || mapped[0]?.id || '');
        setSelectedItem(current => current || mapped[0]?.stock[0]?.item || '');
        setTransfers(dbTransfers.map((transfer: any) => ({
          id: transfer.id,
          transferNo: transfer.transferNo || '',
          fromDepot: transfer.fromDepot || '',
          toDepot: transfer.toDepot || '',
          item: transfer.itemName || transfer.item || '',
          qty: Number(transfer.quantity) || 0,
          date: transfer.date ? new Date(transfer.date).toISOString().slice(0, 10) : '',
          status: transfer.status || 'DISPATCHED',
        })));
      } else {
        setWarehouses([]);
        setSelectedWarehouse(null);
        setTransfers([]);
      }
    } catch (err) {
      console.error('Failed to fetch DB warehouses:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDbWarehouses();
  }, []);

  const saveWarehousesToStorage = (updatedW: Warehouse[], updatedT?: TransferLog[]) => {
    setWarehouses(updatedW);
    const target = updatedW.find(w => w.id === selectedWarehouse?.id) || updatedW[0] || null;
    setSelectedWarehouse(target);
    if (updatedT) setTransfers(updatedT);
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fromWarehouse === toWarehouse) {
      alert('Source and destination warehouses must be different!');
      return;
    }

    const srcW = warehouses.find(w => w.id === fromWarehouse);
    const destW = warehouses.find(w => w.id === toWarehouse);
    if (!srcW || !destW) return;

    const updatedWarehouses = warehouses.map(w => {
      if (w.id === fromWarehouse) {
        return {
          ...w,
          stock: w.stock.map(s => s.item === selectedItem ? { ...s, qty: Math.max(0, s.qty - Number(transferQty)) } : s)
        };
      }
      if (w.id === toWarehouse) {
        const existingStock = w.stock.find(s => s.item === selectedItem);
        if (existingStock) {
          return {
            ...w,
            stock: w.stock.map(s => s.item === selectedItem ? { ...s, qty: s.qty + Number(transferQty) } : s)
          };
        } else {
          return {
            ...w,
            stock: [...w.stock, { item: selectedItem, bin: w.bins[0] || 'A-101', qty: Number(transferQty) }]
          };
        }
      }
      return w;
    });

    const newTransfer: TransferLog = {
      id: String(Date.now()),
      transferNo: `TRF-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(transfers.length + 1).padStart(3, '0')}`,
      fromDepot: srcW.name,
      toDepot: destW.name,
      item: selectedItem,
      qty: Number(transferQty),
      date: new Date().toISOString().slice(0, 10),
      status: 'RECEIVED'
    };

    const updatedTransfers = [newTransfer, ...transfers];
    saveWarehousesToStorage(updatedWarehouses, updatedTransfers);

    setTransferModalOpen(false);

    try {
      await authFetch('/api/procurement/warehouse-transfers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromWarehouseId: fromWarehouse,
          toWarehouseId: toWarehouse,
          itemName: selectedItem,
          quantity: Number(transferQty),
          status: 'RECEIVED',
        }),
      });
      fetchDbWarehouses();
    } catch (err) {
      console.error('Failed to save warehouse transfer:', err);
    }
  };

  const handleAddBin = async () => {
    if (!newBinCode.trim()) return;
    const code = newBinCode.trim().toUpperCase();
    const updatedW = warehouses.map(w => {
      if (w.id !== selectedWarehouse?.id) return w;
      if (w.bins.includes(code)) return w;
      return { ...w, bins: [...w.bins, code] };
    });
    saveWarehousesToStorage(updatedW);
    setNewBinCode('');
    setBinModalOpen(false);

    if (selectedWarehouse?.id) {
      try {
        await authFetch('/api/procurement/warehouse-bins', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            warehouseId: selectedWarehouse.id,
            code,
          }),
        });
        fetchDbWarehouses();
      } catch (err) {
        console.error('Failed to save warehouse bin:', err);
      }
    }
  };

  const handleAddDepot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDepotName.trim()) return;

    const newW: Warehouse = {
      id: String(Date.now()),
      name: newDepotName.trim(),
      site: newDepotSite.trim(),
      manager: newDepotManager.trim(),
      bins: [],
      stock: []
    };

    const updatedW = [...warehouses, newW];
    saveWarehousesToStorage(updatedW);
    setSelectedWarehouse(newW);
    setDepotModalOpen(false);

    try {
      const codeStr = `WH-${newDepotName.trim().replace(/[^a-zA-Z]/g, '').substring(0, 6).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
      await authFetch('/api/procurement/warehouses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: codeStr,
          name: newDepotName.trim(),
          location: newDepotSite.trim()
        })
      });
      fetchDbWarehouses();
    } catch (err) {
      console.error('Failed to post warehouse to DB:', err);
    }

    setNewDepotName('');
    setNewDepotSite('');
    setNewDepotManager('');
  };

  const openEditStockModal = (s: { item: string; bin: string; qty: number; unit?: string }) => {
    setEditingStockItem(s);
    setEditQty(String(s.qty));
    setEditBin(s.bin);
    setEditStockModalOpen(true);
  };

  const handleSaveEditedStock = () => {
    if (!editingStockItem) return;

    const updatedW = warehouses.map(w => {
      if (w.id !== selectedWarehouse?.id) return w;
      return {
        ...w,
        stock: w.stock.map(s => s.item === editingStockItem.item ? { ...s, qty: Number(editQty) || 0, bin: editBin } : s)
      };
    });

    saveWarehousesToStorage(updatedW);
    setEditStockModalOpen(false);
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Warehouses & Stock Transfer Manager"
        description="Verify active depots warehouses list, manage bin storage location tags, and dispatch stock transfers."
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={fetchDbWarehouses}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition-all shadow-xs cursor-pointer"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
              <span>Sync DB</span>
            </button>
            <button 
              onClick={() => setDepotModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition-all shadow-xs cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Depot</span>
            </button>
            <button 
              onClick={() => setTransferModalOpen(true)}
              disabled={warehouses.length < 2 || !warehouses.some(w => w.stock.length > 0)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] disabled:opacity-40 transition-all shadow-md cursor-pointer"
            >
              <ArrowLeftRight className="h-4 w-4" />
              <span>Transfer Stock</span>
            </button>
          </div>
        }
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Left side list */}
        <div className="p-4 rounded-xl border border-border bg-card/65 flex flex-col h-[480px]">
          <h4 className="text-xs font-black text-foreground uppercase tracking-wide mb-3 border-b border-border pb-2 flex items-center justify-between">
            <span>Active Depots</span>
            <span className="text-[10px] text-muted-foreground">{warehouses.length} Yards</span>
          </h4>
          <div className="flex-1 space-y-2 overflow-y-auto">
            {warehouses.map(w => (
              <div 
                key={w.id} 
                onClick={() => setSelectedWarehouse(w)}
                className={cn(
                  "p-3 rounded-lg border text-left cursor-pointer transition-all flex items-center justify-between",
                  selectedWarehouse?.id === w.id
                    ? "border-primary bg-primary/5 shadow-sm font-bold" 
                    : "border-border hover:bg-secondary/15"
                )}
              >
                <div className="space-y-0.5 max-w-[80%]">
                  <span className="text-xs font-bold text-foreground block truncate">{w.name}</span>
                  <span className="text-[10px] text-muted-foreground block truncate">PM: {w.manager}</span>
                </div>
                <ChevronRight className={cn("h-4 w-4 text-muted-foreground", selectedWarehouse?.id === w.id && "text-primary")} />
              </div>
            ))}
            {warehouses.length === 0 && (
              <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs font-semibold text-muted-foreground">
                No warehouses found. Add a depot to begin.
              </div>
            )}
          </div>
        </div>

        {/* Right side detail */}
        <div className="md:col-span-2 space-y-6">
          <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
            <div className="flex items-start justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                  <Building className="h-4 w-4 text-primary" /> {activeWarehouse.name}
                </h3>
                <span className="text-[10px] text-muted-foreground block font-bold mt-0.5">{activeWarehouse.site}</span>
              </div>
              <button onClick={() => setBinModalOpen(true)} disabled={!selectedWarehouse} className="px-3 py-1.5 rounded border border-border bg-secondary/30 hover:bg-secondary disabled:opacity-40 text-xs font-bold text-foreground transition-all cursor-pointer">
                + Add Bin Tag
              </button>
            </div>

            {/* Storage Bins */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide block">Configured Storage Bins</span>
              <div className="flex flex-wrap gap-2">
                {activeWarehouse.bins.map(b => (
                  <span key={b} className="px-2.5 py-1 rounded bg-secondary/20 border border-border text-[11px] font-bold text-foreground">
                    📍 {b}
                  </span>
                ))}
                {activeWarehouse.bins.length === 0 && (
                  <span className="text-xs font-semibold text-muted-foreground">No bin tags configured.</span>
                )}
              </div>
            </div>

            {/* Current Stock Inventory */}
            <div className="space-y-2 border-t border-border pt-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide block">Depot Stock Inventory</span>
              </div>
              <table className="w-full text-xs">
                <thead className="border-b border-border bg-secondary/20">
                  <tr>
                    <th className="px-3 py-2 text-left font-bold text-muted-foreground text-[10px]">Material Description</th>
                    <th className="px-3 py-2 text-left font-bold text-muted-foreground text-[10px]">Bin Location</th>
                    <th className="px-3 py-2 text-right font-bold text-muted-foreground text-[10px]">Quantity Stored</th>
                    <th className="px-3 py-2 text-right font-bold text-muted-foreground text-[10px]">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {activeWarehouse.stock.map((s, idx) => (
                    <tr key={idx} className="hover:bg-secondary/10">
                      <td className="px-3 py-2 font-bold text-foreground">{s.item}</td>
                      <td className="px-3 py-2 font-semibold text-muted-foreground">{s.bin}</td>
                      <td className="px-3 py-2 text-right font-black text-foreground">{s.qty.toLocaleString()} {s.unit || 'Units'}</td>
                      <td className="px-3 py-2 text-right">
                        <button onClick={() => openEditStockModal(s)} className="p-1 rounded border border-border hover:bg-secondary text-muted-foreground hover:text-foreground transition-all cursor-pointer" title="Edit Quantity">
                          <Pencil className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {activeWarehouse.stock.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-3 py-8 text-center text-muted-foreground font-semibold">
                        No stock assigned to this warehouse yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Inter-Depot Stock Transfer Logs */}
          <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-3">
            <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-2 flex items-center gap-1.5">
              <ArrowLeftRight className="h-4 w-4 text-primary" /> Recent Inter-Depot Stock Transfers
            </h4>
            <div className="divide-y divide-border">
              {transfers.map((t) => (
                <div key={t.id} className="py-2.5 flex items-center justify-between text-xs hover:bg-secondary/10 px-2 rounded">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground">{t.transferNo}</span>
                      <span className="text-[10px] text-muted-foreground font-semibold">({t.fromDepot} ➔ {t.toDepot})</span>
                    </div>
                    <span className="text-[10px] text-muted-foreground block">{t.item} — <strong className="text-foreground">{t.qty} Units</strong></span>
                  </div>
                  <span className="text-[9px] font-black px-2 py-0.5 rounded border uppercase bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                    {t.status}
                  </span>
                </div>
              ))}
              {transfers.length === 0 && (
                <div className="py-8 text-center text-xs font-semibold text-muted-foreground">
                  No stock transfers logged yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Stock Quantity Modal */}
      {editStockModalOpen && editingStockItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black">Edit Quantity Stored</h3>
              <button onClick={() => setEditStockModalOpen(false)} className="p-1 rounded hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <span className="text-muted-foreground font-bold block text-[10px]">MATERIAL</span>
                <span className="font-bold text-foreground text-xs">{editingStockItem.item}</span>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase text-[10px]">Quantity Stored (Units)</label>
                <input type="number" value={editQty} onChange={e => setEditQty(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]" />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase text-[10px]">Bin Location Code</label>
                <select value={editBin} onChange={e => setEditBin(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]">
                  <option value="">No bin</option>
                  {activeWarehouse.bins.map(b => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setEditStockModalOpen(false)} className="flex-1 py-2 rounded-lg border border-border text-xs font-bold text-muted-foreground hover:bg-secondary cursor-pointer">Cancel</button>
              <button onClick={handleSaveEditedStock} className="flex-1 py-2 rounded-lg bg-[#0F4C81] text-white text-xs font-bold hover:bg-[#0C3B65] cursor-pointer">Update Quantity</button>
            </div>
          </div>
        </div>
      )}

      {/* Add New Depot Modal */}
      {depotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg mx-4 p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black flex items-center gap-2"><WarehouseIcon className="h-4 w-4 text-[#0F4C81]" /> Add New Warehouse Depot</h3>
              <button onClick={() => setDepotModalOpen(false)} className="p-1 rounded hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleAddDepot} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase text-[10px]">Depot / Warehouse Name</label>
                <input value={newDepotName} onChange={e => setNewDepotName(e.target.value)} placeholder="Enter depot name" className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]" />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase text-[10px]">Site Address / Location Coordinates</label>
                <input value={newDepotSite} onChange={e => setNewDepotSite(e.target.value)} placeholder="Enter warehouse address" className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase text-[10px]">Depot Store Manager</label>
                <input value={newDepotManager} onChange={e => setNewDepotManager(e.target.value)} placeholder="e.g. Robert Vance" className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setDepotModalOpen(false)} className="flex-1 py-2 rounded-lg border border-border text-xs font-bold text-muted-foreground hover:bg-secondary cursor-pointer">Cancel</button>
                <button type="submit" disabled={!newDepotName} className="flex-1 py-2 rounded-lg bg-[#0F4C81] text-white text-xs font-bold hover:bg-[#0C3B65] disabled:opacity-40 cursor-pointer">Save Depot</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Transfer Modal */}
      {transferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg mx-4 p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black flex items-center gap-2"><ArrowLeftRight className="h-4 w-4 text-[#0F4C81]" /> Inter-Warehouse Stock Transfer</h3>
              <button onClick={() => setTransferModalOpen(false)} className="p-1 rounded hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleTransfer} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Source Warehouse</label>
                  <select value={fromWarehouse} onChange={e => setFromWarehouse(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]">
                    <option value="">Select source</option>
                    {warehouses.map(w => <option key={`src_${w.id}`} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Destination Warehouse</label>
                  <select value={toWarehouse} onChange={e => setToWarehouse(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]">
                    <option value="">Select destination</option>
                    {warehouses.map(w => <option key={`dest_${w.id}`} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Select Material</label>
                  <select 
                    value={selectedItem} 
                    onChange={e => setSelectedItem(e.target.value)} 
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]"
                  >
                    {(() => {
                      const srcDepot = warehouses.find(w => w.id === fromWarehouse || w.name === fromWarehouse);
                      const matList = srcDepot && srcDepot.stock.length > 0
                        ? srcDepot.stock.map(s => s.item)
                        : [];
                      if (matList.length === 0) return <option value="">No stock available</option>;
                      return matList.map(m => <option key={m} value={m}>{m}</option>);
                    })()}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Transfer Quantity</label>
                  <input type="number" value={transferQty} onChange={e => setTransferQty(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setTransferModalOpen(false)} className="flex-1 py-2 rounded-lg border border-border text-xs font-bold text-muted-foreground hover:bg-secondary cursor-pointer">Cancel</button>
                <button type="submit" disabled={!fromWarehouse || !toWarehouse || !selectedItem || !transferQty} className="flex-1 py-2 rounded-lg bg-[#0F4C81] text-white text-xs font-bold hover:bg-[#0C3B65] disabled:opacity-40 cursor-pointer">Dispatch Stock Transfer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Bin Tag Modal */}
      {binModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black">Add Storage Bin Location Tag</h3>
              <button onClick={() => setBinModalOpen(false)} className="p-1 rounded hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-2 text-xs">
              <label className="font-bold text-muted-foreground uppercase text-[10px]">Bin Code (e.g. B-202, C-301)</label>
              <input value={newBinCode} onChange={e => setNewBinCode(e.target.value)} placeholder="e.g. B-202" className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]" />
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setBinModalOpen(false)} className="flex-1 py-2 rounded-lg border border-border text-xs font-bold text-muted-foreground hover:bg-secondary cursor-pointer">Cancel</button>
              <button onClick={handleAddBin} className="flex-1 py-2 rounded-lg bg-[#0F4C81] text-white text-xs font-bold hover:bg-[#0C3B65] cursor-pointer">Save Bin Tag</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
