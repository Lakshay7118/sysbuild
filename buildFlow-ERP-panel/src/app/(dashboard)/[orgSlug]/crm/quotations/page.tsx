'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Plus, Search, CheckCircle2, Clock, Edit, Trash2, X, FileCheck, Eye, 
  Send, AlertCircle, Trash
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface QuoteItem {
  id: string;
  description: string;
  qty: number;
  unit: string;
  rate: number;
  amount: number;
}

export interface Quotation {
  id: string;
  quoteNumber: string;
  version: string;
  clientName: string;
  totalAmount: number;
  status: 'ACCEPTED' | 'NEGOTIATION' | 'SENT' | 'DRAFT' | 'REJECTED';
  validUntil: string;
  items: QuoteItem[];
  createdAt?: string;
}

const DEFAULT_QUOTATIONS: Quotation[] = [
  {
    id: 'qt-1',
    quoteNumber: 'QT-2026-001',
    version: 'v2',
    clientName: 'Mehta Builders',
    totalAmount: 18500000,
    status: 'ACCEPTED',
    validUntil: '18 Jun 2026',
    items: [
      { id: 'i1', description: 'Civil & structural work (RCC frame)', qty: 1, unit: 'lump sum', rate: 9500000, amount: 9500000 },
      { id: 'i2', description: 'Brickwork & plastering', qty: 1, unit: 'lump sum', rate: 3200000, amount: 3200000 },
      { id: 'i3', description: 'Electrical & plumbing', qty: 1, unit: 'lump sum', rate: 2800000, amount: 2800000 },
      { id: 'i4', description: 'Finishing & fixtures', qty: 1, unit: 'lump sum', rate: 3000000, amount: 3000000 },
    ]
  },
  {
    id: 'qt-2',
    quoteNumber: 'QT-2026-014',
    version: 'v2',
    clientName: 'Priya Constructions',
    totalAmount: 4500000,
    status: 'NEGOTIATION',
    validUntil: '17 Aug 2026',
    items: [
      { id: 'i5', description: 'Earthwork & Excavation', qty: 1, unit: 'lump sum', rate: 1500000, amount: 1500000 },
      { id: 'i6', description: 'Foundation RCC Work', qty: 1, unit: 'lump sum', rate: 3000000, amount: 3000000 },
    ]
  },
  {
    id: 'qt-3',
    quoteNumber: 'QT-2026-021',
    version: 'v1',
    clientName: 'Directorate of Roads',
    totalAmount: 9800000,
    status: 'SENT',
    validUntil: '15 Aug 2026',
    items: [
      { id: 'i7', description: 'Asphalt Paving & Sub-grade Grading', qty: 2, unit: 'km', rate: 4900000, amount: 9800000 }
    ]
  },
  {
    id: 'qt-4',
    quoteNumber: 'QT-2026-009',
    version: 'v1',
    clientName: 'Om Sai Developers',
    totalAmount: 12000000,
    status: 'ACCEPTED',
    validUntil: '28 Jun 2026',
    items: [
      { id: 'i8', description: 'Structural Steel Framing', qty: 1, unit: 'lump sum', rate: 7000000, amount: 7000000 },
      { id: 'i9', description: 'Glass Facade & Cladding', qty: 1, unit: 'lump sum', rate: 5000000, amount: 5000000 }
    ]
  }
];

export default function QuotationsPage() {
  const params = useParams();
  const router = useRouter();
  const orgSlug = (params.orgSlug as string) || 'buildco';

  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'leads' | 'quotations'>('quotations');

  // Modals
  const [viewQuote, setViewQuote] = useState<Quotation | null>(null);
  const [editQuote, setEditQuote] = useState<Quotation | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Add Form state
  const [newQuoteNo, setNewQuoteNo] = useState('');
  const [newVersion, setNewVersion] = useState('v1');
  const [newClient, setNewClient] = useState('');
  const [newValidTill, setNewValidTill] = useState('30 Sep 2026');
  const [newStatus, setNewStatus] = useState<'ACCEPTED' | 'NEGOTIATION' | 'SENT' | 'DRAFT'>('SENT');
  const [newItems, setNewItems] = useState<QuoteItem[]>([
    { id: '1', description: 'Civil Works & Infrastructure', qty: 1, unit: 'lump sum', rate: 5000000, amount: 5000000 }
  ]);

  useEffect(() => {
    fetchQuotations();
  }, []);

  const fetchQuotations = async () => {
    setLoading(true);
    try {
      const localData = localStorage.getItem('buildflow_quotations_data');
      if (localData) {
        setQuotations(JSON.parse(localData));
        const res = await fetch('/api/crm/quotations');
        let json: any = null;
        if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
          json = await res.json();
        }
        if (json && json.success && Array.isArray(json.data) && json.data.length > 0) {
          const mapped: Quotation[] = json.data.map((q: any, idx: number) => ({
            id: q.id || `qt-api-${idx}`,
            quoteNumber: q.quoteNumber || `QT-2026-00${idx + 1}`,
            version: q.version || 'v1',
            clientName: q.clientName || q.customer?.name || 'Client',
            totalAmount: Number(q.totalAmount ?? q.amount ?? 5000000),
            status: q.status || 'SENT',
            validUntil: q.validUntil ? new Date(q.validUntil).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '30 Aug 2026',
            items: q.items || [
              { id: `item-${idx}-1`, description: 'General Contracting & Material Execution', qty: 1, unit: 'lump sum', rate: Number(q.totalAmount || 5000000), amount: Number(q.totalAmount || 5000000) }
            ]
          }));
          setQuotations(mapped);
          localStorage.setItem('buildflow_quotations_data', JSON.stringify(mapped));
        } else {
          setQuotations(DEFAULT_QUOTATIONS);
          localStorage.setItem('buildflow_quotations_data', JSON.stringify(DEFAULT_QUOTATIONS));
        }
      }
    } catch (err) {
      console.error(err);
      setQuotations(DEFAULT_QUOTATIONS);
    } finally {
      setLoading(false);
    }
  };

  const saveQuotationsToState = (updatedList: Quotation[]) => {
    setQuotations(updatedList);
    localStorage.setItem('buildflow_quotations_data', JSON.stringify(updatedList));
  };

  // Add Item to new form
  const handleAddItemNew = () => {
    setNewItems(prev => [
      ...prev,
      { id: Date.now().toString(), description: '', qty: 1, unit: 'lump sum', rate: 0, amount: 0 }
    ]);
  };

  const handleUpdateItemNew = (id: string, field: keyof QuoteItem, val: any) => {
    setNewItems(prev => prev.map(item => {
      if (item.id !== id) return item;
      const updated = { ...item, [field]: val };
      if (field === 'qty' || field === 'rate') {
        updated.amount = Number(updated.qty || 0) * Number(updated.rate || 0);
      }
      return updated;
    }));
  };

  const handleRemoveItemNew = (id: string) => {
    setNewItems(prev => prev.filter(i => i.id !== id));
  };

  // Submit New Quotation
  const handleCreateQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClient) return;

    const total = newItems.reduce((sum, item) => sum + (item.amount || 0), 0);
    const generatedNo = newQuoteNo || `QT-2026-0${quotations.length + 25}`;

    const newObj: Quotation = {
      id: `qt-${Date.now()}`,
      quoteNumber: generatedNo,
      version: newVersion || 'v1',
      clientName: newClient,
      totalAmount: total,
      status: newStatus,
      validUntil: newValidTill || '30 Sep 2026',
      items: newItems.length > 0 ? newItems : [
        { id: '1', description: 'General Scope Work', qty: 1, unit: 'lump sum', rate: total, amount: total }
      ]
    };

    const updated = [newObj, ...quotations];
    saveQuotationsToState(updated);

    try {
      await fetch('/api/crm/quotations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newObj)
      });
    } catch (err) {
      console.error(err);
    }

    setAddModalOpen(false);
    setNewClient('');
    setNewQuoteNo('');
  };

  // Edit Quotation Item Handlers
  const handleUpdateEditItem = (id: string, field: keyof QuoteItem, val: any) => {
    if (!editQuote) return;
    const updatedItems = editQuote.items.map(item => {
      if (item.id !== id) return item;
      const updated = { ...item, [field]: val };
      if (field === 'qty' || field === 'rate') {
        updated.amount = Number(updated.qty || 0) * Number(updated.rate || 0);
      }
      return updated;
    });
    const newTotal = updatedItems.reduce((sum, i) => sum + (i.amount || 0), 0);
    setEditQuote({ ...editQuote, items: updatedItems, totalAmount: newTotal });
  };

  const handleAddEditItem = () => {
    if (!editQuote) return;
    const newItem: QuoteItem = {
      id: `item-${Date.now()}`,
      description: 'Additional Work Scope',
      qty: 1,
      unit: 'lump sum',
      rate: 100000,
      amount: 100000
    };
    const updatedItems = [...editQuote.items, newItem];
    const newTotal = updatedItems.reduce((sum, i) => sum + (i.amount || 0), 0);
    setEditQuote({ ...editQuote, items: updatedItems, totalAmount: newTotal });
  };

  const handleRemoveEditItem = (id: string) => {
    if (!editQuote) return;
    const updatedItems = editQuote.items.filter(i => i.id !== id);
    const newTotal = updatedItems.reduce((sum, i) => sum + (i.amount || 0), 0);
    setEditQuote({ ...editQuote, items: updatedItems, totalAmount: newTotal });
  };

  const handleSaveEditQuotation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editQuote) return;

    const updated = quotations.map(q => q.id === editQuote.id ? editQuote : q);
    saveQuotationsToState(updated);
    setEditQuote(null);

    if (viewQuote && viewQuote.id === editQuote.id) {
      setViewQuote(editQuote);
    }
  };

  const handleDeleteQuotation = (id: string) => {
    if (confirm('Are you sure you want to delete this quotation?')) {
      const updated = quotations.filter(q => q.id !== id);
      saveQuotationsToState(updated);
      if (viewQuote && viewQuote.id === id) setViewQuote(null);
    }
  };

  const filtered = quotations.filter(q => {
    const s = search.toLowerCase();
    return q.clientName.toLowerCase().includes(s) || q.quoteNumber.toLowerCase().includes(s);
  });

  const getStatusBadge = (status: Quotation['status']) => {
    switch (status) {
      case 'ACCEPTED':
        return (
          <span className="px-2.5 py-0.5 rounded text-[11px] font-bold border border-emerald-600/60 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 uppercase tracking-wide">
            ACCEPTED
          </span>
        );
      case 'NEGOTIATION':
        return (
          <span className="px-2.5 py-0.5 rounded text-[11px] font-bold border border-amber-600/60 bg-amber-500/10 text-amber-600 dark:text-amber-400 uppercase tracking-wide">
            NEGOTIATION
          </span>
        );
      case 'SENT':
        return (
          <span className="px-2.5 py-0.5 rounded text-[11px] font-bold border border-orange-500/60 bg-orange-500/10 text-orange-600 dark:text-orange-400 uppercase tracking-wide">
            SENT
          </span>
        );
      case 'DRAFT':
        return (
          <span className="px-2.5 py-0.5 rounded text-[11px] font-bold border border-slate-400/60 bg-slate-500/10 text-slate-600 dark:text-slate-300 uppercase tracking-wide">
            DRAFT
          </span>
        );
      case 'REJECTED':
        return (
          <span className="px-2.5 py-0.5 rounded text-[11px] font-bold border border-rose-500/60 bg-rose-500/10 text-rose-600 dark:text-rose-400 uppercase tracking-wide">
            REJECTED
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-5 text-left animate-in fade-in duration-200">
      {/* Standard Page Header */}
      <PageHeader
        title="Commercial Quotations"
        description="View, edit, create, and manage client commercial proposals and cost estimates."
        actions={
          <button
            onClick={() => setAddModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-[#0F4C81] hover:bg-[#0C3B65] rounded-lg shadow-xs transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Create Quotation</span>
          </button>
        }
      />

      {/* Search & Actions Bar */}
      <div className="flex items-center justify-between gap-4 bg-card border border-border p-3 rounded-lg shadow-xs">
        <div className="relative w-72">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search Quote # or Client..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-background border border-border rounded-md text-xs text-foreground focus:outline-none focus:border-blue-500"
          />
        </div>
        <div className="text-xs text-muted-foreground font-medium">
          Total Value: <strong className="text-foreground font-bold">{formatCurrency(quotations.reduce((sum, q) => sum + q.totalAmount, 0))}</strong>
        </div>
      </div>

      {/* Main Quotations Table matching screenshot */}
      <div className="bg-card border border-border rounded-lg overflow-hidden shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-secondary/40 border-b border-border text-muted-foreground font-bold uppercase tracking-wider text-[10px]">
            <tr>
              <th className="py-3 px-4">QUOTE NO.</th>
              <th className="py-3 px-4">CLIENT</th>
              <th className="py-3 px-4">TOTAL</th>
              <th className="py-3 px-4">VALID TILL</th>
              <th className="py-3 px-4">STATUS</th>
              <th className="py-3 px-4 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-muted-foreground text-xs">
                  No quotations found.
                </td>
              </tr>
            ) : (
              filtered.map((q) => (
                <tr key={q.id} className="hover:bg-secondary/30 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-medium text-slate-500 dark:text-slate-400">
                    <span className="text-foreground font-semibold">{q.quoteNumber}</span>{' '}
                    <span className="text-[11px] text-muted-foreground font-normal">{q.version}</span>
                  </td>
                  <td className="py-3.5 px-4 font-bold text-foreground">{q.clientName}</td>
                  <td className="py-3.5 px-4 font-bold text-foreground">{formatCurrency(q.totalAmount)}</td>
                  <td className="py-3.5 px-4 text-muted-foreground font-medium">{q.validUntil}</td>
                  <td className="py-3.5 px-4">{getStatusBadge(q.status)}</td>
                  <td className="py-3.5 px-4 text-right space-x-3">
                    <button
                      onClick={() => setViewQuote(q)}
                      className="text-slate-600 dark:text-slate-300 hover:text-blue-500 font-semibold underline text-xs"
                    >
                      View
                    </button>
                    <button
                      onClick={() => setEditQuote(q)}
                      className="text-slate-500 hover:text-slate-900 dark:hover:text-white text-xs"
                      title="Edit Quotation"
                    >
                      <Edit className="w-3.5 h-3.5 inline" />
                    </button>
                    <button
                      onClick={() => handleDeleteQuotation(q.id)}
                      className="text-rose-400 hover:text-rose-600 text-xs"
                      title="Delete Quotation"
                    >
                      <Trash2 className="w-3.5 h-3.5 inline" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* VIEW QUOTATION MODAL (Exact Matching Design) */}
      {viewQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-[540px] overflow-hidden shadow-2xl space-y-4 p-5 text-left">
            {/* Modal Title Bar */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-[15px] font-black text-slate-900 dark:text-slate-100 tracking-tight uppercase">
                QUOTATION {viewQuote.quoteNumber}
              </h3>
              <button
                onClick={() => setViewQuote(null)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Header 4-grid Summary Box with vertical dividers */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 bg-white dark:bg-slate-950 grid grid-cols-4 divide-x divide-slate-200 dark:divide-slate-800 text-[11px]">
              <div className="pr-2">
                <span className="text-[9px] font-extrabold text-slate-400 uppercase block tracking-wider mb-0.5">QUOTE NO.</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{viewQuote.quoteNumber}</span>
              </div>
              <div className="px-2">
                <span className="text-[9px] font-extrabold text-slate-400 uppercase block tracking-wider mb-0.5">CLIENT</span>
                <span className="font-bold text-slate-800 dark:text-slate-200 truncate block">{viewQuote.clientName}</span>
              </div>
              <div className="px-2">
                <span className="text-[9px] font-extrabold text-slate-400 uppercase block tracking-wider mb-0.5">VALID TILL</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{viewQuote.validUntil}</span>
              </div>
              <div className="pl-2">
                <span className="text-[9px] font-extrabold text-slate-400 uppercase block tracking-wider mb-0.5">VERSION</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{viewQuote.version}</span>
              </div>
            </div>

            {/* Line Items Table Box */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden text-xs bg-white dark:bg-slate-900">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50/80 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                  <tr>
                    <th className="py-2.5 px-3.5 w-[42%] font-extrabold text-slate-400">DESCRIPTION</th>
                    <th className="py-2.5 px-2 text-center w-[12%] font-extrabold text-slate-400">QTY</th>
                    <th className="py-2.5 px-2 text-left w-[14%] font-extrabold text-slate-400">UNIT</th>
                    <th className="py-2.5 px-3 text-right w-[16%] font-extrabold text-slate-400">RATE</th>
                    <th className="py-2.5 px-3.5 text-right w-[16%] font-extrabold text-slate-400">AMOUNT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {viewQuote.items && viewQuote.items.length > 0 ? (
                    viewQuote.items.map((item, idx) => (
                      <tr key={item.id || idx} className="align-middle">
                        <td className="py-3 px-3.5 font-semibold text-slate-700 dark:text-slate-200 text-xs leading-snug max-w-[190px] break-words">
                          {item.description}
                        </td>
                        <td className="py-3 px-2 text-center text-slate-800 dark:text-slate-200 font-semibold text-xs">
                          {item.qty}
                        </td>
                        <td className="py-3 px-2 text-slate-500 dark:text-slate-400 text-[11px] font-medium leading-tight max-w-[50px] break-words">
                          {item.unit}
                        </td>
                        <td className="py-3 px-3 text-right text-slate-700 dark:text-slate-300 font-semibold text-xs whitespace-nowrap">
                          {formatCurrency(item.rate)}
                        </td>
                        <td className="py-3 px-3.5 text-right font-bold text-slate-900 dark:text-slate-100 text-xs whitespace-nowrap">
                          {formatCurrency(item.amount)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-4 text-center text-slate-400">No items listed.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Total Right Aligned */}
            <div className="text-right pt-1 pb-1 pr-1">
              <span className="text-base font-black text-slate-900 dark:text-slate-100">
                Total: {formatCurrency(viewQuote.totalAmount)}
              </span>
            </div>

            {/* Modal Footer Bar */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-slate-600 dark:text-slate-400">Status:</span>
                {getStatusBadge(viewQuote.status)}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditQuote(viewQuote);
                    setViewQuote(null);
                  }}
                  className="px-3.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-all shadow-xs"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setViewQuote(null)}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-[#0F4C81] hover:bg-[#0C3B65] rounded-md transition-all shadow-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDIT QUOTATION MODAL */}
      {editQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-2xl overflow-hidden shadow-2xl p-5 space-y-4 text-left max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                Edit Quotation: {editQuote.quoteNumber}
              </h3>
              <button onClick={() => setEditQuote(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditQuotation} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">Quote No.</label>
                  <input
                    type="text"
                    value={editQuote.quoteNumber}
                    onChange={(e) => setEditQuote({ ...editQuote, quoteNumber: e.target.value })}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">Version</label>
                  <input
                    type="text"
                    value={editQuote.version}
                    onChange={(e) => setEditQuote({ ...editQuote, version: e.target.value })}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">Client Name</label>
                  <input
                    type="text"
                    value={editQuote.clientName}
                    onChange={(e) => setEditQuote({ ...editQuote, clientName: e.target.value })}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">Status</label>
                  <select
                    value={editQuote.status}
                    onChange={(e: any) => setEditQuote({ ...editQuote, status: e.target.value })}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 font-semibold"
                  >
                    <option value="ACCEPTED">ACCEPTED</option>
                    <option value="NEGOTIATION">NEGOTIATION</option>
                    <option value="SENT">SENT</option>
                    <option value="DRAFT">DRAFT</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </div>
              </div>

              {/* Line Items Editor */}
              <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-800 dark:text-slate-200">Line Items Breakdown</h4>
                  <button
                    type="button"
                    onClick={handleAddEditItem}
                    className="px-2.5 py-1 text-[11px] font-bold text-blue-600 bg-blue-50 dark:bg-blue-950/40 dark:text-blue-400 rounded hover:bg-blue-100"
                  >
                    + Add Line Item
                  </button>
                </div>

                <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                  <table className="w-full text-left">
                    <thead className="bg-slate-100 dark:bg-slate-950 text-[10px] font-bold text-slate-500 uppercase">
                      <tr>
                        <th className="py-2.5 px-3 w-[45%]">Description</th>
                        <th className="py-2.5 px-2 text-center w-16">Qty</th>
                        <th className="py-2.5 px-2 w-24">Unit</th>
                        <th className="py-2.5 px-3 text-right w-28">Rate (₹)</th>
                        <th className="py-2.5 px-3 text-right w-28">Amount (₹)</th>
                        <th className="py-2.5 px-2 text-center w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {editQuote.items.map((item) => (
                        <tr key={item.id} className="align-top">
                          <td className="p-1.5">
                            <textarea
                              rows={2}
                              value={item.description}
                              onChange={(e) => handleUpdateEditItem(item.id, 'description', e.target.value)}
                              className="w-full p-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded text-slate-900 dark:text-slate-100 text-xs font-medium resize-none leading-snug focus:border-blue-500 focus:outline-none"
                              placeholder="Enter item description..."
                            />
                          </td>
                          <td className="p-1.5">
                            <input
                              type="number"
                              value={item.qty}
                              onChange={(e) => handleUpdateEditItem(item.id, 'qty', Number(e.target.value))}
                              className="w-full p-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded text-center text-slate-900 dark:text-slate-100 text-xs font-semibold"
                            />
                          </td>
                          <td className="p-1.5">
                            <input
                              type="text"
                              value={item.unit}
                              onChange={(e) => handleUpdateEditItem(item.id, 'unit', e.target.value)}
                              className="w-full p-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded text-slate-900 dark:text-slate-100 text-xs"
                            />
                          </td>
                          <td className="p-1.5">
                            <input
                              type="number"
                              value={item.rate}
                              onChange={(e) => handleUpdateEditItem(item.id, 'rate', Number(e.target.value))}
                              className="w-full p-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded text-right font-semibold text-slate-900 dark:text-slate-100 text-xs"
                            />
                          </td>
                          <td className="p-1.5 text-right font-bold text-slate-900 dark:text-slate-100 text-xs pt-3">
                            {formatCurrency(item.amount)}
                          </td>
                          <td className="p-1.5 text-center pt-3">
                            <button
                              type="button"
                              onClick={() => handleRemoveEditItem(item.id)}
                              className="text-rose-500 hover:text-rose-700 p-1"
                            >
                              <X className="w-4 h-4 inline" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="p-3 bg-slate-50 dark:bg-slate-950 text-right font-black text-sm text-slate-900 dark:text-slate-100 border-t border-slate-200 dark:border-slate-800">
                    Total: {formatCurrency(editQuote.totalAmount)}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditQuote(null)}
                  className="px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0F4C81] hover:bg-[#0C3B65] text-white font-bold rounded-md shadow-sm"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE NEW QUOTATION MODAL */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-2xl overflow-hidden shadow-2xl p-5 space-y-4 text-left max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-blue-500" /> Create New Commercial Quotation
              </h3>
              <button onClick={() => setAddModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateQuotation} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">Quote Number</label>
                  <input
                    type="text"
                    placeholder="e.g. QT-2026-025"
                    value={newQuoteNo}
                    onChange={(e) => setNewQuoteNo(e.target.value)}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">Version</label>
                  <input
                    type="text"
                    value={newVersion}
                    onChange={(e) => setNewVersion(e.target.value)}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">Client Company *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mehta Builders"
                    value={newClient}
                    onChange={(e) => setNewClient(e.target.value)}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">Status</label>
                  <select
                    value={newStatus}
                    onChange={(e: any) => setNewStatus(e.target.value)}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 font-bold"
                  >
                    <option value="SENT">SENT</option>
                    <option value="NEGOTIATION">NEGOTIATION</option>
                    <option value="ACCEPTED">ACCEPTED</option>
                    <option value="DRAFT">DRAFT</option>
                  </select>
                </div>
              </div>

              {/* Items Table Form */}
              <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-800 dark:text-slate-200">Quotation Line Items</h4>
                  <button
                    type="button"
                    onClick={handleAddItemNew}
                    className="px-2.5 py-1 text-[11px] font-bold text-blue-600 bg-blue-50 dark:bg-blue-950/40 dark:text-blue-400 rounded hover:bg-blue-100"
                  >
                    + Add Item
                  </button>
                </div>

                <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                  <table className="w-full text-left">
                    <thead className="bg-slate-100 dark:bg-slate-950 text-[10px] font-bold text-slate-500 uppercase">
                      <tr>
                        <th className="py-2.5 px-3 w-[45%]">Description</th>
                        <th className="py-2.5 px-2 text-center w-16">Qty</th>
                        <th className="py-2.5 px-2 w-24">Unit</th>
                        <th className="py-2.5 px-3 text-right w-28">Rate (₹)</th>
                        <th className="py-2.5 px-3 text-right w-28">Amount (₹)</th>
                        <th className="py-2.5 px-2 text-center w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {newItems.map((item) => (
                        <tr key={item.id} className="align-top">
                          <td className="p-1.5">
                            <textarea
                              rows={2}
                              placeholder="Enter item description..."
                              value={item.description}
                              onChange={(e) => handleUpdateItemNew(item.id, 'description', e.target.value)}
                              className="w-full p-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded text-slate-900 dark:text-slate-100 text-xs font-medium resize-none leading-snug focus:border-blue-500 focus:outline-none"
                            />
                          </td>
                          <td className="p-1.5">
                            <input
                              type="number"
                              value={item.qty}
                              onChange={(e) => handleUpdateItemNew(item.id, 'qty', Number(e.target.value))}
                              className="w-full p-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded text-center text-slate-900 dark:text-slate-100 text-xs font-semibold"
                            />
                          </td>
                          <td className="p-1.5">
                            <input
                              type="text"
                              value={item.unit}
                              onChange={(e) => handleUpdateItemNew(item.id, 'unit', e.target.value)}
                              className="w-full p-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded text-slate-900 dark:text-slate-100 text-xs"
                            />
                          </td>
                          <td className="p-1.5">
                            <input
                              type="number"
                              value={item.rate}
                              onChange={(e) => handleUpdateItemNew(item.id, 'rate', Number(e.target.value))}
                              className="w-full p-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded text-right font-semibold text-slate-900 dark:text-slate-100 text-xs"
                            />
                          </td>
                          <td className="p-1.5 text-right font-bold text-slate-900 dark:text-slate-100 text-xs pt-3">
                            {formatCurrency(item.amount)}
                          </td>
                          <td className="p-1.5 text-center pt-3">
                            <button
                              type="button"
                              onClick={() => handleRemoveItemNew(item.id)}
                              className="text-rose-500 hover:text-rose-700 p-1"
                            >
                              <X className="w-4 h-4 inline" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="p-3 bg-slate-50 dark:bg-slate-950 text-right font-black text-sm text-slate-900 dark:text-slate-100 border-t border-slate-200 dark:border-slate-800">
                    Calculated Total: {formatCurrency(newItems.reduce((sum, i) => sum + (i.amount || 0), 0))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0F4C81] hover:bg-[#0C3B65] text-white font-bold rounded-md shadow-sm"
                >
                  Create Quotation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
