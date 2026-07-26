'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  FileText, Plus, Search, CheckCircle2, XCircle, 
  Clock, Download, Edit, Trash2, ShieldCheck, X, FileCheck 
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Quotation {
  id: string;
  quoteNumber: string;
  clientName: string;
  totalAmount: number;
  status: 'PENDING' | 'APPROVED' | 'DECLINED' | 'SENT';
  validUntil: string;
  items?: any[];
  adminNote?: string;
  createdAt: string;
}

export default function QuotationsPage() {
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isAdmin, setIsAdmin] = useState(true); // Admin permission toggle

  // New Quote Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [clientName, setClientName] = useState('');
  const [totalAmount, setTotalAmount] = useState(2500000);
  const [validDays, setValidDays] = useState(30);

  useEffect(() => {
    fetchQuotations();
  }, []);

  const fetchQuotations = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/crm/quotations');
      const json = await res.json();
      if (json && json.success && Array.isArray(json.data)) {
        const mapped = json.data.map((q: any) => ({
          id: q.id,
          quoteNumber: q.quoteNumber || q.quote_number || 'QT-2026-000',
          clientName: q.clientName || q.title || (q.customer ? q.customer.name : 'Client Name'),
          totalAmount: Number(q.totalAmount ?? q.amount ?? 0) || 0,
          status: q.status || 'PENDING',
          validUntil: q.validUntil ? new Date(q.validUntil).toISOString().split('T')[0] : '2026-08-30',
          createdAt: q.createdAt || new Date().toISOString()
        }));
        setQuotations(mapped);
      } else {
        setQuotations([
          {
            id: 'q-1',
            quoteNumber: 'QT-2026-089',
            clientName: 'Apex Developments Ltd',
            totalAmount: 14500000,
            status: 'PENDING',
            validUntil: '2026-08-30',
            createdAt: new Date().toISOString()
          },
          {
            id: 'q-2',
            quoteNumber: 'QT-2026-090',
            clientName: 'Metro Infrastructure Corp',
            totalAmount: 28000000,
            status: 'APPROVED',
            validUntil: '2026-09-15',
            createdAt: new Date().toISOString()
          }
        ]);
      }
    } catch (err) {
      console.error('Failed to fetch quotations:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName) return;

    const newQuoteNumber = `QT-2026-${(quotations.length + 101).toString()}`;
    const validUntilDate = new Date(Date.now() + validDays * 86400000).toISOString().split('T')[0];

    const body = {
      quoteNumber: newQuoteNumber,
      clientName,
      totalAmount: Number(totalAmount),
      status: 'PENDING',
      validUntil: validUntilDate
    };

    try {
      const res = await fetch('/api/crm/quotations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      if (res.ok) {
        alert(`Quotation ${newQuoteNumber} submitted to DB for Admin Approval!`);
        fetchQuotations();
        setModalOpen(false);
        setClientName('');
      } else {
        alert('Failed to save quotation');
      }
    } catch (err) {
      console.error(err);
      alert('Error saving quotation');
    }
  };

  const handleAdminApproval = async (id: string, action: 'APPROVE' | 'DECLINE') => {
    const adminNote = prompt(`Enter optional note for ${action.toLowerCase()}ing quotation:`, action === 'APPROVE' ? 'Approved by Admin' : 'Pricing needs adjustment');
    try {
      const res = await fetch(`/api/crm/quotations/${id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, adminNote })
      });

      if (res.ok) {
        alert(`Quotation status updated to ${action === 'APPROVE' ? 'APPROVED' : 'DECLINED'}!`);
        fetchQuotations();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleExportPDF = (q: Quotation) => {
    const content = `
      ======================================================
                    BUILDFLOW ERP - OFFICIAL QUOTATION
      ======================================================
      Quotation Number: ${q.quoteNumber}
      Client Name: ${q.clientName}
      Date: ${new Date(q.createdAt).toLocaleDateString()}
      Valid Until: ${q.validUntil}
      Status: ${q.status}
      ------------------------------------------------------
      TOTAL QUOTATION VALUE: ₹${q.totalAmount.toLocaleString()}
      ======================================================
    `;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${q.quoteNumber}_${(q.clientName || 'quotation').replace(/[^a-z0-9]/gi, '_')}.txt`;
    a.click();
  };

  const filteredQuotes = quotations.filter(q => {
    const searchLower = (search || '').toLowerCase();
    const clientStr = (q.clientName || '').toLowerCase();
    const quoteNumStr = (q.quoteNumber || '').toLowerCase();
    return clientStr.includes(searchLower) || quoteNumStr.includes(searchLower);
  });

  return (
    <div className="p-6 space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Commercial Quotations & Admin Approval"
        description="Draft sales estimates, send approval requests to Admin, export PDF documents, and track approval status."
        actions={
          <div className="flex items-center gap-3">
            <button
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#0F4C81] hover:bg-[#0C3B65] rounded-lg shadow-md transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Quotation</span>
            </button>
          </div>
        }
      />

      {/* Filter & Search Bar */}
      <div className="flex items-center justify-between gap-4 bg-slate-900/60 p-4 border border-slate-800 rounded-xl">
        <div className="relative w-72">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
          <input
            type="text"
            placeholder="Search Quote # or Client..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="text-xs text-slate-400 flex items-center gap-4">
          <span>Pending Approval: <strong className="text-amber-400">{quotations.filter(q => q.status === 'PENDING').length}</strong></span>
          <span>Approved: <strong className="text-emerald-400">{quotations.filter(q => q.status === 'APPROVED').length}</strong></span>
        </div>
      </div>

      {/* Quotations Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="bg-slate-950/80 text-slate-400 font-semibold border-b border-slate-800">
            <tr>
              <th className="p-3.5">Quotation #</th>
              <th className="p-3.5">Client Account</th>
              <th className="p-3.5">Total Value (₹)</th>
              <th className="p-3.5">Valid Until</th>
              <th className="p-3.5">Approval Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {filteredQuotes.map((q) => (
              <tr key={q.id} className="hover:bg-slate-850/50 transition-colors">
                <td className="p-3.5 font-bold font-mono text-blue-400">{q.quoteNumber}</td>
                <td className="p-3.5 font-semibold text-slate-100">{q.clientName}</td>
                <td className="p-3.5 font-bold text-slate-100">₹{q.totalAmount.toLocaleString()}</td>
                <td className="p-3.5 text-slate-400">{q.validUntil}</td>
                <td className="p-3.5">
                  <span className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border",
                    q.status === 'APPROVED' ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                    : q.status === 'DECLINED' ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                    : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                  )}>
                    {q.status === 'APPROVED' ? <CheckCircle2 className="w-3.5 h-3.5" />
                    : q.status === 'DECLINED' ? <XCircle className="w-3.5 h-3.5" />
                    : <Clock className="w-3.5 h-3.5" />}
                    {q.status}
                  </span>
                </td>
                <td className="p-3.5 text-right space-x-2">
                  {/* Admin Approval Actions */}
                  {isAdmin && q.status === 'PENDING' && (
                    <>
                      <button
                        onClick={() => handleAdminApproval(q.id, 'APPROVE')}
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[11px] font-bold transition-all shadow"
                        title="Approve Quotation"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleAdminApproval(q.id, 'DECLINE')}
                        className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded text-[11px] font-bold transition-all shadow"
                        title="Decline Quotation"
                      >
                        Decline
                      </button>
                    </>
                  )}

                  <button
                    onClick={() => handleExportPDF(q)}
                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded transition-colors inline-flex items-center gap-1"
                    title="Export / Download Document"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create Quotation Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-blue-400" /> Create Commercial Quotation
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateQuote} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Client Company Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apex Developments Ltd"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Total Quotation Value (₹) *</label>
                <input
                  type="number"
                  required
                  value={totalAmount}
                  onChange={(e) => setTotalAmount(Number(e.target.value))}
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:border-blue-500 focus:outline-none font-bold text-emerald-400"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Validity (Days)</label>
                <input
                  type="number"
                  value={validDays}
                  onChange={(e) => setValidDays(Number(e.target.value))}
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="bg-amber-950/30 border border-amber-800/40 p-3 rounded-lg text-amber-300 text-[11px] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0 text-amber-400" />
                <span>Submitted quotation will enter <strong>PENDING</strong> status until approved by Admin.</span>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0F4C81] text-white font-bold rounded-lg hover:bg-[#0C3B65]"
                >
                  Submit for Admin Approval
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
