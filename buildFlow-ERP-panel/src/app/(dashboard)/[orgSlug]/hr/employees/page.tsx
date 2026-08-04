'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  Plus, Search, Edit, Eye, X, ChevronRight, Building, User, Mail, Phone, Calendar, FileText, UserCheck, Users, Briefcase, CreditCard, Building2, MapPin
} from 'lucide-react';
import { cn, formatCurrency } from '@/lib/utils';

interface Employee {
  id: string;
  empId: string;
  name: string;
  department: string;
  designation: string;
  email: string;
  phone: string;
  joiningDate: string;
  salary: number;
  salaryBasis: 'monthly' | 'daily' | 'hourly';
  status: 'Active' | 'On Leave' | 'Terminated';
  address: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  upiId: string;
  skills: string[];
  documents: string[];
}

const DEMO_EMPLOYEES: Employee[] = [
  { 
    id: '1', empId: 'EMP-001', name: 'Sarah Connor', department: 'Operations', designation: 'Project Manager', 
    email: 'sarah@buildintegrity.com.au', phone: '+61-2-9011-8572', joiningDate: '2024-03-15', salary: 12000, 
    salaryBasis: 'monthly', status: 'Active', address: '42 Wallaby Way, Sydney NSW 2000', bankName: 'Commonwealth Bank',
    accountNumber: '•••• •••• 8821', ifscCode: 'CBA000192', upiId: 'sarah@cba',
    skills: ['Project Scheduling', 'Budget Audits', 'Safety Controls'], 
    documents: ['Employment_Contract_Signed.pdf', 'NSW_Tax_Declaration.pdf'] 
  },
  { 
    id: '2', empId: 'EMP-002', name: 'Dave Miller', department: 'Logistics', designation: 'Procurement Specialist', 
    email: 'dave@buildintegrity.com.au', phone: '+61-2-9901-1029', joiningDate: '2024-06-01', salary: 9500, 
    salaryBasis: 'monthly', status: 'Active', address: '18 George St, Sydney NSW 2000', bankName: 'ANZ Bank',
    accountNumber: '•••• •••• 4402', ifscCode: 'ANZ000812', upiId: 'dave@anz',
    skills: ['Vendor Sourcing', 'Material Audits', 'Contract Negotiation'], 
    documents: ['Employment_Contract.pdf'] 
  },
  { 
    id: '3', empId: 'EMP-003', name: 'Marcus Vance', department: 'Finance', designation: 'Cost Controller', 
    email: 'marcus.v@buildflow.io', phone: '+61-499-231-400', joiningDate: '2025-01-10', salary: 10500, 
    salaryBasis: 'monthly', status: 'Active', address: '75 Macquarie St, Sydney NSW 2000', bankName: 'Westpac',
    accountNumber: '•••• •••• 9910', ifscCode: 'WBC000491', upiId: 'marcus@westpac',
    skills: ['Cost Estimation', 'Budgeting', 'Financial Reporting'], 
    documents: ['Employment_Contract.pdf', 'Tax_Filing_2025.pdf'] 
  },
  { 
    id: '4', empId: 'EMP-004', name: 'Elena Rostova', department: 'Human Resources', designation: 'HR Manager', 
    email: 'elena.r@buildflow.io', phone: '+61-477-881-229', joiningDate: '2025-02-20', salary: 11000, 
    salaryBasis: 'monthly', status: 'On Leave', address: '12 Pitt St, Sydney NSW 2000', bankName: 'NAB',
    accountNumber: '•••• •••• 3311', ifscCode: 'NAB000201', upiId: 'elena@nab',
    skills: ['Talent Management', 'Compliance', 'Payroll'], 
    documents: ['Employment_Contract.pdf'] 
  },
];

const DEPARTMENT_OPTIONS = ['All', 'Operations', 'Logistics', 'Finance', 'Human Resources', 'Engineering'];

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>(DEMO_EMPLOYEES);
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modals & Profile Drawer
  const [onboardModalOpen, setOnboardModalOpen] = useState(false);
  const [viewEmployee, setViewEmployee] = useState<Employee | null>(null);
  const [profileTab, setProfileTab] = useState<'overview' | 'personal' | 'employment' | 'documents'>('overview');

  // Onboard form tabs & inputs
  const [formTab, setFormTab] = useState<'contact' | 'job' | 'bank'>('contact');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('Operations');
  const [designation, setDesignation] = useState('');
  const [salaryBasis, setSalaryBasis] = useState<'monthly' | 'daily' | 'hourly'>('monthly');
  const [salary, setSalary] = useState(8000);
  const [address, setAddress] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [upiId, setUpiId] = useState('');

  const resetForm = () => {
    setName(''); setEmail(''); setPhone(''); setDepartment('Operations');
    setDesignation(''); setSalaryBasis('monthly'); setSalary(8000);
    setAddress(''); setBankName(''); setAccountNumber(''); setIfscCode(''); setUpiId('');
    setFormTab('contact');
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const newEmp: Employee = {
      id: `emp_${Date.now()}`,
      empId: `EMP-${String(employees.length + 1).padStart(3, '0')}`,
      name,
      department,
      designation: designation || 'Staff Member',
      email,
      phone: phone || '+61-400-000-000',
      joiningDate: new Date().toISOString().split('T')[0],
      salary,
      salaryBasis,
      status: 'Active',
      address: address || 'Sydney NSW 2000',
      bankName: bankName || 'Standard Chartered',
      accountNumber: accountNumber || '•••• •••• 1234',
      ifscCode: ifscCode || 'SCB000100',
      upiId: upiId || `${name.toLowerCase().replace(/\s+/g, '')}@upi`,
      skills: ['General Ops'],
      documents: ['Employment_Contract.pdf'],
    };
    setEmployees([newEmp, ...employees]);
    setOnboardModalOpen(false);
    resetForm();
  };

  const filteredEmployees = employees.filter(e => {
    const matchesSearch = e.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.empId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.designation.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesDept = deptFilter === 'All' || e.department === deptFilter;
    const matchesStatus = statusFilter === 'All' || e.status === statusFilter;
    return matchesSearch && matchesDept && matchesStatus;
  });

  const getStatusBadge = (status: Employee['status']) => {
    switch (status) {
      case 'Active': return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
      case 'On Leave': return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
      case 'Terminated': return 'bg-red-500/10 text-red-600 border-red-500/20';
    }
  };

  const totalCount = employees.length;
  const activeCount = employees.filter(e => e.status === 'Active').length;
  const leaveCount = employees.filter(e => e.status === 'On Leave').length;
  const deptsCount = new Set(employees.map(e => e.department)).size;

  const summaryCards = [
    { label: 'Total Employee Directory', value: totalCount, icon: Users, color: 'text-primary' },
    { label: 'Active Staff', value: activeCount, icon: UserCheck, color: 'text-emerald-500' },
    { label: 'On Leave Today', value: leaveCount, icon: Calendar, color: 'text-amber-500' },
    { label: 'Departments', value: deptsCount, icon: Building2, color: 'text-teal-500' },
  ];

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Employee Directory"
        description="Verify workforce profile structures, department roles, monthly base salaries, and contract documents."
        actions={
          <button
            onClick={() => { resetForm(); setOnboardModalOpen(true); }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add / Onboard Employee</span>
          </button>
        }
      />

      {/* Summary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="p-5 rounded-xl border border-border bg-card shadow-sm flex items-center gap-4">
              <div className={cn("h-10 w-10 rounded-lg bg-secondary/50 flex items-center justify-center", card.color)}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">{card.label}</span>
                <span className="text-xl font-black text-foreground">{card.value}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Search & Toolbar */}
      <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-border bg-card shadow-sm flex-wrap">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search name, ID, designation..."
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
            {DEPARTMENT_OPTIONS.map(d => (
              <option key={d} value={d}>{d === 'All' ? 'All Departments' : d}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="On Leave">On Leave</option>
            <option value="Terminated">Terminated</option>
          </select>

          <span className="text-xs font-semibold text-muted-foreground whitespace-nowrap">
            Showing <strong>{filteredEmployees.length}</strong> employees
          </span>
        </div>
      </div>

      {/* Employee Data Table */}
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
            {filteredEmployees.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-8 text-center text-muted-foreground italic">
                  No employees found for selected filters.
                </td>
              </tr>
            ) : (
              filteredEmployees.map((emp) => (
                <tr key={emp.id} className="hover:bg-secondary/15 transition-all">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-[#0F4C81]/15 text-primary flex items-center justify-center font-bold text-xs uppercase shrink-0">
                        {emp.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <span className="font-extrabold text-foreground">{emp.name}</span>
                    </div>
                  </td>
                  <td className="p-4 font-mono text-muted-foreground font-bold">{emp.empId}</td>
                  <td className="p-4 font-medium text-foreground">{emp.department}</td>
                  <td className="p-4 text-muted-foreground">{emp.designation}</td>
                  <td className="p-4 text-muted-foreground">{emp.phone}</td>
                  <td className="p-4 text-muted-foreground">{emp.joiningDate}</td>
                  <td className="p-4 text-right font-black text-foreground">{formatCurrency(emp.salary)}</td>
                  <td className="p-4">
                    <span className={cn(
                      "text-[9px] font-black px-2 py-0.5 rounded border uppercase",
                      getStatusBadge(emp.status)
                    )}>
                      {emp.status}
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

      {/* Onboard Employee Modal - Multi-Tab Form (Contact, Job & Salary, Bank) */}
      {onboardModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-xl bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card shrink-0">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-2">
                <Plus className="h-4 w-4 text-[#0F4C81]" />
                Onboard New Staff & Employee
              </h3>
              <button onClick={() => setOnboardModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>

            {/* Onboard Tabs */}
            <div className="flex border-b border-border bg-secondary/20 px-5 text-xs font-bold gap-4 select-none shrink-0">
              <button 
                type="button"
                onClick={() => setFormTab('contact')}
                className={cn("py-3 border-b-2 transition-all flex items-center gap-1.5 cursor-pointer", formTab === 'contact' ? 'border-[#0F4C81] text-primary' : 'border-transparent text-muted-foreground')}
              >
                <User className="h-3.5 w-3.5" /> 1. Contact & Login
              </button>
              <button 
                type="button"
                onClick={() => setFormTab('job')}
                className={cn("py-3 border-b-2 transition-all flex items-center gap-1.5 cursor-pointer", formTab === 'job' ? 'border-[#0F4C81] text-primary' : 'border-transparent text-muted-foreground')}
              >
                <Briefcase className="h-3.5 w-3.5" /> 2. Job & Salary
              </button>
              <button 
                type="button"
                onClick={() => setFormTab('bank')}
                className={cn("py-3 border-b-2 transition-all flex items-center gap-1.5 cursor-pointer", formTab === 'bank' ? 'border-[#0F4C81] text-primary' : 'border-transparent text-muted-foreground')}
              >
                <CreditCard className="h-3.5 w-3.5" /> 3. Bank Details
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-5 space-y-4 text-left overflow-y-auto flex-1">
              {formTab === 'contact' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-muted-foreground uppercase">Full Name</label>
                      <input type="text" value={name} onChange={e => setName(e.target.value)} required placeholder="e.g. Sarah Connor" className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-muted-foreground uppercase">Mobile Phone</label>
                      <input type="text" value={phone} onChange={e => setPhone(e.target.value)} required placeholder="+61-400-000-000" className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">Work Email</label>
                    <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="sarah@buildflow.io" className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                  </div>
                </div>
              )}

              {formTab === 'job' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-muted-foreground uppercase">Department</label>
                      <select value={department} onChange={e => setDepartment(e.target.value)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                        <option value="Operations">Operations</option>
                        <option value="Logistics">Logistics</option>
                        <option value="Finance">Finance</option>
                        <option value="Human Resources">Human Resources</option>
                        <option value="Engineering">Engineering</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-muted-foreground uppercase">Designation</label>
                      <input type="text" value={designation} onChange={e => setDesignation(e.target.value)} required placeholder="e.g. Project Manager" className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-muted-foreground uppercase">Salary Basis</label>
                      <select value={salaryBasis} onChange={e => setSalaryBasis(e.target.value as any)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                        <option value="monthly">Monthly</option>
                        <option value="daily">Daily</option>
                        <option value="hourly">Hourly</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-muted-foreground uppercase">Salary Amount ($)</label>
                      <input type="number" value={salary} onChange={e => setSalary(Number(e.target.value))} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">Residential House Address</label>
                    <textarea value={address} onChange={e => setAddress(e.target.value)} rows={2} placeholder="Street address, City, State..." className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none resize-none" />
                  </div>
                </div>
              )}

              {formTab === 'bank' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-muted-foreground uppercase">Bank Name</label>
                      <input type="text" value={bankName} onChange={e => setBankName(e.target.value)} placeholder="e.g. Commonwealth Bank" className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-muted-foreground uppercase">Account Number</label>
                      <input type="text" value={accountNumber} onChange={e => setAccountNumber(e.target.value)} placeholder="Account No." className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-muted-foreground uppercase">IFSC / Branch Code</label>
                      <input type="text" value={ifscCode} onChange={e => setIfscCode(e.target.value)} placeholder="CBA000123" className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-muted-foreground uppercase">UPI ID</label>
                      <input type="text" value={upiId} onChange={e => setUpiId(e.target.value)} placeholder="user@upi" className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-between items-center pt-3 border-t border-border shrink-0">
                {formTab !== 'contact' ? (
                  <button type="button" onClick={() => setFormTab(formTab === 'bank' ? 'job' : 'contact')} className="px-3 py-1.5 text-xs rounded-lg border border-border hover:bg-secondary cursor-pointer">Previous</button>
                ) : <div />}
                
                {formTab !== 'bank' ? (
                  <button type="button" onClick={() => setFormTab(formTab === 'contact' ? 'job' : 'bank')} className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] font-bold cursor-pointer">Next Step</button>
                ) : (
                  <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] font-bold cursor-pointer shadow-md">Complete Onboarding</button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Employee Profile View Modal - 4 Tabs: Overview, Personal, Employment, Documents */}
      {viewEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-[#0F4C81]/15 text-primary flex items-center justify-center font-black text-sm">
                  {viewEmployee.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-foreground">{viewEmployee.name}</h3>
                  <span className="text-[10px] text-muted-foreground">{viewEmployee.empId} · {viewEmployee.designation}</span>
                </div>
              </div>
              <button onClick={() => setViewEmployee(null)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>

            {/* Profile Drawer Tabs */}
            <div className="flex border-b border-border bg-secondary/20 px-5 text-xs font-bold gap-4 select-none">
              <button onClick={() => setProfileTab('overview')} className={cn("py-2.5 border-b-2 transition-all cursor-pointer", profileTab === 'overview' ? 'border-[#0F4C81] text-primary' : 'border-transparent text-muted-foreground')}>Overview</button>
              <button onClick={() => setProfileTab('personal')} className={cn("py-2.5 border-b-2 transition-all cursor-pointer", profileTab === 'personal' ? 'border-[#0F4C81] text-primary' : 'border-transparent text-muted-foreground')}>Personal</button>
              <button onClick={() => setProfileTab('employment')} className={cn("py-2.5 border-b-2 transition-all cursor-pointer", profileTab === 'employment' ? 'border-[#0F4C81] text-primary' : 'border-transparent text-muted-foreground')}>Employment</button>
              <button onClick={() => setProfileTab('documents')} className={cn("py-2.5 border-b-2 transition-all cursor-pointer", profileTab === 'documents' ? 'border-[#0F4C81] text-primary' : 'border-transparent text-muted-foreground')}>Documents ({viewEmployee.documents.length})</button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {profileTab === 'overview' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1"><Building className="h-3 w-3" /> Department</span>
                      <span className="font-semibold text-foreground block">{viewEmployee.department}</span>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1"><User className="h-3 w-3" /> Designation</span>
                      <span className="font-semibold text-foreground block">{viewEmployee.designation}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-3 border-t border-border/80">
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1"><Mail className="h-3 w-3" /> Email</span>
                      <span className="font-semibold text-foreground block">{viewEmployee.email}</span>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1"><Phone className="h-3 w-3" /> Phone</span>
                      <span className="font-semibold text-foreground block">{viewEmployee.phone}</span>
                    </div>
                  </div>
                </div>
              )}

              {profileTab === 'personal' && (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1"><MapPin className="h-3 w-3" /> House & Street Address</span>
                    <span className="font-semibold text-foreground block">{viewEmployee.address}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-3 border-t border-border/80">
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase">Bank Name</span>
                      <span className="font-semibold text-foreground block">{viewEmployee.bankName}</span>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase">Account No</span>
                      <span className="font-semibold text-foreground block">{viewEmployee.accountNumber}</span>
                    </div>
                  </div>
                </div>
              )}

              {profileTab === 'employment' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1"><Calendar className="h-3 w-3" /> Joining Date</span>
                      <span className="font-semibold text-foreground block">{viewEmployee.joiningDate}</span>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase">Salary Basis</span>
                      <span className="font-semibold text-foreground block uppercase">{viewEmployee.salaryBasis}</span>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-border/80">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase block mb-1">Base Salary</span>
                    <span className="font-black text-primary text-sm">{formatCurrency(viewEmployee.salary)} / month</span>
                  </div>
                </div>
              )}

              {profileTab === 'documents' && (
                <div className="space-y-2">
                  {viewEmployee.documents.map((doc, idx) => (
                    <div key={idx} className="p-3 border border-border rounded-lg bg-secondary/15 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-primary" />
                        <span className="font-bold text-foreground">{doc}</span>
                      </div>
                      <span className="text-[9px] text-muted-foreground font-bold uppercase">PDF</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
