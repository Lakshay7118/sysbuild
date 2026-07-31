'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  UserPlus, Search, Edit, Trash2, X, Users, ShieldCheck, Lock, CheckCircle2, UserCheck, ShieldAlert, KeyRound, Filter
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface OrgUser {
  id: string;
  empId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: 'PROJECT_MANAGER' | 'SITE_ENGINEER' | 'SUBCONTRACTOR' | 'FINANCE' | string;
  department: string;
  status: 'ACTIVE' | 'INACTIVE';
  lastLogin: string;
  permissions: string[]; // Module access slugs
}

const ALL_ERP_MODULES = [
  { id: 'dashboard', name: 'Dashboard', desc: 'Overview & AI Copilot' },
  { id: 'crm', name: 'CRM', desc: 'Leads, Clients, Quotations' },
  { id: 'projects', name: 'Projects', desc: 'BOQ, Timeline, Milestones' },
  { id: 'procurement', name: 'Procurement', desc: 'Orders, GRN, Vendors, Inventory' },
  { id: 'resources', name: 'Resources', desc: 'Assets, Machinery, Fleet' },
  { id: 'hr', name: 'Users & HR', desc: 'Employees, Attendance, Payroll, Leave' },
  { id: 'site-operations', name: 'Site Operations', desc: 'DPR, Work Orders, Safety, Quality' },
  { id: 'finance', name: 'Finance', desc: 'Billing, Expenses, Payments, Budget' },
  { id: 'documents', name: 'Documents', desc: 'Drawings, Contracts, Site Photos' },
  { id: 'analytics', name: 'Analytics', desc: 'Dashboards, Reports, Insights' },
  { id: 'administration', name: 'Administration', desc: 'Audit Logs, Notifications, Settings' },
];

const DEFAULT_ROLE_PERMISSIONS: Record<string, string[]> = {
  PROJECT_MANAGER: ['dashboard', 'crm', 'projects', 'procurement', 'resources', 'site-operations', 'finance', 'documents', 'analytics'],
  SITE_ENGINEER: ['dashboard', 'projects', 'resources', 'site-operations', 'documents'],
  SUBCONTRACTOR: ['site-operations', 'documents'],
  FINANCE: ['dashboard', 'procurement', 'finance', 'analytics', 'documents']
};

const DEMO_USERS: OrgUser[] = [
  { 
    id: 'usr_1', 
    empId: 'EMP-001',
    firstName: 'Lalit', 
    lastName: 'Mehra', 
    email: 'admin@buildflow.io', 
    phone: '+61-400-000-000', 
    role: 'PROJECT_MANAGER', 
    department: 'Executive Operations', 
    status: 'ACTIVE',
    lastLogin: 'Today, 09:15 AM',
    permissions: ['dashboard', 'crm', 'projects', 'procurement', 'resources', 'hr', 'site-operations', 'finance', 'documents', 'analytics', 'administration']
  },
  { 
    id: 'usr_2', 
    empId: 'EMP-002',
    firstName: 'Sarah', 
    lastName: 'Connor', 
    email: 'sarah.c@buildflow.io', 
    phone: '+61-412-390-112', 
    role: 'PROJECT_MANAGER', 
    department: 'Sydney Project Operations', 
    status: 'ACTIVE',
    lastLogin: 'Today, 08:30 AM',
    permissions: ['dashboard', 'crm', 'projects', 'procurement', 'resources', 'site-operations', 'finance', 'documents', 'analytics']
  },
  { 
    id: 'usr_3', 
    empId: 'EMP-003',
    firstName: 'Dave', 
    lastName: 'Miller', 
    email: 'dave.m@buildflow.io', 
    phone: '+61-433-882-901', 
    role: 'SITE_ENGINEER', 
    department: 'Metro Tower Block C', 
    status: 'ACTIVE',
    lastLogin: 'Yesterday, 04:45 PM',
    permissions: ['dashboard', 'projects', 'resources', 'site-operations', 'documents']
  },
  { 
    id: 'usr_5', 
    empId: 'EMP-005',
    firstName: 'Robert', 
    lastName: 'Formwork', 
    email: 'robert@subcontractors.com.au', 
    phone: '+61-488-332-100', 
    role: 'SUBCONTRACTOR', 
    department: 'Formwork & Shuttering Crew', 
    status: 'ACTIVE',
    lastLogin: '2 days ago',
    permissions: ['site-operations', 'documents']
  },
  { 
    id: 'usr_6', 
    empId: 'EMP-006',
    firstName: 'Marcus', 
    lastName: 'Vance', 
    email: 'marcus.v@buildflow.io', 
    phone: '+61-499-231-400', 
    role: 'FINANCE', 
    department: 'Cost Control & Billing', 
    status: 'ACTIVE',
    lastLogin: 'Today, 10:05 AM',
    permissions: ['dashboard', 'procurement', 'finance', 'analytics', 'documents']
  },
];

const getRoleBadgeClass = (r: string) => {
  switch (r) {
    case 'PROJECT_MANAGER': return 'bg-blue-500/10 text-blue-600 border-blue-500/20';
    case 'SITE_ENGINEER': return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
    case 'SUBCONTRACTOR': return 'bg-orange-500/10 text-orange-600 border-orange-500/20';
    case 'FINANCE': return 'bg-teal-500/10 text-teal-600 border-teal-500/20';
    default: return 'bg-purple-500/10 text-purple-600 border-purple-500/20';
  }
};

const formatRoleName = (r: string) => {
  switch (r) {
    case 'PROJECT_MANAGER': return 'Project Manager';
    case 'SITE_ENGINEER': return 'Site Engineer';
    case 'SUBCONTRACTOR': return 'Subcontractor';
    case 'FINANCE': return 'Finance';
    default: return r;
  }
};

export default function HrUsersPage() {
  const [users, setUsers] = useState<OrgUser[]>(DEMO_USERS);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [deptFilter, setDeptFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<OrgUser | null>(null);

  // Form states matching 4 required sections: Personal Information, Organization, Security, Status
  const [empId, setEmpId] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<string>('PROJECT_MANAGER');
  const [customRole, setCustomRole] = useState('');
  const [isCustomRole, setIsCustomRole] = useState(false);
  const [department, setDepartment] = useState('Executive Operations');
  const [status, setStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>(
    DEFAULT_ROLE_PERMISSIONS.PROJECT_MANAGER
  );

  const departmentsList = Array.from(new Set(users.map(u => u.department)));

  const handleRoleChange = (newRole: string) => {
    if (newRole === 'CUSTOM') {
      setIsCustomRole(true);
      setRole('Custom Role');
      setSelectedPermissions(['dashboard']);
    } else {
      setIsCustomRole(false);
      setRole(newRole);
      const defaultPerms = DEFAULT_ROLE_PERMISSIONS[newRole] || ALL_ERP_MODULES.map(m => m.id);
      setSelectedPermissions(defaultPerms);
    }
  };

  const togglePermission = (modId: string) => {
    setSelectedPermissions(prev => 
      prev.includes(modId) ? prev.filter(p => p !== modId) : [...prev, modId]
    );
  };

  const selectAllPermissions = () => setSelectedPermissions(ALL_ERP_MODULES.map(m => m.id));
  const clearAllPermissions = () => setSelectedPermissions([]);

  const resetForm = () => {
    setEmpId(`EMP-00${users.length + 1}`);
    setFirstName(''); setLastName(''); setEmail(''); setPhone(''); setPassword('');
    setRole('PROJECT_MANAGER'); setCustomRole(''); setIsCustomRole(false);
    setDepartment('Executive Operations'); setStatus('ACTIVE');
    setSelectedPermissions(DEFAULT_ROLE_PERMISSIONS.PROJECT_MANAGER);
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !email.trim()) return;

    const finalRole = isCustomRole ? (customRole.trim() || 'Custom Role') : role;

    const newUser: OrgUser = {
      id: `usr_${Date.now()}`,
      empId: empId || `EMP-00${users.length + 1}`,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      phone: phone.trim() || '+61-400-000-000',
      role: finalRole,
      department: department.trim() || 'Executive Operations',
      status,
      lastLogin: 'Just now',
      permissions: selectedPermissions,
    };
    setUsers([newUser, ...users]);
    setAddModalOpen(false);
    resetForm();
  };

  const handleOpenEdit = (u: OrgUser) => {
    setEditingUser(u);
    setEmpId(u.empId);
    setFirstName(u.firstName);
    setLastName(u.lastName);
    setEmail(u.email);
    setPhone(u.phone);
    setDepartment(u.department);
    setStatus(u.status);
    const standardRoles = ['PROJECT_MANAGER', 'SITE_ENGINEER', 'SUBCONTRACTOR', 'FINANCE'];
    if (!standardRoles.includes(u.role)) {
      setIsCustomRole(true);
      setCustomRole(u.role);
    } else {
      setIsCustomRole(false);
      setCustomRole('');
    }
    setSelectedPermissions(u.permissions || DEFAULT_ROLE_PERMISSIONS[u.role] || []);
    setEditModalOpen(true);
  };

  const handleEditUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    const finalRole = isCustomRole ? (customRole.trim() || editingUser.role) : editingUser.role;

    const updated = {
      ...editingUser,
      firstName,
      lastName,
      email,
      phone,
      department,
      status,
      role: finalRole,
      permissions: selectedPermissions,
    };

    setUsers(prev => prev.map(u => u.id === editingUser.id ? updated : u));
    setEditModalOpen(false);
    setEditingUser(null);
  };

  const handleDeleteUser = (id: string) => {
    if (confirm('Are you sure you want to remove this user from workspace?')) {
      setUsers(prev => prev.filter(u => u.id !== id));
    }
  };

  const filteredUsers = users.filter(u => {
    const fullName = `${u.firstName} ${u.lastName}`.toLowerCase();
    const matchesSearch = fullName.includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.empId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.department.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
    const matchesDept = deptFilter === 'ALL' || u.department === deptFilter;
    const matchesStatus = statusFilter === 'ALL' || u.status === statusFilter;

    return matchesSearch && matchesRole && matchesDept && matchesStatus;
  });

  const totalUsers = users.length;
  const activeUsers = users.filter(u => u.status === 'ACTIVE').length;
  const pmCount = users.filter(u => u.role === 'PROJECT_MANAGER').length;
  const siteEngCount = users.filter(u => u.role === 'SITE_ENGINEER').length;

  const summaryCards = [
    { label: 'Total Workspace Users', value: totalUsers, icon: Users, color: 'text-primary' },
    { label: 'Active Users', value: activeUsers, icon: UserCheck, color: 'text-emerald-500' },
    { label: 'Project Managers', value: pmCount, icon: ShieldCheck, color: 'text-blue-500' },
    { label: 'Site Engineers', value: siteEngCount, icon: KeyRound, color: 'text-amber-500' },
  ];

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Users Workspace"
        description="Manage organization members, assign roles, configure module access security, and audit last login sessions."
        actions={
          <button
            onClick={() => { resetForm(); setAddModalOpen(true); }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            <span>Add User</span>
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

      {/* Toolbar: Search, Role Filter, Department Filter, Status Filter */}
      <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-border bg-card shadow-sm flex-wrap">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search name, ID, email, dept..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-[#0F4C81]"
          />
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Role Filter */}
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none"
          >
            <option value="ALL">All Roles</option>
            <option value="PROJECT_MANAGER">Project Manager</option>
            <option value="SITE_ENGINEER">Site Engineer</option>
            <option value="SUBCONTRACTOR">Subcontractor</option>
            <option value="FINANCE">Finance</option>
          </select>

          {/* Department Filter */}
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none"
          >
            <option value="ALL">All Departments</option>
            {departmentsList.map((dept) => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>

          <span className="text-xs font-semibold text-muted-foreground whitespace-nowrap">
            Showing <strong>{filteredUsers.length}</strong> of {users.length} users
          </span>
        </div>
      </div>

      {/* Users Data Table */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Profile</th>
              <th className="p-4">Employee ID</th>
              <th className="p-4">Name</th>
              <th className="p-4">Email</th>
              <th className="p-4">Department</th>
              <th className="p-4">Role</th>
              <th className="p-4">Status</th>
              <th className="p-4">Last Login</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-8 text-center text-muted-foreground italic">
                  No matching users found for selected filters.
                </td>
              </tr>
            ) : (
              filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-secondary/15 transition-all">
                  <td className="p-4">
                    <div className="h-8 w-8 rounded-full bg-[#0F4C81]/15 text-primary flex items-center justify-center font-bold text-xs uppercase shrink-0">
                      {u.firstName.charAt(0)}{u.lastName.charAt(0)}
                    </div>
                  </td>
                  <td className="p-4 font-mono font-bold text-muted-foreground">{u.empId}</td>
                  <td className="p-4 font-extrabold text-foreground">{u.firstName} {u.lastName}</td>
                  <td className="p-4 text-muted-foreground">{u.email}</td>
                  <td className="p-4 font-medium text-foreground">{u.department}</td>
                  <td className="p-4">
                    <span className={cn(
                      "text-[9px] font-black px-2 py-0.5 rounded border uppercase",
                      getRoleBadgeClass(u.role)
                    )}>
                      {formatRoleName(u.role)}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className={cn(
                      "text-[9px] font-black px-2 py-0.5 rounded border uppercase",
                      u.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 'bg-red-500/10 text-red-600 border-red-500/20'
                    )}>
                      {u.status}
                    </span>
                  </td>
                  <td className="p-4 text-muted-foreground font-medium">{u.lastLogin}</td>
                  <td className="p-4 text-right space-x-2">
                    <button
                      onClick={() => handleOpenEdit(u)}
                      className="px-2 py-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-all border border-border inline-flex items-center gap-1 cursor-pointer text-[10px] font-semibold"
                      title="Edit User & Permissions"
                    >
                      <Edit className="h-3.5 w-3.5 text-primary" /> Edit
                    </button>
                    <button
                      onClick={() => handleDeleteUser(u.id)}
                      className="p-1 rounded hover:bg-red-500/15 text-red-600 transition-all border border-red-500/25 inline-flex items-center cursor-pointer"
                      title="Remove User"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add User Modal - Structured by 4 Form Sections */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-xl bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card shrink-0">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-[#0F4C81]" />
                Add User & Configure Role Permissions
              </h3>
              <button onClick={() => setAddModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>

            <form onSubmit={handleAddUser} className="p-5 space-y-5 text-left overflow-y-auto flex-1">
              {/* Section 1: Personal Information */}
              <div className="space-y-3">
                <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-1.5">1. Personal Information</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">First Name</label>
                    <input type="text" required placeholder="e.g. Sarah" value={firstName} onChange={e => setFirstName(e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">Last Name</label>
                    <input type="text" required placeholder="e.g. Connor" value={lastName} onChange={e => setLastName(e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">Email Address</label>
                    <input type="email" required placeholder="sarah@buildflow.io" value={email} onChange={e => setEmail(e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">Phone Contact</label>
                    <input type="text" placeholder="+61-400-000-000" value={phone} onChange={e => setPhone(e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                  </div>
                </div>
              </div>

              {/* Section 2: Organization */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-1.5">2. Organization & Role</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">Employee Code / ID</label>
                    <input type="text" value={empId} onChange={e => setEmpId(e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">Department</label>
                    <input type="text" placeholder="e.g. Executive Operations" value={department} onChange={e => setDepartment(e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">System Role Assignment</label>
                  <select 
                    value={isCustomRole ? 'CUSTOM' : role} 
                    onChange={e => handleRoleChange(e.target.value)} 
                    className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-[#0F4C81]"
                  >
                    <option value="PROJECT_MANAGER">Project Manager (Default Access)</option>
                    <option value="SITE_ENGINEER">Site Engineer (Default Access)</option>
                    <option value="SUBCONTRACTOR">Subcontractor (Default Access)</option>
                    <option value="FINANCE">Finance (Default Access)</option>
                    <option value="CUSTOM">+ Add Custom Role</option>
                  </select>
                </div>
              </div>

              {/* Section 3: Security & Credentials */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-1.5">3. Security & Credentials</h4>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Login Password (Optional Initial Passphrase)</label>
                  <input type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>

                {/* Module Access Permissions Matrix */}
                <div className="border border-border rounded-xl p-4 bg-secondary/10 space-y-3">
                  <div className="flex items-center justify-between border-b border-border pb-2">
                    <div>
                      <h4 className="text-xs font-black text-foreground uppercase tracking-wide flex items-center gap-1.5">
                        <ShieldCheck className="h-4 w-4 text-[#0F4C81]" />
                        Module Access Scope
                      </h4>
                      <p className="text-[10px] text-muted-foreground">Toggle modules this user is granted permission to access.</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={selectAllPermissions} className="text-[10px] font-bold text-primary hover:underline">Select All</button>
                      <span className="text-muted-foreground">•</span>
                      <button type="button" onClick={clearAllPermissions} className="text-[10px] font-bold text-muted-foreground hover:underline">Clear</button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                    {ALL_ERP_MODULES.map((mod) => {
                      const isChecked = selectedPermissions.includes(mod.id);
                      return (
                        <div
                          key={mod.id}
                          onClick={() => togglePermission(mod.id)}
                          className={cn(
                            "p-2 rounded-lg border text-left cursor-pointer transition-all flex items-start gap-2 select-none",
                            isChecked ? "border-[#0F4C81] bg-[#0F4C81]/5 shadow-sm" : "border-border bg-card opacity-70 hover:opacity-100"
                          )}
                        >
                          <input type="checkbox" checked={isChecked} onChange={() => {}} className="mt-0.5 rounded border-border text-[#0F4C81] cursor-pointer" />
                          <div className="space-y-0.5">
                            <span className="text-xs font-extrabold text-foreground block leading-none">{mod.name}</span>
                            <span className="text-[9px] text-muted-foreground block truncate">{mod.desc}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Section 4: Status */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-black text-foreground uppercase tracking-wide border-b border-border pb-1.5">4. Account Status</h4>
                <select value={status} onChange={e => setStatus(e.target.value as 'ACTIVE' | 'INACTIVE')} className="w-full px-3 py-2 text-xs rounded-md border border-border bg-background focus:outline-none">
                  <option value="ACTIVE">ACTIVE (Authorized Access)</option>
                  <option value="INACTIVE">INACTIVE (Access Suspended)</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-2 shrink-0">
                <button type="button" onClick={() => setAddModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] font-bold cursor-pointer shadow-md">Add User</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editModalOpen && editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-xl bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card shrink-0">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-2">
                <Edit className="h-4 w-4 text-[#0F4C81]" />
                Edit Member Details & Access Permissions
              </h3>
              <button onClick={() => setEditModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>

            <form onSubmit={handleEditUser} className="p-5 space-y-5 text-left overflow-y-auto flex-1">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">First Name</label>
                  <input type="text" required value={firstName} onChange={e => setFirstName(e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Last Name</label>
                  <input type="text" required value={lastName} onChange={e => setLastName(e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Email Address</label>
                  <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Phone Contact</label>
                  <input type="text" value={phone} onChange={e => setPhone(e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Department</label>
                  <input type="text" value={department} onChange={e => setDepartment(e.target.value)} className="w-full px-3 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Status</label>
                  <select value={status} onChange={e => setStatus(e.target.value as any)} className="w-full px-2 py-2 mt-1 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>
              </div>

              {/* Module Access Scope */}
              <div className="border border-border rounded-xl p-4 bg-secondary/10 space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <h4 className="text-xs font-black text-foreground uppercase tracking-wide flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-[#0F4C81]" />
                    Module Access Scope
                  </h4>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={selectAllPermissions} className="text-[10px] font-bold text-primary hover:underline">Select All</button>
                    <span className="text-muted-foreground">•</span>
                    <button type="button" onClick={clearAllPermissions} className="text-[10px] font-bold text-muted-foreground hover:underline">Clear</button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  {ALL_ERP_MODULES.map((mod) => {
                    const isChecked = selectedPermissions.includes(mod.id);
                    return (
                      <div
                        key={mod.id}
                        onClick={() => togglePermission(mod.id)}
                        className={cn(
                          "p-2 rounded-lg border text-left cursor-pointer transition-all flex items-start gap-2 select-none",
                          isChecked ? "border-[#0F4C81] bg-[#0F4C81]/5 shadow-sm" : "border-border bg-card opacity-70 hover:opacity-100"
                        )}
                      >
                        <input type="checkbox" checked={isChecked} onChange={() => {}} className="mt-0.5 rounded border-border text-[#0F4C81] cursor-pointer" />
                        <div className="space-y-0.5">
                          <span className="text-xs font-extrabold text-foreground block leading-none">{mod.name}</span>
                          <span className="text-[9px] text-muted-foreground block truncate">{mod.desc}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2 shrink-0">
                <button type="button" onClick={() => setEditModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] font-bold cursor-pointer shadow-md">Update User</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
