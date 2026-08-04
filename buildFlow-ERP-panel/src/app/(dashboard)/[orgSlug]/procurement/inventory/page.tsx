'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  Layers, ShieldAlert, ArrowDown, ArrowUp, RefreshCw, Clock, Plus, X, ShoppingCart, PackagePlus
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useParams, useRouter } from 'next/navigation';
import { authFetch } from '@/lib/auth-fetch';

interface InventoryItem {
  id: string;
  name: string;
  currentStock: number;
  reservedStock: number;
  unit: string;
  warehouse: string;
  safetyLimit: number; // Trigger low stock alert if currentStock <= safetyLimit
}

interface StockMovement {
  id?: string;
  time: string;
  item: string;
  quantity: number;
  type: 'INBOUND' | 'OUTBOUND';
  operator: string;
  source?: 'db' | 'receipt' | 'local';
}

export default function InventoryPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params?.orgSlug as string;

  const [items, setItems] = useState<InventoryItem[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showAddItemModal, setShowAddItemModal] = useState(false);

  const [depotOptions, setDepotOptions] = useState<Array<{ id: string; name: string }>>([]);

  // Adjustment Form
  const [form, setForm] = useState({
    itemId: '',
    type: 'INBOUND' as 'INBOUND' | 'OUTBOUND',
    quantity: '',
    operator: ''
  });

  // New Material Form
  const [newItemForm, setNewItemForm] = useState({
    name: '',
    currentStock: '',
    reservedStock: '',
    unit: '',
    warehouse: '',
    safetyLimit: ''
  });

  const mergeMovementLogs = (incoming: StockMovement[]) => {
    setMovements(prev => {
      const withoutReplacedLocal = prev.filter(existing => {
        if (existing.source !== 'local') return true;
        return !incoming.some(next =>
          next.item === existing.item &&
          next.quantity === existing.quantity &&
          next.type === existing.type &&
          next.operator === existing.operator
        );
      });

      const existingKeys = new Set(withoutReplacedLocal.map(m =>
        m.id || `${m.source || 'local'}_${m.time}_${m.item}_${m.quantity}_${m.type}_${m.operator}`
      ));

      return [
        ...incoming.filter(m => !existingKeys.has(m.id || `${m.source || 'local'}_${m.time}_${m.item}_${m.quantity}_${m.type}_${m.operator}`)),
        ...withoutReplacedLocal,
      ];
    });
  };

  const formatMovementTime = (value?: string) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleString();
  };

  const parseMovementOperator = (movement: any) => {
    const notes = String(movement.notes || '');
    if (notes.startsWith('Operator: ')) return notes.replace('Operator: ', '');
    return notes || movement.reference || 'System';
  };

  const fetchWarehousesFromDb = async () => {
    try {
      const res = await authFetch('/api/procurement/warehouses');
      if (res.ok) {
        const json = await res.json();
        const list = Array.isArray(json) ? json : (json?.data || []);
        if (list.length > 0) {
          const dbDepots = list
            .map((w: any) => ({ id: w.id, name: w.name }))
            .filter((w: any) => w.id && w.name);
          setDepotOptions(dbDepots);
          setNewItemForm(f => ({ ...f, warehouse: dbDepots[0]?.id || f.warehouse }));
        }
      }
    } catch (err) {
      console.error('Failed to fetch DB warehouses for inventory:', err);
    }
  };

  const fetchInventoryItemsFromDb = async () => {
    try {
      const res = await authFetch('/api/procurement/items?limit=100');
      if (!res.ok) return;

      const json = await res.json();
      const list = Array.isArray(json) ? json : (json?.data || []);
      const mapped: InventoryItem[] = list.map((item: any) => ({
        id: item.id,
        name: item.itemName || item.name || '',
        currentStock: Number(item.stockLevel) || 0,
        reservedStock: 0,
        unit: item.unit || 'Units',
        warehouse: item.warehouse?.name || '',
        safetyLimit: Number(item.minStock) || 0,
      })).filter((item: InventoryItem) => item.id && item.name);

      setItems(prev => {
        const receiptItems = prev.filter(item => item.id.startsWith('receipt_'));
        const nextItems = [...receiptItems, ...mapped];
        setForm(f => ({ ...f, itemId: f.itemId || nextItems[0]?.id || '' }));
        return nextItems;
      });
    } catch (err) {
      console.error('Failed to fetch DB inventory items:', err);
    }
  };

  const fetchStockMovementsFromDb = async () => {
    try {
      const res = await authFetch('/api/procurement/movements?limit=100');
      if (!res.ok) return;

      const json = await res.json();
      const list = Array.isArray(json) ? json : (json?.data || []);
      const mapped: StockMovement[] = list.map((movement: any) => ({
        id: movement.id,
        time: formatMovementTime(movement.createdAt || movement.date),
        item: movement.item?.itemName || movement.itemName || 'Material',
        quantity: Number(movement.quantity) || 0,
        type: movement.type === 'OUT' ? 'OUTBOUND' : 'INBOUND',
        operator: parseMovementOperator(movement),
        source: 'db',
      })).filter((movement: StockMovement) => movement.id && movement.item && movement.quantity > 0);

      mergeMovementLogs(mapped);
    } catch (err) {
      console.error('Failed to fetch stock movements:', err);
    }
  };

  const fetchDbReceipts = async () => {
    try {
      setIsLoading(true);
      const res = await authFetch('/api/procurement/receipts');
      if (res.ok) {
        const json = await res.json();
        const list = Array.isArray(json) ? json : (json?.data || []);
        const accepted = list.filter((r: any) => r.status === 'ACCEPTED');

        if (accepted.length > 0) {
          const stockMap = new Map<string, InventoryItem>();
          const receiptLogs: StockMovement[] = [];

          accepted.forEach((receipt: any) => {
            const receiptItems = Array.isArray(receipt.items) ? receipt.items : [];
            receiptItems.forEach((receiptItem: any) => {
              const name = receiptItem.description || receiptItem.material || receipt.purchaseOrder?.notes || '';
              if (!name) return;

              const quantity = Number(receiptItem.receivedQty || receiptItem.quantity || 0);
              const unit = receiptItem.unit || '';
              const warehouse = receipt.warehouse?.name || '';
              const key = `${name.toLowerCase()}__${unit.toLowerCase()}__${warehouse.toLowerCase()}`;
              const existing = stockMap.get(key);

              stockMap.set(key, {
                id: `receipt_${key}`,
                name,
                currentStock: (existing?.currentStock || 0) + quantity,
                reservedStock: existing?.reservedStock || 0,
                unit,
                warehouse,
                safetyLimit: existing?.safetyLimit || 0,
              });

              receiptLogs.push({
                time: receipt.receivedDate ? new Date(receipt.receivedDate).toLocaleDateString() : '',
                item: name,
                quantity,
                type: 'INBOUND',
                operator: receipt.notes ? receipt.notes.replace('Received by ', '') : '',
                source: 'receipt',
              });
            });
          });

          setItems(prev => {
            const manualItems = prev.filter(item => !item.id.startsWith('receipt_'));
            const nextItems = [...Array.from(stockMap.values()), ...manualItems];
            setForm(f => ({ ...f, itemId: f.itemId || nextItems[0]?.id || '' }));
            return nextItems;
          });
          mergeMovementLogs(receiptLogs);
        }
      }
    } catch (err) {
      console.error('Failed to fetch DB receipts for inventory:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDbReceipts();
    fetchWarehousesFromDb();
    fetchInventoryItemsFromDb();
    fetchStockMovementsFromDb();
  }, []);

  const syncInventoryData = () => {
    fetchDbReceipts();
    fetchWarehousesFromDb();
    fetchInventoryItemsFromDb();
    fetchStockMovementsFromDb();
  };

  const handleAddAdjustment = async () => {
    const qty = Number(form.quantity) || 0;
    const targetItem = items.find(i => i.id === form.itemId);
    if (!targetItem) return;

    const updatedItems = items.map(i => {
      if (i.id !== form.itemId) return i;
      const newStock = form.type === 'INBOUND' ? i.currentStock + qty : Math.max(0, i.currentStock - qty);
      return { ...i, currentStock: newStock };
    });

    setItems(updatedItems);

    const newMove: StockMovement = {
      time: 'Just now',
      item: targetItem.name,
      quantity: qty,
      type: form.type,
      operator: form.operator,
      source: 'local'
    };
    setMovements([newMove, ...movements]);
    setShowModal(false);

    if (!targetItem.id.startsWith('receipt_')) {
      try {
        await authFetch('/api/procurement/movements', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            itemId: targetItem.id,
            type: form.type === 'INBOUND' ? 'IN' : 'OUT',
            quantity: qty,
            notes: form.operator ? `Operator: ${form.operator}` : undefined,
          }),
        });
        fetchInventoryItemsFromDb();
        fetchStockMovementsFromDb();
      } catch (err) {
        console.error('Failed to save stock adjustment:', err);
      }
    }
  };

  const handleCreateNewItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemForm.name.trim()) return;

    const selectedDepot = depotOptions.find(depot => depot.id === newItemForm.warehouse);

    const created: InventoryItem = {
      id: String(Date.now()),
      name: newItemForm.name.trim(),
      currentStock: Number(newItemForm.currentStock) || 0,
      reservedStock: Number(newItemForm.reservedStock) || 0,
      unit: newItemForm.unit.trim() || 'Units',
      warehouse: selectedDepot?.name || '',
      safetyLimit: Number(newItemForm.safetyLimit) || 100
    };

    const updatedItems = [created, ...items];
    setItems(updatedItems);

    setMovements([
      { time: 'Just now', item: created.name, quantity: created.currentStock, type: 'INBOUND', operator: 'Manual Entry', source: 'local' },
      ...movements
    ]);

    setShowAddItemModal(false);
    setForm(f => ({ ...f, itemId: created.id }));
    setNewItemForm({ name: '', currentStock: '', reservedStock: '', unit: '', warehouse: depotOptions[0]?.id || '', safetyLimit: '' });

    if (selectedDepot?.id) {
      try {
        await authFetch('/api/procurement/items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            itemName: created.name,
            category: 'Construction Material',
            stockLevel: created.currentStock,
            unit: created.unit,
            minStock: created.safetyLimit,
            unitPrice: 0,
            warehouseId: selectedDepot.id,
          }),
        });
        fetchInventoryItemsFromDb();
        fetchStockMovementsFromDb();
      } catch (err) {
        console.error('Failed to save material item:', err);
      }
    }
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Inventory Stock Ledger"
        description="Verify stock current/reserved margins, audit depot warehousing, and check low stock flags."
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={syncInventoryData}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition-all shadow-xs cursor-pointer"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
              <span>Sync DB</span>
            </button>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition-all shadow-xs cursor-pointer"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Stock Adjustment</span>
            </button>
            <button
              onClick={() => setShowAddItemModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Material Item</span>
            </button>
          </div>
        }
      />

      {/* Stock indicators */}
      <div className="grid gap-6 md:grid-cols-3">
        {items.map((i) => {
          const available = i.currentStock - i.reservedStock;
          const lowStock = i.currentStock <= i.safetyLimit;

          return (
            <div key={i.id} className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between space-y-4 hover:border-primary/20 transition-all">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide">{i.name}</h4>
                  <span className="text-[10px] text-muted-foreground block font-semibold mt-0.5">Depot: {i.warehouse}</span>
                </div>
                {lowStock && (
                  <span className="text-[8px] font-black px-1.5 py-0.5 rounded border uppercase bg-red-500/10 text-red-600 border-red-500/20 animate-pulse flex items-center gap-0.5">
                    <ShieldAlert className="h-3 w-3 shrink-0" /> Low Stock
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-xs text-center border-t border-border/80 pt-3">
                <div className="p-2 rounded bg-secondary/15">
                  <span className="text-[9px] text-muted-foreground block font-bold uppercase">Current</span>
                  <span className="font-black text-foreground block mt-0.5">{i.currentStock.toLocaleString()} {i.unit}</span>
                </div>
                <div className="p-2 rounded bg-secondary/15">
                  <span className="text-[9px] text-muted-foreground block font-bold uppercase">Reserved</span>
                  <span className="font-black text-foreground block mt-0.5">{i.reservedStock.toLocaleString()}</span>
                </div>
                <div className="p-2 rounded bg-primary/10 border border-primary/20">
                  <span className="text-[9px] text-primary block font-bold uppercase">Available</span>
                  <span className="font-black text-primary block mt-0.5">{available.toLocaleString()}</span>
                </div>
              </div>

              {lowStock && (
                <button
                  onClick={() => router.push(`/${slug}/procurement/purchase-requests?item=${encodeURIComponent(i.name)}`)}
                  className="w-full py-1.5 rounded bg-red-600 text-white text-[10px] font-bold hover:bg-red-700 transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  <ShoppingCart className="h-3 w-3" />
                  <span>Raise Material Request (PR) →</span>
                </button>
              )}
            </div>
          );
        })}
        {items.length === 0 && (
          <div className="md:col-span-3 rounded-xl border border-dashed border-border bg-card p-10 text-center text-xs font-semibold text-muted-foreground">
            No stock items found. Accept a GRN or add material stock manually.
          </div>
        )}
      </div>

      {/* Stock movements ledger */}
      <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
        <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-2.5 flex items-center gap-1.5">
          <RefreshCw className="h-4.5 w-4.5 text-primary" /> Stock Movement Logs
        </h4>
        <div className="divide-y divide-border">
          {movements.map((move, idx) => (
            <div key={idx} className="py-3 flex items-center justify-between text-xs hover:bg-secondary/10 px-2 rounded transition-all">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className={cn(
                    "text-[8px] font-black px-1.5 py-0.5 rounded border uppercase flex items-center gap-0.5",
                    move.type === 'INBOUND' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                  )}>
                    {move.type === 'INBOUND' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />}
                    {move.type}
                  </span>
                  <span className="font-bold text-foreground">{move.item}</span>
                </div>
                <span className="text-[9px] text-muted-foreground font-bold flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {move.time}</span>
              </div>
              <div className="text-right text-xs">
                <span className="font-black text-foreground block">{move.type === 'INBOUND' ? `+${move.quantity}` : `-${move.quantity}`} Units</span>
                <span className="text-[9px] text-muted-foreground block">Operator: {move.operator}</span>
              </div>
            </div>
          ))}
          {movements.length === 0 && (
            <div className="py-8 text-center text-xs font-semibold text-muted-foreground">
              No stock movement logs yet.
            </div>
          )}
        </div>
      </div>

      {/* Add Material Item Modal */}
      {showAddItemModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg mx-4 p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black flex items-center gap-2"><PackagePlus className="h-4 w-4 text-[#0F4C81]" /> Add New Material to Inventory</h3>
              <button onClick={() => setShowAddItemModal(false)} className="p-1 rounded hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleCreateNewItem} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase text-[10px]">Material Name & Grade</label>
                <input value={newItemForm.name} onChange={e => setNewItemForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Portland Cement 50kg Bags, Rebar 16mm" className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Initial Current Stock</label>
                  <input type="number" value={newItemForm.currentStock} onChange={e => setNewItemForm(f => ({ ...f, currentStock: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Unit of Measurement</label>
                  <input value={newItemForm.unit} onChange={e => setNewItemForm(f => ({ ...f, unit: e.target.value }))} placeholder="e.g. Bags, Tons, m3, Sheets" className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Assigned Warehouse Depot</label>
                  <select value={newItemForm.warehouse} onChange={e => setNewItemForm(f => ({ ...f, warehouse: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]">
                    <option value="">No warehouse selected</option>
                    {depotOptions.map(depot => (
                      <option key={`depot_${depot.id}`} value={depot.id}>{depot.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Safety Limit (Low Stock Alert)</label>
                  <input type="number" value={newItemForm.safetyLimit} onChange={e => setNewItemForm(f => ({ ...f, safetyLimit: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowAddItemModal(false)} className="flex-1 py-2 rounded-lg border border-border text-xs font-bold text-muted-foreground hover:bg-secondary cursor-pointer">Cancel</button>
                <button type="submit" disabled={!newItemForm.name} className="flex-1 py-2 rounded-lg bg-[#0F4C81] text-white text-xs font-bold hover:bg-[#0C3B65] disabled:opacity-40 cursor-pointer">Save Material</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black flex items-center gap-2"><Layers className="h-4 w-4 text-[#0F4C81]" /> Log Stock Adjustment</h3>
              <button onClick={() => setShowModal(false)} className="p-1 rounded hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase text-[10px]">Select Material</label>
                <select value={form.itemId} onChange={e => setForm(f => ({ ...f, itemId: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]">
                  <option value="">Select material</option>
                  {items.map(i => <option key={i.id} value={i.id}>{i.name} ({i.warehouse})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Movement Type</label>
                  <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as any }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-[#0F4C81]">
                    <option value="INBOUND">INBOUND (Stock In)</option>
                    <option value="OUTBOUND">OUTBOUND (Stock Out)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Quantity</label>
                  <input type="number" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase text-[10px]">Operator Name</label>
                <input value={form.operator} onChange={e => setForm(f => ({ ...f, operator: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none" />
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setShowModal(false)} className="flex-1 py-2 rounded-lg border border-border text-xs font-bold text-muted-foreground hover:bg-secondary cursor-pointer">Cancel</button>
              <button onClick={handleAddAdjustment} disabled={!form.itemId || !form.quantity} className="flex-1 py-2 rounded-lg bg-[#0F4C81] text-white text-xs font-bold hover:bg-[#0C3B65] disabled:opacity-40 cursor-pointer">Save Adjustment</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
