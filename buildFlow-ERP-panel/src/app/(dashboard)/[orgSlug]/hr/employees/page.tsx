'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import {
  Search, Eye, X, Building, User, Mail, Phone, Calendar, UserCheck, Users,
  Building2, MapPin, CreditCard, Briefcase, Loader2, AlertCircle, UserPlus, RefreshCw
} from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { useParams } from 'next/navigation';

interface Department {
  id: string;
  name: string;
}

interface Designation {
  title: string;
}

interface Employee {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  phone?: string | null;
  status: string;
  joiningDate?: string | null;
  salary?: string | number | null;
  salaryBasis?: string | null;
  address?: string | null;
  country?: string | null;
  state?: string | null;
  city?: string | null;
  bankName?: string | null;
  accountNumber?: string | null;
  ifscCode?: string | null;
  upiId?: string | null;
  advanceBalance?: string | number | null;
  department?: Department | null;
  designation?: Designation | null;
  role?: { name: string } | null;
}

function money(val: string | number | null | undefined) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(val || 0));
}

async function readJson(res: Response) {
  const payload = await res.json().catch(() => null);
  if (!res.ok || payload?.success === false) {
    throw new Error(payload?.error?.message ?? 'Request failed');
  }
  return payload?.data ?? payload;
}

function getStatusColors(status: string) {
  switch (status?.toUpperCase()) {
    case 'ACTIVE': return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
    case 'INACTIVE': return 'bg-slate-500/10 text-slate-500 border-slate-400/20';
    case 'ON_LEAVE': return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
    case 'TERMINATED': return 'bg-rose-500/10 text-rose-600 border-rose-500/20';
    default: return 'bg-muted text-muted-foreground border-border';
  }
}

function getStatusLabel(status: string) {
  switch (status?.toUpperCase()) {
    case 'ACTIVE': return 'Active';
    case 'INACTIVE': return 'Inactive';
    case 'ON_LEAVE': return 'On Leave';
    case 'TERMINATED': return 'Terminated';
    default: return status ?? 'Unknown';
  }
}

function getInitials(name: string) {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export default function EmployeesPage() {
  const params = useParams();
  const slug = (params.orgSlug as string) || 'buildco';

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [viewEmployee, setViewEmployee] = useState<Employee | null>(null);
  const [profileTab, setProfileTab] = useState<'overview' | 'employment' | 'banking'>('overview');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [empData, deptData] = await Promise.all([
        fetch('/api/hr/employees', { cache: 'no-store' }).then(readJson),
        fetch('/api/hr/departments', { cache: 'no-store' }).then(readJson),
      ]);
      setEmployees(Array.isArray(empData) ? empData : []);
      setDepartments(Array.isArray(deptData) ? deptData : []);
    } catch (err: any) {
      setError(err.message || 'Failed to load employees');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      const term = searchQuery.toLowerCase().trim();
      const matchesSearch = !term || [
        emp.name,
        emp.employeeCode,
        emp.email,
        emp.phone ?? '',
        emp.designation?.title ?? '',
        emp.department?.name ?? '',
      ].some((v) => v.toLowerCase().includes(term));

      const matchesDept = deptFilter === 'ALL' || emp.department?.id === deptFilter;
      const matchesStatus = statusFilter === 'ALL' || emp.status?.toUpperCase() === statusFilter;

      return matchesSearch && matchesDept && matchesStatus;
    });
  }, [employees, searchQuery, deptFilter, statusFilter]);

  const totalCount = employees.length;
  const activeCount = employees.filter((e) => e.status?.toUpperCase() === 'ACTIVE').length;
  const onLeaveCount = employees.filter((e) => e.status?.toUpperCase() === 'ON_LEAVE').length;
  const deptsCount = new Set(employees.map((e) => e.department?.id).filter(Boolean)).size;

  const summaryCards = [
    { label: 'Total Employee Directory', value: totalCount, icon: Users, color: 'text-primary' },
    { label: 'Active Staff', value: activeCount, icon: UserCheck, color: 'text-emerald-500' },
    { label: 'On Leave', value: onLeaveCount, icon: Calendar, color: 'text-amber-500' },
    { label: 'Departments', value: deptsCount, icon: Building2, color: 'text-teal-500' },
  ];

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Employee Directory"
        description="Verify workforce profile structures, department roles, monthly base salaries, and employment details."
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={loadData}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-card hover:bg-muted transition-all cursor-pointer"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
              Refresh
            </button>
            <Link
              href={`/${slug}/hr/users-roles`}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
            >
              <UserPlus className="h-4 w-4" />
              <span>Onboard Employee</span>
            </Link>
          </div>
        }
      />

      {/* Error Banner */}
      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-600 text-xs font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="p-5 rounded-xl border border-border bg-card shadow-sm flex items-center gap-4">
              <div className={cn('h-10 w-10 rounded-lg bg-secondary/50 flex items-center justify-center', card.color)}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">{card.label}</span>
                <span className="text-xl font-black text-foreground">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /> : card.value}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Search & Filters */}
      <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-border bg-card shadow-sm flex-wrap">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search name, ID, email, designation..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-[#0F4C81]"
          />
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none"
          >
            <option value="ALL">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="ON_LEAVE">On Leave</option>
            <option value="INACTIVE">Inactive</option>
            <option value="TERMINATED">Terminated</option>
          </select>

          <span className="text-xs font-semibold text-muted-foreground whitespace-nowrap">
            Showing <strong>{filteredEmployees.length}</strong> of <strong>{totalCount}</strong>
          </span>
        </div>
      </div>

      {/* Employee Table */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Name</th>
              <th className="p-4">Employee ID</th>
              <th className="p-4">Department</th>
              <th className="p-4">Designation</th>
              <th className="p-4">Phone</th>
              <th className="p-4">Joining Date</th>
              <th className="p-4 text-right">Base Salary</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td colSpan={9} className="p-12 text-center">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-6 w-6 animate-spin" />
                    <span className="text-xs font-medium">Loading employees from database...</span>
                  </div>
                </td>
              </tr>
            ) : filteredEmployees.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-8 text-center text-muted-foreground italic text-xs">
                  {employees.length === 0
                    ? 'No employees found. Onboard your first employee from Users & Roles.'
                    : 'No employees match the selected filters.'}
                </td>
              </tr>
            ) : (
              filteredEmployees.map((emp) => (
                <tr key={emp.id} className="hover:bg-secondary/15 transition-all">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-[#0F4C81]/15 text-primary flex items-center justify-center font-bold text-xs uppercase shrink-0">
                        {getInitials(emp.name)}
                      </div>
                      <span className="font-extrabold text-foreground">{emp.name}</span>
                    </div>
                  </td>
                  <td className="p-4 font-mono text-muted-foreground font-bold">{emp.employeeCode}</td>
                  <td className="p-4 font-medium text-foreground">{emp.department?.name ?? '—'}</td>
                  <td className="p-4 text-muted-foreground">{emp.designation?.title ?? '—'}</td>
                  <td className="p-4 text-muted-foreground">{emp.phone ?? '—'}</td>
                  <td className="p-4 text-muted-foreground">
                    {emp.joiningDate ? new Date(emp.joiningDate).toLocaleDateString('en-IN') : '—'}
                  </td>
                  <td className="p-4 text-right font-black text-foreground">{money(emp.salary)}</td>
                  <td className="p-4">
                    <span className={cn('text-[9px] font-black px-2 py-0.5 rounded border uppercase', getStatusColors(emp.status))}>
                      {getStatusLabel(emp.status)}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => { setViewEmployee(emp); setProfileTab('overview'); }}
                      className="px-2.5 py-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-all border border-border inline-flex items-center gap-1 cursor-pointer text-[10px] font-bold"
                    >
                      <Eye className="h-3.5 w-3.5 text-primary" /> View Profile
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Employee Profile Modal */}
      {viewEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-border bg-card shrink-0">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-[#0F4C81]/15 text-primary flex items-center justify-center font-black text-sm">
                  {getInitials(viewEmployee.name)}
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-foreground">{viewEmployee.name}</h3>
                  <span className="text-[10px] text-muted-foreground">
                    {viewEmployee.employeeCode} · {viewEmployee.designation?.title ?? 'Staff'}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={cn('text-[9px] font-black px-2 py-0.5 rounded border uppercase', getStatusColors(viewEmployee.status))}>
                  {getStatusLabel(viewEmployee.status)}
                </span>
                <button onClick={() => setViewEmployee(null)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-border bg-secondary/20 px-5 text-xs font-bold gap-4 select-none shrink-0">
              {(['overview', 'employment', 'banking'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setProfileTab(tab)}
                  className={cn(
                    'py-2.5 border-b-2 transition-all cursor-pointer capitalize',
                    profileTab === tab ? 'border-[#0F4C81] text-primary' : 'border-transparent text-muted-foreground'
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="p-5 space-y-4 text-xs overflow-y-auto flex-1">
              {profileTab === 'overview' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                        <Building className="h-3 w-3" /> Department
                      </span>
                      <span className="font-semibold text-foreground block">{viewEmployee.department?.name ?? '—'}</span>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                        <User className="h-3 w-3" /> Designation
                      </span>
                      <span className="font-semibold text-foreground block">{viewEmployee.designation?.title ?? '—'}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-3 border-t border-border/80">
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                        <Mail className="h-3 w-3" /> Email
                      </span>
                      <span className="font-semibold text-foreground block break-all">{viewEmployee.email}</span>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                        <Phone className="h-3 w-3" /> Phone
                      </span>
                      <span className="font-semibold text-foreground block">{viewEmployee.phone ?? '—'}</span>
                    </div>
                  </div>
                  {(viewEmployee.address || viewEmployee.city) && (
                    <div className="pt-3 border-t border-border/80 space-y-1">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> Address
                      </span>
                      <span className="font-semibold text-foreground block">
                        {[viewEmployee.address, viewEmployee.city, viewEmployee.state, viewEmployee.country]
                          .filter(Boolean)
                          .join(', ')}
                      </span>
                    </div>
                  )}
                  {viewEmployee.role && (
                    <div className="pt-3 border-t border-border/80 space-y-1">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase">Role</span>
                      <span className="font-semibold text-foreground block">{viewEmployee.role.name}</span>
                    </div>
                  )}
                </div>
              )}

              {profileTab === 'employment' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                        <Calendar className="h-3 w-3" /> Joining Date
                      </span>
                      <span className="font-semibold text-foreground block">
                        {viewEmployee.joiningDate
                          ? new Date(viewEmployee.joiningDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
                          : '—'}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                        <Briefcase className="h-3 w-3" /> Salary Basis
                      </span>
                      <span className="font-semibold text-foreground block capitalize">
                        {viewEmployee.salaryBasis?.toLowerCase() ?? '—'}
                      </span>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-border/80">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase block mb-1">Base Salary</span>
                    <span className="font-black text-primary text-sm">{money(viewEmployee.salary)} / month</span>
                  </div>
                  {Number(viewEmployee.advanceBalance ?? 0) > 0 && (
                    <div className="pt-3 border-t border-border/80">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase block mb-1">Outstanding Advance</span>
                      <span className="font-black text-amber-600 text-sm">{money(viewEmployee.advanceBalance)}</span>
                    </div>
                  )}
                </div>
              )}

              {profileTab === 'banking' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase">Bank Name</span>
                      <span className="font-semibold text-foreground block">{viewEmployee.bankName ?? '—'}</span>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase">Account Number</span>
                      <span className="font-semibold text-foreground block font-mono">{viewEmployee.accountNumber ?? '—'}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-3 border-t border-border/80">
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase">IFSC Code</span>
                      <span className="font-semibold text-foreground block font-mono">{viewEmployee.ifscCode ?? '—'}</span>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                        <CreditCard className="h-3 w-3" /> UPI ID
                      </span>
                      <span className="font-semibold text-foreground block">{viewEmployee.upiId ?? '—'}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-border bg-secondary/10 shrink-0 flex justify-between items-center">
              <Link
                href={`/${slug}/hr/users-roles`}
                className="text-xs font-bold text-primary hover:underline"
              >
                Edit Employee →
              </Link>
              <button
                onClick={() => setViewEmployee(null)}
                className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
