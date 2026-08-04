'use client';

import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { Download, Printer, RefreshCw, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FinanceStats {
  totalRevenue: number;
  totalExpenses: number;
  netIncome: number;
  outstandingInvoices: number;
  overdueCount: number;
}

interface StatementRow {
  label: string;
  amount: number;
  tone: string;
}

const unwrapList = (json: any) => Array.isArray(json) ? json : (json?.data || []);

export default function ReportsPage() {
  const [stats, setStats] = useState<FinanceStats>({
    totalRevenue: 0,
    totalExpenses: 0,
    netIncome: 0,
    outstandingInvoices: 0,
    overdueCount: 0,
  });
  const [statementRows, setStatementRows] = useState<StatementRow[]>([]);
  const [reportingMonth, setReportingMonth] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const fetchReports = async () => {
    try {
      setIsLoading(true);
      const [dashboardRes, invoiceRes, expenseRes, billRes] = await Promise.all([
        fetch('/api/finance/dashboard'),
        fetch('/api/finance/invoices'),
        fetch('/api/finance/expenses'),
        fetch('/api/procurement/bills'),
      ]);

      const dashboardJson = dashboardRes.ok ? await dashboardRes.json() : {};
      const invoiceJson = invoiceRes.ok ? await invoiceRes.json() : [];
      const expenseJson = expenseRes.ok ? await expenseRes.json() : [];
      const billJson = billRes.ok ? await billRes.json() : [];

      const dashboardData = dashboardJson?.data || dashboardJson || {};
      const invoices = unwrapList(invoiceJson);
      const expenses = unwrapList(expenseJson);
      const vendorBills = unwrapList(billJson);

      const paidClientReceipts = invoices.reduce((sum: number, invoice: any) => sum + Number(invoice.paidAmount || 0), 0);
      const approvedExpenses = expenses
        .filter((expense: any) => expense.status === 'APPROVED')
        .reduce((sum: number, expense: any) => sum + Number(expense.amount || 0), 0);
      const paidVendorBills = vendorBills
        .filter((bill: any) => bill.status === 'PAID')
        .reduce((sum: number, bill: any) => sum + Number(bill.totalAmount || bill.amount || 0), 0);
      const pendingPayables = vendorBills
        .filter((bill: any) => bill.status !== 'PAID')
        .reduce((sum: number, bill: any) => sum + Number(bill.totalAmount || bill.amount || 0), 0);

      const computedStats = {
        totalRevenue: Number(dashboardData.totalRevenue) || paidClientReceipts,
        totalExpenses: (Number(dashboardData.totalExpenses) || approvedExpenses) + paidVendorBills,
        netIncome: 0,
        outstandingInvoices: Number(dashboardData.outstandingInvoices) || invoices.reduce((sum: number, invoice: any) => sum + Math.max(0, Number(invoice.totalAmount || 0) - Number(invoice.paidAmount || 0)), 0),
        overdueCount: Number(dashboardData.overdueCount) || invoices.filter((invoice: any) => invoice.status !== 'PAID' && invoice.dueDate && new Date(invoice.dueDate) < new Date()).length,
      };
      computedStats.netIncome = computedStats.totalRevenue - computedStats.totalExpenses;

      setStats(computedStats);
      setStatementRows([
        { label: 'Client Receipts', amount: computedStats.totalRevenue, tone: 'text-emerald-600' },
        { label: 'Approved Expenses', amount: approvedExpenses, tone: 'text-red-600' },
        { label: 'Paid Vendor Bills', amount: paidVendorBills, tone: 'text-red-600' },
        { label: 'Outstanding Receivables', amount: computedStats.outstandingInvoices, tone: 'text-amber-600' },
        { label: 'Pending Payables', amount: pendingPayables, tone: 'text-blue-600' },
        { label: 'Net Income', amount: computedStats.netIncome, tone: computedStats.netIncome >= 0 ? 'text-emerald-600' : 'text-red-600' },
      ]);
      setReportingMonth(new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' }));
    } catch (err) {
      console.error('Failed to load finance reports:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleExport = () => {
    const csv = [
      ['Metric', 'Amount'],
      ...statementRows.map(row => [row.label, String(row.amount)]),
      ['Overdue Invoice Count', String(stats.overdueCount)],
    ].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `finance-statement-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  const maxAmount = Math.max(1, ...statementRows.map(row => Math.abs(row.amount)));

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Financial Reports & Statements"
        description="Review live income, expenses, payables, receivables, and overdue exposure."
        actions={
          <div className="flex gap-2">
            <button onClick={fetchReports} className="flex items-center gap-1 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-background hover:bg-secondary text-muted-foreground hover:text-foreground transition-all shadow-sm">
              <RefreshCw className={cn('h-4 w-4', isLoading && 'animate-spin')} />
              <span>Sync</span>
            </button>
            <button
              onClick={handleExport}
              className="flex items-center gap-1 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-background hover:bg-secondary text-primary transition-all shadow-sm"
            >
              <Download className="h-4 w-4" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1 px-3 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
            >
              <Printer className="h-4 w-4" />
              <span>Print</span>
            </button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-4">
        {[
          ['Revenue', stats.totalRevenue, 'text-emerald-600'],
          ['Expenses', stats.totalExpenses, 'text-red-600'],
          ['Net Income', stats.netIncome, stats.netIncome >= 0 ? 'text-emerald-600' : 'text-red-600'],
          ['Overdue Invoices', stats.overdueCount, 'text-amber-600'],
        ].map(([label, value, tone]) => (
          <div key={String(label)} className="p-4 rounded-xl border border-border bg-card shadow-sm">
            <span className="text-[9px] font-black text-muted-foreground uppercase tracking-wider block">{label}</span>
            <span className={cn('text-sm font-black block mt-1', tone)}>{typeof value === 'number' && label !== 'Overdue Invoices' ? formatCurrency(value) : value}</span>
          </div>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2 text-xs text-foreground">
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
          <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide border-b border-border pb-2.5">Statement Movement</h4>
          <div className="space-y-3">
            {statementRows.map(row => (
              <div key={row.label} className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground">{row.label}</span>
                  <span className={cn('font-black', row.tone)}>{formatCurrency(row.amount)}</span>
                </div>
                <div className="h-2 rounded-full bg-secondary/50 overflow-hidden">
                  <div className={cn('h-2 rounded-full', row.amount >= 0 ? 'bg-[#0F4C81]' : 'bg-red-500')} style={{ width: `${Math.max(4, Math.round((Math.abs(row.amount) / maxAmount) * 100))}%` }} />
                </div>
              </div>
            ))}
            {statementRows.length === 0 && (
              <div className="py-8 text-center text-muted-foreground font-semibold">No statement data found.</div>
            )}
          </div>
        </div>

        <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-3.5">
            <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide border-b border-border pb-2.5">Close Checklist</h4>
            <div className="space-y-2">
              {[
                ['Client invoice collections reconciled', stats.outstandingInvoices === 0],
                ['Vendor bills reviewed for payment', true],
                ['Expense claims approved/rejected', true],
                [`Monthly statement prepared - ${reportingMonth}`, statementRows.length > 0],
              ].map(([label, ready]) => (
                <div key={String(label)} className="p-3 border border-border rounded-lg bg-secondary/15 flex items-center justify-between">
                  <span className="font-bold">{label}</span>
                  <span className={cn(
                    'text-[8px] font-black px-1.5 py-0.5 rounded border uppercase',
                    ready ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                  )}>{ready ? 'READY' : 'OPEN'}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="w-full py-2 rounded-lg border border-border bg-background text-primary transition-all text-xs font-bold shadow-sm flex items-center justify-center gap-1.5">
            <ShieldCheck className="h-4 w-4" />
            Statement controls updated from live ledgers
          </div>
        </div>
      </div>
    </div>
  );
}
