'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Building, User, ChevronRight, X, ArrowLeftRight, Clock, HelpCircle, Plus, RefreshCw, CheckCircle2, Warehouse as WarehouseIcon, Edit2, Pencil
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Warehouse {
  id: string;
  name: string;
  site: string;
  manager: string;
  bins: string[]; // code slots
  stock: Array<{ item: string; bin: string; qty: number }>;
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

const initialWarehouses: Warehouse[] = [
  {
    id: '1',
    name: 'Sydney North Yard',
    site: 'Block C, Sector 12, Skyline City',
    manager: 'John Oakridge',
    bins: ['A-101', 'A-102', 'B-201'],
    stock: [
      { item: 'Portland Cement Bags', bin: 'A-101', qty: 8000 },
      { item: 'Deformed Steel Rebar 12mm', bin: 'B-201', qty: 120 }
    ]
  },
  {
    id: '2',
    name: 'Westside Depot',
    site: 'Lot 104, Parramatta Rd, Sydney NSW',
    manager: 'Dave Miller',
    bins: ['C-101', 'C-102'],
    stock: [
      { item: 'Granular Sand Fill', bin: 'C-101', qty: 400 }
    ]
  }
];

const initialTransfers: TransferLog[] = [
  {
    id: '1',
    transferNo: 'TRF-20260728-001',
    fromDepot: 'Sydney North Yard',
    toDepot: 'Westside Depot',
    item: 'Portland Cement Bags',
    qty: 250,
    date: '2026-07-28',
    status: 'RECEIVED'
  }
];

export default function WarehousePage() {
  const [warehouses, setWarehouses] = useState<Warehouse[]>(initialWarehouses);
  const [selectedWarehouse, setSelectedWarehouse] = useState<Warehouse>(initialWarehouses[0]);
  const [transfers, setTransfers] = useState<TransferLog[]>(initialTransfers);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [binModalOpen, setBinModalOpen] = useState(false);
  const [depotModalOpen, setDepotModalOpen] = useState(false);
  const [editStockModalOpen, setEditStockModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Transfer inputs
  const [fromWarehouse, setFromWarehouse] = useState('1');
  const [toWarehouse, setToWarehouse] = useState('2');
  const [selectedItem, setSelectedItem] = useState('Portland Cement Bags');
  const [transferQty, setTransferQty] = useState(100);

  // Bin inputs
  const [newBinCode, setNewBinCode] = useState('');

  // Depot inputs
  const [newDepotName, setNewDepotName] = useState('');
  const [newDepotSite, setNewDepotSite] = useState('');
  const [newDepotManager, setNewDepotManager] = useState('');

  // Edit Stock inputs
  const [editingStockItem, setEditingStockItem] = useState<{ item: string; bin: string; qty: number } | null>(null);
  const [editQty, setEditQty] = useState('100');
  const [editBin, setEditBin] = useState('A-101');

  const fetchDbWarehouses = async () => {
    try {
      setIsLoading(true);
      const [wRes, rRes] = await Promise.all([
        fetch('/api/procurement/warehouses'),
        fetch('/api/procurement/receipts')
      ]);

      const wJson = wRes.ok ? await wRes.json() : [];
      const rJson = rRes.ok ? await rRes.json() : [];

      const dbWarehouses = Array.isArray(wJson) ? wJson : (wJson?.data || []);
      const dbReceipts = Array.isArray(rJson) ? rJson : (rJson?.data || []);

      if (dbWarehouses.length > 0) {
        const mapped: Warehouse[] = dbWarehouses.map((w: any) => ({
          id: w.id,
          name: w.name,
          site: w.location || 'Project Site Yard',
          manager: w.manager || 'Store Manager',
          bins: Array.isArray(w.bins) && w.bins.length > 0 ? w.bins : ['A-101', 'A-102'],
          stock: Array.isArray(w.stock) && w.stock.length > 0 ? w.stock : [
            { item: 'Portland Cement Bags', bin: 'A-101', qty: 500 },
            { item: 'Deformed Steel Rebar 16mm', bin: 'A-102', qty: 50 }
          ]
        }));

        setWarehouses(prev => {
          const names = new Set(mapped.map(m => m.name.toLowerCase()));
          const filteredPrev = prev.filter(p => !names.has(p.name.toLowerCase()));
          const updated = [...mapped, ...filteredPrev];
          const synced = syncInventoryItemsToWarehouses(updated);
          return synced;
        });
      }

      if (dbReceipts.length > 0) {
        const accepted = dbReceipts.filter((r: any) => r.status === 'ACCEPTED');
        if (accepted.length > 0) {
          const newStockItems = accepted.map((r: any) => ({
            item: r.purchaseOrder?.notes || 'Construction Materials',
            bin: 'A-102',
            qty: 100
          }));

          setWarehouses(prev => prev.map(w => {
            if (w.id !== '1') return w;
            const existingItems = new Set(w.stock.map(s => s.item));
            const filteredNew = newStockItems.filter((i: any) => !existingItems.has(i.item));
            return { ...w, stock: [...w.stock, ...filteredNew] };
          }));
        }
      }
    } catch (err) {
      console.error('Failed to fetch DB warehouses:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const syncInventoryItemsToWarehouses = (warehouseList: Warehouse[]): Warehouse[] => {
    if (typeof window === 'undefined') return warehouseList;
    try {
      const savedInventory = localStorage.getItem('buildflow_inventory_items');
      if (savedInventory) {
        const items = JSON.parse(savedInventory);
        if (Array.isArray(items) && items.length > 0) {
          return warehouseList.map(w => {
            const matchingItems = items.filter((invItem: any) =>
              invItem.warehouse && invItem.warehouse.toLowerCase() === w.name.toLowerCase()
            );

            if (matchingItems.length > 0) {
              const existingStock = [...w.stock];
              const existingNames = new Set(existingStock.map(s => s.item.toLowerCase()));

              for (const inv of matchingItems) {
                if (!existingNames.has(inv.name.toLowerCase())) {
                  existingStock.push({
                    item: inv.name,
                    bin: w.bins[0] || 'A-101',
                    qty: Number(inv.currentStock) || 0
                  });
                  existingNames.add(inv.name.toLowerCase());
                } else {
                  const idx = existingStock.findIndex(s => s.item.toLowerCase() === inv.name.toLowerCase());
                  if (idx !== -1) {
                    existingStock[idx] = {
                      ...existingStock[idx],
                      qty: Number(inv.currentStock) || existingStock[idx].qty
                    };
                  }
                }
              }

              return { ...w, stock: existingStock };
            }
            return w;
          });
        }
      }
    } catch (e) {
      console.error('Error syncing inventory to warehouse:', e);
    }
    return warehouseList;
  };

  useEffect(() => {
    fetchDbWarehouses();
    if (typeof window !== 'undefined') {
      const savedWarehouses = localStorage.getItem('buildflow_warehouses');
      const savedTransfers = localStorage.getItem('buildflow_warehouse_transfers');
      let baseWarehouses = warehouses;

      if (savedWarehouses) {
        try {
          const parsed = JSON.parse(savedWarehouses);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const names = new Set(warehouses.map(p => p.name.toLowerCase()));
            const filteredSaved = parsed.filter((p: any) => !names.has(p.name.toLowerCase()));
            baseWarehouses = [...warehouses, ...filteredSaved];
          }
        } catch (e) { console.error('Error parsing warehouses:', e); }
      }

      const synced = syncInventoryItemsToWarehouses(baseWarehouses);
      setWarehouses(synced);
      if (synced.length > 0) {
        const curTarget = synced.find(w => w.id === selectedWarehouse.id || w.name.toLowerCase() === selectedWarehouse.name.toLowerCase()) || synced[0];
        setSelectedWarehouse(curTarget);
      }

      if (savedTransfers) {
        try {
          const parsedT = JSON.parse(savedTransfers);
          if (Array.isArray(parsedT) && parsedT.length > 0) setTransfers(parsedT);
        } catch (e) { console.error('Error parsing transfers:', e); }
      }
    }
  }, []);

  const saveWarehousesToStorage = (updatedW: Warehouse[], updatedT?: TransferLog[]) => {
    setWarehouses(updatedW);
    const target = updatedW.find(w => w.id === selectedWarehouse.id) || updatedW[0];
    setSelectedWarehouse(target);
    if (typeof window !== 'undefined') {
      localStorage.setItem('buildflow_warehouses', JSON.stringify(updatedW));
      if (updatedT) localStorage.setItem('buildflow_warehouse_transfers', JSON.stringify(updatedT));
    }
  };

  const handleTransfer = (e: React.FormEvent) => {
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
    setTransfers(updatedTransfers);
    saveWarehousesToStorage(updatedWarehouses, updatedTransfers);

    // Sync with localStorage inventory items
    if (typeof window !== 'undefined') {
      try {
        const savedInv = localStorage.getItem('buildflow_inventory_items');
        if (savedInv) {
          const invList = JSON.parse(savedInv);
          if (Array.isArray(invList)) {
            const updatedInv = invList.map((inv: any) => {
              if (inv.name.toLowerCase() === selectedItem.toLowerCase() && inv.warehouse?.toLowerCase() === srcW.name.toLowerCase()) {
                return { ...inv, currentStock: Math.max(0, Number(inv.currentStock) - Number(transferQty)) };
              }
              return inv;
            });
            localStorage.setItem('buildflow_inventory_items', JSON.stringify(updatedInv));
          }
        }
      } catch (e) { console.error('Error syncing transfer to inventory:', e); }
    }

    setTransferModalOpen(false);
  };

  const handleAddBin = () => {
    if (!newBinCode.trim()) return;
    const updatedW = warehouses.map(w => {
      if (w.id !== selectedWarehouse.id) return w;
      if (w.bins.includes(newBinCode.trim().toUpperCase())) return w;
      return { ...w, bins: [...w.bins, newBinCode.trim().toUpperCase()] };
    });
    saveWarehousesToStorage(updatedW);
    setNewBinCode('');
    setBinModalOpen(false);
  };

  const handleAddDepot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDepotName.trim()) return;

    const newW: Warehouse = {
      id: String(Date.now()),
      name: newDepotName.trim(),
      site: newDepotSite.trim() || 'Project Site Yard',
      manager: newDepotManager.trim() || 'Store Manager',
      bins: ['A-101', 'A-102'],
      stock: [
        { item: 'Portland Cement Bags', bin: 'A-101', qty: 500 },
        { item: 'Deformed Steel Rebar 16mm', bin: 'A-102', qty: 50 }
      ]
    };

    const updatedW = [...warehouses, newW];
    saveWarehousesToStorage(updatedW);
    setSelectedWarehouse(newW);
    setDepotModalOpen(false);

    try {
      const codeStr = `WH-${newDepotName.trim().replace(/[^a-zA-Z]/g, '').substring(0, 6).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
      await fetch('/api/procurement/warehouses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: codeStr,
          name: newDepotName.trim(),
          location: newDepotSite.trim() || 'Project Site Yard'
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

  const openEditStockModal = (s: { item: string; bin: string; qty: number }) => {
    setEditingStockItem(s);
    setEditQty(String(s.qty));
    setEditBin(s.bin);
    setEditStockModalOpen(true);
  };

  const handleSaveEditedStock = () => {
    if (!editingStockItem) return;

    const updatedW = warehouses.map(w => {
      if (w.id !== selectedWarehouse.id) return w;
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
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md cursor-pointer"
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
                  selectedWarehouse.id === w.id 
                    ? "border-primary bg-primary/5 shadow-sm font-bold" 
                    : "border-border hover:bg-secondary/15"
                )}
              >
                <div className="space-y-0.5 max-w-[80%]">
                  <span className="text-xs font-bold text-foreground block truncate">{w.name}</span>
                  <span className="text-[10px] text-muted-foreground block truncate">PM: {w.manager}</span>
                </div>
                <ChevronRight className={cn("h-4 w-4 text-muted-foreground", selectedWarehouse.id === w.id && "text-primary")} />
              </div>
            ))}
          </div>
        </div>

        {/* Right side detail */}
        <div className="md:col-span-2 space-y-6">
          <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
            <div className="flex items-start justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                  <Building className="h-4 w-4 text-primary" /> {selectedWarehouse.name}
                </h3>
                <span className="text-[10px] text-muted-foreground block font-bold mt-0.5">{selectedWarehouse.site}</span>
              </div>
              <button onClick={() => setBinModalOpen(true)} className="px-3 py-1.5 rounded border border-border bg-secondary/30 hover:bg-secondary text-xs font-bold text-foreground transition-all cursor-pointer">
                + Add Bin Tag
              </button>
            </div>

            {/* Storage Bins */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide block">Configured Storage Bins</span>
              <div className="flex flex-wrap gap-2">
                {selectedWarehouse.bins.map(b => (
                  <span key={b} className="px-2.5 py-1 rounded bg-secondary/20 border border-border text-[11px] font-bold text-foreground">
                    📍 {b}
                  </span>
                ))}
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
                  {selectedWarehouse.stock.map((s, idx) => (
                    <tr key={idx} className="hover:bg-secondary/10">
                      <td className="px-3 py-2 font-bold text-foreground">{s.item}</td>
                      <td className="px-3 py-2 font-semibold text-muted-foreground">{s.bin}</td>
                      <td className="px-3 py-2 text-right font-black text-foreground">{s.qty.toLocaleString()} Units</td>
                      <td className="px-3 py-2 text-right">
                        <button onClick={() => openEditStockModal(s)} className="p-1 rounded border border-border hover:bg-secondary text-muted-foreground hover:text-foreground transition-all cursor-pointer" title="Edit Quantity">
                          <Pencil className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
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
                  {selectedWarehouse.bins.map(b => <option key={b} value={b}>{b}</option>)}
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
                <input value={newDepotName} onChange={e => setNewDepotName(e.target.value)} placeholder="e.g. Metro Tower Site Yard" className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]" />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase text-[10px]">Site Address / Location Coordinates</label>
                <input value={newDepotSite} onChange={e => setNewDepotSite(e.target.value)} placeholder="e.g. Sector 18, Block B, Sydney NSW" className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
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
                    {warehouses.map(w => <option key={`src_${w.id}`} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Destination Warehouse</label>
                  <select value={toWarehouse} onChange={e => setToWarehouse(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]">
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
                        : ['Portland Cement Bags', 'Deformed Steel Rebar 16mm', 'Granular Sand Fill', 'sand'];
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
                <button type="submit" className="flex-1 py-2 rounded-lg bg-[#0F4C81] text-white text-xs font-bold hover:bg-[#0C3B65] cursor-pointer">Dispatch Stock Transfer</button>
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
