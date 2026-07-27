'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  Users, UserPlus, Search, Filter, Edit, Trash2, ShieldCheck, Mail, Phone, Building, Check, X, UserCheck, ShieldAlert
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface OrgUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: 'SUPER_ADMIN' | 'PROJECT_MANAGER' | 'SITE_ENGINEER' | 'VENDOR' | 'SUBCONTRACTOR' | 'FINANCE' | 'HR';
  department: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
}

export default function UsersPage() {
  const [users, setUsers] = useState<OrgUser[]>([
    { id: 'usr_1', firstName: 'Sarah', lastName: 'Connor', email: 'sarah.c@buildflow.io', phone: '+61-412-390-112', role: 'PROJECT_MANAGER', department: 'Sydney Project Operations', status: 'ACTIVE', createdAt: '2026-01-15' },
    { id: 'usr_2', firstName: 'John', lastName: 'Oakridge', email: 'john.o@apexconcrete.com.au', phone: '+61-402-991-822', role: 'VENDOR', department: 'Concrete & Aggregate Supplies', status: 'ACTIVE', createdAt: '2026-02-10' },
    { id: 'usr_3', firstName: 'Dave', lastName: 'Miller', email: 'dave.m@buildflow.io', phone: '+61-433-882-901', role: 'SITE_ENGINEER', department: 'Metro Tower Block C', status: 'ACTIVE', createdAt: '2026-03-01' },
    { id: 'usr_4', firstName: 'Lalit', lastName: 'Mehra', email: 'admin@buildflow.io', phone: '+61-400-000-000', role: 'SUPER_ADMIN', department: 'Executive Governance', status: 'ACTIVE', createdAt: '2026-01-01' },
    { id: 'usr_5', firstName: 'Sarah', lastName: 'Jenkins', email: 'sarah@sydneysteel.com.au', phone: '+61-455-102-393', role: 'VENDOR', department: 'Structural Steel Supplies', status: 'ACTIVE', createdAt: '2026-04-12' },
    { id: 'usr_6', firstName: 'Marcus', lastName: 'Vance', email: 'marcus.v@buildflow.io', phone: '+61-499-231-[0F4C81]', role: 'FINANCE', department: 'Cost Control & Billing', status: 'ACTIVE', createdAt: '2026-05-02' },
    { id: 'usr_7', firstName: 'Elena', lastName: 'Rostova', email: 'elena.r@buildflow.io', phone: '+61-477-881-229', role: 'HR', department: 'Human Resources & Talent', status: 'ACTIVE', createdAt: '2026-05-20' },
    { id: 'usr_8', firstName: 'Robert', lastName: 'Formwork', email: 'robert@subcontractors.com.au', phone: '+61-488-332-[0F4C81]', role: 'SUBCONTRACTOR', department: 'Formwork & Shuttering Crew', status: 'ACTIVE', createdAt: '2026-06-01' }
  ]);

  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');

  // Modals state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<OrgUser | null>(null);

  // Form Inputs for New User
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<OrgUser['role']>('PROJECT_MANAGER');
  const [department, setDepartment] = useState('Construction Management');

  // Fetch real users from backend API
  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/members');
      const json = await res.json();
      if (json && json.success && Array.isArray(json.data) && json.data.length > 0) {
        const mappedUsers = json.data.map((u: any) => {
          const rawRole = typeof u.role === 'string' ? u.role : (u.role?.name || u.role?.code || 'PROJECT_MANAGER');
          const roleStr = String(rawRole || 'PROJECT_MANAGER').toUpperCase();

          const rawStatus = typeof u.status === 'string' ? u.status : (u.status?.name || 'ACTIVE');
          const statusStr = String(rawStatus || 'ACTIVE').toUpperCase();

          return {
            id: u.id,
            firstName: u.firstName || u.user?.firstName || 'User',
            lastName: u.lastName || u.user?.lastName || 'Member',
            email: u.email || u.user?.email || 'user@buildflow.io',
            phone: u.phone || u.user?.phone || '+61-400-000-000',
            role: roleStr as any,
            department: u.department || 'Operations',
            status: statusStr as any,
            createdAt: u.createdAt ? new Date(u.createdAt).toISOString().split('T')[0] : '2026-01-01'
          };
        });
        setUsers(mappedUsers);
      }
    } catch (err) {
      console.error('Failed to fetch users from DB:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !email.trim()) return;

    const created: OrgUser = {
      id: `usr_${Date.now()}`,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      phone: phone.trim() || '+61-400-000-000',
      role,
      department: department.trim() || 'General Operations',
      status: 'ACTIVE',
      createdAt: new Date().toISOString().split('T')[0]
    };

    setUsers([created, ...users]);
    setAddModalOpen(false);

    // Reset Form
    setFirstName('');
    setLastName('');
    setEmail('');
    setPhone('');
    setRole('PROJECT_MANAGER');
    setDepartment('Construction Management');
  };

  const handleEditUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    setUsers(prev => prev.map(u => u.id === editingUser.id ? editingUser : u));
    setEditModalOpen(false);
    setEditingUser(null);
  };

  const handleDeleteUser = (id: string) => {
    if (confirm('Are you sure you want to remove this user from the organization workspace?')) {
      setUsers(prev => prev.filter(u => u.id !== id));
    }
  };

  // Filter Users
  const filteredUsers = users.filter(u => {
    const fullName = `${u.firstName} ${u.lastName}`.toLowerCase();
    const matchesSearch = fullName.includes(searchQuery.toLowerCase()) || 
                          u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          u.department.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const getRoleBadgeClass = (r: OrgUser['role']) => {
    switch (r) {
      case 'SUPER_ADMIN': return 'bg-purple-500/10 text-purple-600 border-purple-500/20';
      case 'PROJECT_MANAGER': return 'bg-blue-500/10 text-blue-600 border-blue-500/20';
      case 'SITE_ENGINEER': return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
      case 'VENDOR': return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
      case 'SUBCONTRACTOR': return 'bg-orange-500/10 text-orange-600 border-orange-500/20';
      case 'FINANCE': return 'bg-teal-500/10 text-teal-600 border-teal-500/20';
      case 'HR': return 'bg-indigo-500/10 text-indigo-600 border-indigo-500/20';
      default: return 'bg-secondary border-border text-muted-foreground';
    }
  };

  const formatRoleName = (r: OrgUser['role']) => {
    switch (r) {
      case 'SUPER_ADMIN': return 'Super Admin';
      case 'PROJECT_MANAGER': return 'Project Manager (PM)';
      case 'SITE_ENGINEER': return 'Site Engineer';
      case 'VENDOR': return 'Vendor Partner';
      case 'SUBCONTRACTOR': return 'Subcontractor';
      case 'FINANCE': return 'Finance & Billing';
      case 'HR': return 'HR & Admin';
      default: return r;
    }
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Users, Roles & Permissions Workspace"
        description="Manage organization members, assign role permissions (Super Admin, PM, Site Engineer, Vendor, Subcontractor, Finance, HR), and audit user access."
        actions={
          <button 
            onClick={() => setAddModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            <span>Add Member / Role</span>
          </button>
        }
      />

      {/* Role Filter Tabs */}
      <div className="flex border-b border-border text-xs font-semibold gap-6 select-none overflow-x-auto pb-0">
        {[
          { label: 'All Users', key: 'ALL' },
          { label: 'Project Managers (PM)', key: 'PROJECT_MANAGER' },
          { label: 'Site Engineers', key: 'SITE_ENGINEER' },
          { label: 'Vendors', key: 'VENDOR' },
          { label: 'Subcontractors', key: 'SUBCONTRACTOR' },
          { label: 'Finance & Billing', key: 'FINANCE' },
          { label: 'HR', key: 'HR' },
          { label: 'Super Admins', key: 'SUPER_ADMIN' }
        ].map((tab) => {
          const count = users.filter(u => tab.key === 'ALL' || u.role === tab.key).length;
          return (
            <button
              key={tab.key}
              onClick={() => setRoleFilter(tab.key)}
              className={cn(
                "pb-3 border-b-2 px-1 transition-all cursor-pointer whitespace-nowrap",
                roleFilter === tab.key 
                  ? "border-[#0F4C81] text-primary font-bold" 
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Search & Filter Bar */}
      <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-border bg-card shadow-sm">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by name, email, department or role..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-[#0F4C81]"
          />
        </div>

        <div className="text-xs font-semibold text-muted-foreground">
          Showing <strong>{filteredUsers.length}</strong> of {users.length} registered members
        </div>
      </div>

      {/* Users Spreadsheet Table */}
      <div className="overflow-hidden border border-border rounded-xl bg-card shadow-md">
        <table className="w-full border-collapse text-left text-xs text-foreground">
          <thead>
            <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="p-4">Member Name</th>
              <th className="p-4">Assigned Role</th>
              <th className="p-4">Department / Workspace</th>
              <th className="p-4">Contact Phone</th>
              <th className="p-4">Account Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-muted-foreground italic">
                  No matching users found for selected role filter.
                </td>
              </tr>
            ) : (
              filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-secondary/15 transition-all">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-[#0F4C81]/15 text-primary flex items-center justify-center font-bold text-xs uppercase shrink-0">
                        {u.firstName.charAt(0)}{u.lastName.charAt(0)}
                      </div>
                      <div>
                        <span className="font-extrabold text-foreground block">{u.firstName} {u.lastName}</span>
                        <span className="text-[10px] text-muted-foreground block font-medium">{u.email}</span>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className={cn(
                      "text-[9px] font-black px-2 py-0.5 rounded border uppercase",
                      getRoleBadgeClass(u.role)
                    )}>
                      {formatRoleName(u.role)}
                    </span>
                  </td>
                  <td className="p-4 font-medium text-foreground">{u.department}</td>
                  <td className="p-4 text-muted-foreground">{u.phone}</td>
                  <td className="p-4">
                    <span className={cn(
                      "text-[9px] font-black px-2 py-0.5 rounded border uppercase",
                      u.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 'bg-red-500/10 text-red-600 border-red-500/20'
                    )}>
                      {u.status}
                    </span>
                  </td>
                  <td className="p-4 text-right space-x-2">
                    <button 
                      onClick={() => { setEditingUser(u); setEditModalOpen(true); }}
                      className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-all border border-border inline-flex items-center gap-1 cursor-pointer"
                      title="Edit User Role"
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </button>
                    <button 
                      onClick={() => handleDeleteUser(u.id)}
                      className="p-1 rounded hover:bg-red-500/15 text-red-600 transition-all border border-red-500/25 inline-flex items-center gap-1 cursor-pointer"
                      title="Remove Member"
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

      {/* Add User Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-[#0F4C81]" />
                Add Member & Assign Role
              </h3>
              <button onClick={() => setAddModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>

            <form onSubmit={handleAddUser} className="p-5 space-y-4 text-left">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">First Name</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Sarah"
                    value={firstName} 
                    onChange={e => setFirstName(e.target.value)} 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Last Name</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Connor"
                    value={lastName} 
                    onChange={e => setLastName(e.target.value)} 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Email Address</label>
                  <input 
                    type="email" 
                    required
                    placeholder="sarah@buildflow.io"
                    value={email} 
                    onChange={e => setEmail(e.target.value)} 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Phone Contact</label>
                  <input 
                    type="text" 
                    placeholder="+61-400-000-000"
                    value={phone} 
                    onChange={e => setPhone(e.target.value)} 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Assign System Role</label>
                <select 
                  value={role} 
                  onChange={e => setRole(e.target.value as any)}
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-[#0F4C81]"
                >
                  <option value="PROJECT_MANAGER">Project Manager (PM)</option>
                  <option value="SITE_ENGINEER">Site Engineer / Supervisor</option>
                  <option value="VENDOR">Vendor Partner / Supplier</option>
                  <option value="SUBCONTRACTOR">Subcontractor Lead</option>
                  <option value="FINANCE">Finance & Billing Manager</option>
                  <option value="HR">HR & Talent Admin</option>
                  <option value="SUPER_ADMIN">Super Admin (Full Governance)</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Department / Project Workspace</label>
                <input 
                  type="text" 
                  placeholder="e.g. Sydney Tower Project Ops"
                  value={department} 
                  onChange={e => setDepartment(e.target.value)} 
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setAddModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] font-bold cursor-pointer shadow-md">Add Member</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User & Role Modal */}
      {editModalOpen && editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider flex items-center gap-2">
                <Edit className="h-4 w-4 text-[#0F4C81]" />
                Edit Member Role & Details
              </h3>
              <button onClick={() => setEditModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground cursor-pointer"><X className="h-4 w-4" /></button>
            </div>

            <form onSubmit={handleEditUser} className="p-5 space-y-4 text-left">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">First Name</label>
                  <input 
                    type="text" 
                    value={editingUser.firstName} 
                    onChange={e => setEditingUser({ ...editingUser, firstName: e.target.value })} 
                    required
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Last Name</label>
                  <input 
                    type="text" 
                    value={editingUser.lastName} 
                    onChange={e => setEditingUser({ ...editingUser, lastName: e.target.value })} 
                    required
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Email Address</label>
                <input 
                  type="email" 
                  value={editingUser.email} 
                  onChange={e => setEditingUser({ ...editingUser, email: e.target.value })} 
                  required
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Assigned System Role</label>
                <select 
                  value={editingUser.role} 
                  onChange={e => setEditingUser({ ...editingUser, role: e.target.value as any })}
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-[#0F4C81]"
                >
                  <option value="PROJECT_MANAGER">Project Manager (PM)</option>
                  <option value="SITE_ENGINEER">Site Engineer / Supervisor</option>
                  <option value="VENDOR">Vendor Partner / Supplier</option>
                  <option value="SUBCONTRACTOR">Subcontractor Lead</option>
                  <option value="FINANCE">Finance & Billing Manager</option>
                  <option value="HR">HR & Talent Admin</option>
                  <option value="SUPER_ADMIN">Super Admin (Full Governance)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Department</label>
                  <input 
                    type="text" 
                    value={editingUser.department} 
                    onChange={e => setEditingUser({ ...editingUser, department: e.target.value })} 
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Account Status</label>
                  <select 
                    value={editingUser.status} 
                    onChange={e => setEditingUser({ ...editingUser, status: e.target.value as any })}
                    className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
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
