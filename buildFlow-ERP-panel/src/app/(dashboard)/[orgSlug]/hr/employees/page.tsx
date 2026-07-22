'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  Plus, Check, X, Building, User, Mail, Phone, Calendar, ShieldCheck, FileText, ChevronRight
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmployeeProfile {
  id: string;
  name: string;
  department: string;
  role: string;
  email: string;
  phone: string;
  salary: number;
  skills: string[];
  documents: string[];
}

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<EmployeeProfile[]>([
    {
      id: '1',
      name: 'Sarah Connor',
      department: 'Operations',
      role: 'Project Manager',
      email: 'sarah@buildintegrity.com.au',
      phone: '+61-2-9011-8572',
      salary: 12000,
      skills: ['Project Scheduling', 'Budget Audits', 'Safety Controls'],
      documents: ['Employment_Contract_Signed.pdf', 'NSW_Tax_Declaration.pdf']
    },
    {
      id: '2',
      name: 'Dave Miller',
      department: 'Logistics',
      role: 'Procurement Specialist',
      email: 'dave@buildintegrity.com.au',
      phone: '+61-2-9901-1029',
      salary: 9500,
      skills: ['Vendor Sourcing', 'Material Audits', 'Contract Neg.'],
      documents: ['Employment_Contract.pdf']
    }
  ]);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('Operations');
  const [role, setRole] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [salary, setSalary] = useState(8000);
  const [skillsStr, setSkillsStr] = useState('Safety, Concrete');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const newEmp: EmployeeProfile = {
      id: `emp_${Date.now()}`,
      name,
      department,
      role,
      email,
      phone,
      salary,
      skills: skillsStr.split(',').map(s => s.trim()),
      documents: ['Standard_Tax_Declaration.pdf']
    };
    setEmployees([...employees, newEmp]);
    setModalOpen(false);
  };

  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeProfile>(employees[0]);
  const [activeTab, setActiveTab] = useState<'profile' | 'skills' | 'documents'>('profile');

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Employees Directory"
        description="Verify workforce profile structures, department roles, monthly base salaries, and contract documents."
        actions={
          <button 
            onClick={() => { setName(''); setRole(''); setEmail(''); setPhone(''); setSalary(8000); setModalOpen(true); }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
          >
            <Plus className="h-4 w-4" />
            <span>Onboard Employee</span>
          </button>
        }
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Left side list */}
        <div className="p-4 rounded-xl border border-border bg-card/65 flex flex-col h-[480px]">
          <h4 className="text-xs font-black text-foreground uppercase tracking-wide mb-3 border-b border-border pb-2">Active Workforce</h4>
          <div className="flex-1 space-y-2 overflow-y-auto">
            {employees.map(e => (
              <div 
                key={e.id} 
                onClick={() => { setSelectedEmployee(e); setActiveTab('profile'); }}
                className={cn(
                  "p-3 rounded-lg border text-left cursor-pointer transition-all flex items-center justify-between",
                  selectedEmployee.id === e.id 
                    ? "border-primary bg-primary/5 shadow-sm font-bold" 
                    : "border-border hover:bg-secondary/15"
                )}
              >
                <div className="space-y-0.5 max-w-[80%]">
                  <span className="text-xs font-bold text-foreground block truncate">{e.name}</span>
                  <span className="text-[10px] text-muted-foreground block truncate">{e.department} - {e.role}</span>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
              </div>
            ))}
          </div>
        </div>

        {/* Right side workspaces */}
        <div className="md:col-span-2 p-5 rounded-xl border border-border bg-card flex flex-col h-[480px] shadow-sm overflow-hidden">
          {/* Header */}
          <div className="flex items-center gap-2.5 border-b border-border pb-3 mb-4">
            <div className="h-9 w-9 rounded-lg bg-[#0F4C81]/15 text-primary flex items-center justify-center font-black text-xs shrink-0">
              {selectedEmployee.name.charAt(0)}
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-foreground">{selectedEmployee.name}</h3>
              <span className="text-[10px] text-muted-foreground">{selectedEmployee.department} $\rightarrow$ {selectedEmployee.role}</span>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-border text-[9px] font-black uppercase tracking-wider gap-4 pb-2 select-none overflow-x-auto">
            <button onClick={() => setActiveTab('profile')} className={cn("pb-1.5 border-b-2 px-0.5", activeTab === 'profile' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Profile</button>
            <button onClick={() => setActiveTab('skills')} className={cn("pb-1.5 border-b-2 px-0.5", activeTab === 'skills' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Skills & Training</button>
            <button onClick={() => setActiveTab('documents')} className={cn("pb-1.5 border-b-2 px-0.5", activeTab === 'documents' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>Documents ({selectedEmployee.documents.length})</button>
          </div>

          {/* Viewport */}
          <div className="flex-1 overflow-y-auto pt-4 text-xs space-y-4">
            {activeTab === 'profile' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1"><Building className="h-3 w-3" /> Department</span>
                    <span className="font-semibold text-foreground block">{selectedEmployee.department}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1"><User className="h-3 w-3" /> Job Role Title</span>
                    <span className="font-semibold text-foreground block">{selectedEmployee.role}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 pt-3 border-t border-border/80">
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1"><Mail className="h-3 w-3" /> Work Email</span>
                    <span className="font-semibold text-foreground block">{selectedEmployee.email}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1"><Phone className="h-3 w-3" /> Telephone Contact</span>
                    <span className="font-semibold text-foreground block">{selectedEmployee.phone}</span>
                  </div>
                </div>
                <div className="pt-3 border-t border-border/80">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase block mb-1">Gross Monthly Base Salary</span>
                  <span className="font-black text-primary text-sm">{formatCurrency(selectedEmployee.salary)} / Month</span>
                </div>
              </div>
            )}

            {activeTab === 'skills' && (
              <div className="space-y-2">
                <span className="text-[9px] font-bold text-muted-foreground uppercase block mb-2">Acquired Competencies:</span>
                <div className="flex flex-wrap gap-2">
                  {selectedEmployee.skills.map((s, idx) => (
                    <span key={idx} className="px-2.5 py-1 text-[10px] font-bold rounded-lg border border-border bg-secondary/35 text-foreground">{s}</span>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'documents' && (
              <div className="space-y-2">
                {selectedEmployee.documents.map((doc, idx) => (
                  <div key={idx} className="p-3 border border-border rounded-lg bg-secondary/15 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4.5 w-4.5 text-primary" />
                      <span className="font-bold text-foreground">{doc}</span>
                    </div>
                    <span className="text-[9px] text-muted-foreground font-bold uppercase">PDF File</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Onboard Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Onboard Employee</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Employee Name</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Department</label>
                  <select value={department} onChange={e => setDepartment(e.target.value)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="Operations">Operations</option>
                    <option value="Logistics">Logistics</option>
                    <option value="Finance">Finance</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Job Role</label>
                  <input type="text" value={role} onChange={e => setRole(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Email</label>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Phone</label>
                  <input type="text" value={phone} onChange={e => setPhone(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Monthly Salary ($)</label>
                  <input type="number" value={salary} onChange={e => setSalary(Number(e.target.value))} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Skills (Comma-separated)</label>
                  <input type="text" value={skillsStr} onChange={e => setSkillsStr(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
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
