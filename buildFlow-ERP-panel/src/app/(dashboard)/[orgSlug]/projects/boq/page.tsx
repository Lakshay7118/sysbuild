'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  FileText, CheckCircle2, XCircle, Download, Check, X, Search, Plus, Layers, RefreshCw
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface BoqItem {
  id: string;
  category: 'Structural' | 'Civil' | 'Architectural';
  item: string;
  quantity: number;
  unit: string;
  rate: number;
  tax: number; // %
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

interface ProjectOption {
  id: string;
  name: string;
  code?: string;
}

export default function BoqPage() {
  const [projectsList, setProjectsList] = useState<ProjectOption[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  const [items, setItems] = useState<BoqItem[]>([
    { id: '1', category: 'Structural', item: 'Portland Cement Bags', quantity: 12000, unit: 'Bags', rate: 15, tax: 10, status: 'APPROVED' },
    { id: '2', category: 'Structural', item: 'Deformed Steel Rebar 12mm', quantity: 450, unit: 'Tons', rate: 1200, tax: 10, status: 'PENDING' },
    { id: '3', category: 'Civil', item: 'Granular Pit Sand Fill', quantity: 3800, unit: 'm3', rate: 45, tax: 10, status: 'PENDING' },
    { id: '4', category: 'Architectural', item: 'Double-glazed glass cladding panels', quantity: 85, unit: 'Panels', rate: 2400, tax: 10, status: 'APPROVED' }
  ]);

  const [isLoading, setIsLoading] = useState(false);
  const [activeCategory, setActiveCategory] = useState<'ALL' | 'Structural' | 'Civil' | 'Architectural'>('ALL');
  const [modalOpen, setModalOpen] = useState(false);

  // Form inputs for new BOQ item
  const [newCategory, setNewCategory] = useState<'Structural' | 'Civil' | 'Architectural'>('Structural');
  const [newItem, setNewItem] = useState('');
  const [newQuantity, setNewQuantity] = useState(100);
  const [newUnit, setNewUnit] = useState('Bags');
  const [newRate, setNewRate] = useState(50);
  const [newTax, setNewTax] = useState(10);

  useEffect(() => {
    const stored = localStorage.getItem('buildflow_all_projects');
    let list: ProjectOption[] = [];
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        list = parsed.map((p: any) => ({
          id: p.id,
          name: p.name,
          code: p.code || p.id
        }));
      } catch {}
    }
    if (list.length === 0) {
      list = [
        { id: 'proj-1', name: 'Metro Tower Construction', code: 'PRJ-801' },
        { id: 'proj-2', name: 'Skyline Commercial Hub', code: 'PRJ-802' },
        { id: 'proj-3', name: 'Riverside Residency — Tower A', code: 'PRJ-803' }
      ];
    }
    setProjectsList(list);

    const activeId = localStorage.getItem('buildflow_selected_project_id') || list[0]?.id || '';
    setSelectedProjectId(activeId);
  }, []);

  const handleSelectProject = (id: string) => {
    setSelectedProjectId(id);
    localStorage.setItem('buildflow_selected_project_id', id);
  };

  // Fetch real BOQ items from Database via API
  const fetchBoqs = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/boq');
      const contentType = res.headers.get('content-type');
      if (res.ok && contentType && contentType.includes('application/json')) {
        const json = await res.json();
        const backendItems = json.data;
        if (backendItems.length > 0) {
          const mappedItems = backendItems.map((b: any) => {
            const desc = (b.description || b.item || '').toLowerCase();
            const code = (b.code || '').toLowerCase();
            const catAttr = (b.category || '').toLowerCase();

            let cat: 'Structural' | 'Civil' | 'Architectural' = 'Structural';
            if (catAttr.includes('civil') || code.includes('civil') || desc.includes('civil') || desc.includes('concrete') || desc.includes('excavation') || desc.includes('sand') || desc.includes('rcc')) {
              cat = 'Civil';
            } else if (catAttr.includes('arch') || code.includes('arch') || desc.includes('glass') || desc.includes('cladding') || desc.includes('wiring') || desc.includes('architectural') || desc.includes('fixture')) {
              cat = 'Architectural';
            }

            return {
              id: b.id,
              category: cat,
              item: b.description || b.item || 'BOQ Line Item',
              quantity: Number(b.quantity) || 0,
              unit: b.unit || 'Units',
              rate: Number(b.rate) || 0,
              tax: Number(b.taxes) || 10,
              status: (b.status || 'PENDING') as any
            };
          });
          setItems(mappedItems);
        }
      }
    } catch (err) {
      console.error('Failed to fetch BOQ items from DB:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBoqs();
  }, []);

  const setApproval = async (id: string, stat: BoqItem['status']) => {
    // Optimistic UI update
    setItems(prev => prev.map(item => item.id === id ? { ...item, status: stat } : item));

    try {
      await fetch('/api/boq', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: stat })
      });
      fetchBoqs();
    } catch (err) {
      console.error('Error updating BOQ status:', err);
    }
  };

  const handleExport = () => {
    const headers = 'Category,Item,Quantity,Unit,Rate,Tax,Total,Status\n';
    const rows = items.map(i => `"${i.category}","${i.item}",${i.quantity},"${i.unit}",${i.rate},${i.tax},${i.quantity * i.rate * (1 + i.tax/100)},"${i.status}"`).join('\n');
    
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.setAttribute('download', 'BOQ_Ledger_Export.csv');
    a.click();
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.trim()) return;

    const createdItem: BoqItem = {
      id: Date.now().toString(),
      category: newCategory,
      item: newItem.trim(),
      quantity: Number(newQuantity),
      unit: newUnit.trim() || 'Units',
      rate: Number(newRate),
      tax: Number(newTax),
      status: 'PENDING'
    };

    // Update UI immediately
    setItems(prev => [createdItem, ...prev]);
    setModalOpen(false);

    try {
      const codePrefix = newCategory.toUpperCase().slice(0, 4);
      await fetch('/api/boq', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: `${codePrefix}-${Math.floor(Math.random() * 900) + 100}`,
          description: newItem.trim(),
          unit: newUnit.trim() || 'Units',
          quantity: Number(newQuantity),
          rate: Number(newRate),
          taxes: Number(newTax),
          materialCost: Number(newQuantity) * Number(newRate) * 0.6,
          laborCost: Number(newQuantity) * Number(newRate) * 0.3,
          equipmentCost: Number(newQuantity) * Number(newRate) * 0.1,
          subcontractCost: 0
        })
      });
      fetchBoqs();
    } catch (err) {
      console.error('Failed to save BOQ to database:', err);
    }
    
    // Reset form defaults
    setNewItem('');
    setNewQuantity(100);
    setNewRate(50);
  };

  const filtered = items.filter(i => activeCategory === 'ALL' || i.category === activeCategory);

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Bill of Quantities (BOQ)"
        description="Verify project category itemizations, adjust pricing unit rates, add material scope, and sync ledgers directly with database."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            {/* Project Selector Dropdown */}
            <div className="flex items-center gap-1.5 bg-card border border-border rounded-lg px-3 py-1.5 shadow-xs">
              <span className="text-[10px] font-extrabold uppercase text-muted-foreground tracking-wider">Project:</span>
              <select
                value={selectedProjectId}
                onChange={(e) => handleSelectProject(e.target.value)}
                className="bg-transparent text-xs font-bold text-foreground focus:outline-none cursor-pointer"
              >
                {projectsList.map((p) => (
                  <option key={p.id} value={p.id} className="bg-card text-foreground">
                    {p.name} ({p.code || 'PRJ'})
                  </option>
                ))}
              </select>
            </div>

            <button 
              onClick={fetchBoqs}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition-all shadow-xs"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
              <span>Sync DB</span>
            </button>
            <button 
              onClick={handleExport}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition-all shadow-xs"
            >
              <Download className="h-4 w-4" />
              <span>Export BOQ Ledger</span>
            </button>
            <button 
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md shadow-blue-900/20 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add BOQ Item</span>
            </button>
          </div>
        }
      />

      {/* Category selector */}
      <div className="flex border-b border-border text-xs font-semibold gap-6 select-none pb-0">
        {(['ALL', 'Structural', 'Civil', 'Architectural'] as const).map((cat) => {
          const count = items.filter(i => cat === 'ALL' || i.category === cat).length;
          return (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={cn(
                "pb-3.5 border-b-2 px-1 transition-all cursor-pointer",
                activeCategory === cat 
                  ? "border-[#0F4C81] text-primary font-bold" 
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {cat === 'ALL' ? 'All Items' : cat} ({count})
            </button>
          );
        })}
      </div>

      {/* BOQ Spreadsheet table */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Category</th>
              <th className="p-4">Item Scope</th>
              <th className="p-4 text-right">Quantity</th>
              <th className="p-4">Unit</th>
              <th className="p-4 text-right">Unit Rate</th>
              <th className="p-4 text-right">Tax (%)</th>
              <th className="p-4 text-right">Grand Total</th>
              <th className="p-4">Approval State</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((i) => {
              const subtotal = i.quantity * i.rate;
              const grand = subtotal * (1 + i.tax / 100);

              return (
                <tr key={i.id} className="hover:bg-secondary/15 transition-all">
                  <td className="p-4 font-bold text-muted-foreground text-[10px] uppercase">{i.category}</td>
                  <td className="p-4 font-bold text-foreground">{i.item}</td>
                  <td className="p-4 text-right font-semibold">{i.quantity.toLocaleString()}</td>
                  <td className="p-4 text-muted-foreground">{i.unit}</td>
                  <td className="p-4 text-right">{formatCurrency(i.rate)}</td>
                  <td className="p-4 text-right text-muted-foreground">{i.tax}%</td>
                  <td className="p-4 text-right font-black text-foreground">{formatCurrency(grand)}</td>
                  <td className="p-4">
                    <span className={cn(
                      "text-[9px] font-black px-2 py-0.5 rounded border uppercase",
                      i.status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' :
                      i.status === 'REJECTED' ? 'bg-red-500/10 text-red-600 border-red-500/20' :
                      'bg-secondary border-border text-muted-foreground'
                    )}>{i.status}</span>
                  </td>
                  <td className="p-4 text-right space-x-1.5">
                    {i.status === 'PENDING' ? (
                      <>
                        <button 
                          onClick={() => setApproval(i.id, 'APPROVED')} 
                          className="p-1 rounded hover:bg-emerald-500/15 text-emerald-600 transition-all border border-emerald-500/25 inline-flex items-center gap-0.5 cursor-pointer"
                          title="Approve Item"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button 
                          onClick={() => setApproval(i.id, 'REJECTED')} 
                          className="p-1 rounded hover:bg-red-500/15 text-red-600 transition-all border border-red-500/25 inline-flex items-center gap-0.5 cursor-pointer"
                          title="Reject Item"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : (
                      <span className="text-[10px] text-muted-foreground font-bold italic">Audit Finished</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add BOQ Item Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-2">
                <Plus className="h-4 w-4 text-[#0F4C81]" />
                Add New BOQ Line Item
              </h3>
              <button 
                onClick={() => setModalOpen(false)} 
                className="p-1 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-all cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddItem} className="p-5 space-y-4">
              <div className="text-left">
                <label className="text-xs font-semibold text-muted-foreground">Category Division</label>
                <select 
                  value={newCategory} 
                  onChange={(e) => setNewCategory(e.target.value as any)}
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-[#0F4C81]"
                >
                  <option value="Structural">Structural Work</option>
                  <option value="Civil">Civil Work</option>
                  <option value="Architectural">Architectural Work</option>
                </select>
              </div>

              <div className="text-left">
                <label className="text-xs font-semibold text-muted-foreground">Item Scope Description</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Reinforced Concrete Beams (M30 Grade)"
                  value={newItem}
                  onChange={(e) => setNewItem(e.target.value)}
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-[#0F4C81]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="text-left">
                  <label className="text-xs font-semibold text-muted-foreground">Quantity</label>
                  <input 
                    type="number" 
                    min="1"
                    required
                    value={newQuantity}
                    onChange={(e) => setNewQuantity(Number(e.target.value))}
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none"
                  />
                </div>

                <div className="text-left">
                  <label className="text-xs font-semibold text-muted-foreground">Measurement Unit</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Bags, Tons, m3, Panels"
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value)}
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="text-left">
                  <label className="text-xs font-semibold text-muted-foreground">Unit Rate ($)</label>
                  <input 
                    type="number" 
                    min="0"
                    step="0.01"
                    required
                    value={newRate}
                    onChange={(e) => setNewRate(Number(e.target.value))}
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none"
                  />
                </div>

                <div className="text-left">
                  <label className="text-xs font-semibold text-muted-foreground">Tax (%)</label>
                  <input 
                    type="number" 
                    min="0"
                    max="100"
                    required
                    value={newTax}
                    onChange={(e) => setNewTax(Number(e.target.value))}
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none"
                  />
                </div>
              </div>

              {/* Calculated Summary Preview */}
              <div className="p-3 rounded-lg border border-border bg-secondary/30 text-left flex items-center justify-between">
                <span className="text-[11px] font-bold text-muted-foreground">Calculated Grand Total:</span>
                <span className="text-sm font-black text-foreground">
                  {formatCurrency(newQuantity * newRate * (1 + newTax / 100))}
                </span>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setModalOpen(false)} 
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-border bg-background hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] cursor-pointer shadow-md shadow-blue-900/20"
                >
                  Create BOQ Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
