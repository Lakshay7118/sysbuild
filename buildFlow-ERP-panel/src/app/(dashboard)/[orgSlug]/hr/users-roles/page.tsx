'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { HrSubmoduleNav } from '@/components/hr/hr-submodule-nav';
import { 
  Users, UserCheck, DollarSign, Landmark, Plus, ShieldCheck, 
  MapPin, CreditCard, Calculator, CheckCircle2, ChevronRight, ChevronLeft, Sparkles, Building2, Search, UserPlus, Trash2, Edit, Eye, EyeOff, Lock
} from 'lucide-react';
import { Country, State, City, type ICountry, type IState, type ICity } from 'country-state-city';
import { cn } from '@/lib/utils';

interface RoleItem {
  id: string;
  tenantId?: string | null;
  name: string;
  slug: string;
  description?: string;
  permissions: string[];
  isSystem?: boolean;
  archivedAt?: string | null;
}

interface UserItem {
  id: string;
  empCode: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  roleName: string;
  salaryBasis: string;
  salary: number;
  dailyWorkHours: number;
  country: string;
  state: string;
  city: string;
  address?: string;
  bankName: string;
  accountNumber: string;
  ifscCode?: string;
  upiId?: string;
  roleId?: string;
  departmentId?: string;
  designationId?: string;
  joiningDate?: string;
  payrollCycle?: string;
  status: string;
  permissions: string[];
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

export default function UsersRolesSubmodulePage() {
  const [subTab, setSubTab] = useState<'add-user' | 'users-list' | 'roles'>('add-user');
  
  // Wizard Step (1: Profile Setup, 2: Roles & Permissions)
  const [formStep, setFormStep] = useState<1 | 2>(1);

  const [usersList, setUsersList] = useState<UserItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoadingDb, setIsLoadingDb] = useState(false);
  const [editingEmployeeId, setEditingEmployeeId] = useState<string | null>(null);

  // Roles list
<<<<<<< HEAD
  const [roles, setRoles] = useState<RoleItem[]>([
    { id: 'r-1', name: 'HR Admin', slug: 'hr-admin', description: 'Full HR & Payroll access', permissions: ['dashboard', 'crm', 'projects', 'hr', 'finance', 'documents', 'analytics'] },
    { id: 'r-2', name: 'Department Lead', slug: 'dept-lead', description: 'Department attendance & team view', permissions: ['dashboard', 'crm', 'projects', 'hr', 'documents'] },
    { id: 'r-3', name: 'Staff Member', slug: 'staff-member', description: 'Self profile and leave request', permissions: ['dashboard', 'documents'] },
  ]);
=======
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [archivedRoles, setArchivedRoles] = useState<RoleItem[]>([]);
>>>>>>> 41581e8af9f35f653c6689e7dd79de52db6dd7f3

  // Form State
  const [empCode, setEmpCode] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('Development Department');
  const [designation, setDesignation] = useState('Senior Engineer');
  const [selectedRole, setSelectedRole] = useState('r-1');
  const [salaryBasis, setSalaryBasis] = useState<'MONTHLY' | 'DAILY' | 'HOURLY'>('MONTHLY');
  const [salary, setSalary] = useState<number>(65000);
  const [dailyWorkHours, setDailyWorkHours] = useState<number>(8);
  const [payrollCycle, setPayrollCycle] = useState('MONTHLY');
  const [joiningDate, setJoiningDate] = useState('2026-07-30');
  const [status, setStatus] = useState('ACTIVE');

  // Address State (country-state-city)
  const [countriesList, setCountriesList] = useState<ICountry[]>([]);
  const [statesList, setStatesList] = useState<IState[]>([]);
  const [citiesList, setCitiesList] = useState<ICity[]>([]);

  const [selectedCountryIso, setSelectedCountryIso] = useState('IN');
  const [selectedStateIso, setSelectedStateIso] = useState('DL');
  const [selectedCityName, setSelectedCityName] = useState('New Delhi');
  const [houseAddress, setHouseAddress] = useState('Plot No. 42, Sector 18, Cyber City');

  // Bank State
  const [bankName, setBankName] = useState('State Bank of India');
  const [accountNumber, setAccountNumber] = useState('102030405060');
  const [ifscCode, setIfscCode] = useState('SBIN0004921');
  const [upiId, setUpiId] = useState('user@sbi');

  // STEP 2: Selected Permissions Matrix State
  const [userPermissions, setUserPermissions] = useState<string[]>([
    'dashboard', 'crm', 'projects', 'hr', 'finance', 'documents', 'analytics'
  ]);

  // Dynamic Role Modal State
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [selectedRolePermissions, setSelectedRolePermissions] = useState<string[]>(['hr']);

  const [isSuccessMsg, setIsSuccessMsg] = useState('');

  const resetEmployeeForm = () => {
    setEditingEmployeeId(null);
    setName('');
    setEmail('');
    setPhone('');
    setDepartment('Development Department');
    setDesignation('Senior Engineer');
    setSelectedRole(roles[0]?.id || 'r-1');
    setSalaryBasis('MONTHLY');
    setSalary(65000);
    setDailyWorkHours(8);
    setPayrollCycle('MONTHLY');
    setJoiningDate('2026-07-30');
    setStatus('ACTIVE');
    setSelectedCountryIso('IN');
    const inStates = State.getStatesOfCountry('IN');
    setStatesList(inStates);
    setSelectedStateIso('DL');
    const inCities = City.getCitiesOfState('IN', 'DL');
    setCitiesList(inCities);
    setSelectedCityName('New Delhi');
    setHouseAddress('Plot No. 42, Sector 18, Cyber City');
    setBankName('State Bank of India');
    setAccountNumber('102030405060');
    setIfscCode('SBIN0004921');
    setUpiId('user@sbi');
    setUserPermissions(['dashboard', 'crm', 'projects', 'hr', 'finance', 'documents']);
    setFormStep(1);
  };

  // Load employees & roles from Database on mount
  useEffect(() => {
    // Load country-state-city dropdowns
    const allCountries = Country.getAllCountries();
    setCountriesList(allCountries);
    const inStates = State.getStatesOfCountry('IN');
    setStatesList(inStates);
    const inCities = City.getCitiesOfState('IN', 'DL');
    setCitiesList(inCities);

    // Fetch real data from database via API
    fetchDbData();
  }, []);

  // Safely parse permissions that may arrive as a JSON string from Prisma
  const parsePermissions = (raw: unknown): string[] => {
    if (Array.isArray(raw)) return raw as string[];
    if (typeof raw === 'string') {
      try { const parsed = JSON.parse(raw); return Array.isArray(parsed) ? parsed : ['dashboard']; } catch { return ['dashboard']; }
    }
    return ['dashboard'];
  };

  const nextEmployeeCode = (employees: UserItem[]) => {
    const maxSequence = employees.reduce((max, employee) => {
      const match = /^EMP-(\d+)$/i.exec(employee.empCode || '');
      return match ? Math.max(max, Number(match[1])) : max;
    }, 0);

    return `EMP-${String(maxSequence + 1).padStart(3, '0')}`;
  };

  const fetchDbData = async () => {
    setIsLoadingDb(true);
    try {
      const [empRes, roleRes, archivedRoleRes] = await Promise.all([
        fetch('/api/hr/employees').then((res) => res.json()).catch(() => null),
        fetch('/api/hr/roles').then((res) => res.json()).catch(() => null),
        fetch('/api/hr/roles?archived=true').then((res) => res.json()).catch(() => null),
      ]);

      if (empRes && empRes.success && Array.isArray(empRes.data)) {
        const mappedList: UserItem[] = empRes.data.map((emp: any) => ({
          id: emp.id,
          empCode: emp.employeeCode || '',
          name: emp.name,
          email: emp.email,
          phone: emp.phone || '9876543210',
          department: emp.department?.name || 'Development Department',
          designation: emp.designation?.title || 'Staff Member',
          roleName: emp.role?.name || 'Staff Member',
          salaryBasis: emp.salaryBasis || 'MONTHLY',
          salary: Number(emp.salary || 0),
          dailyWorkHours: Number(emp.dailyWorkHours || 8),
          country: emp.country || 'India',
          state: emp.state || 'Delhi',
          city: emp.city || 'New Delhi',
          address: emp.address || '',
          bankName: emp.bankName || 'State Bank of India',
          accountNumber: emp.accountNumber || '1020304050',
          ifscCode: emp.ifscCode || '',
          upiId: emp.upiId || '',
          roleId: emp.roleId || emp.role?.id || '',
          departmentId: emp.departmentId || emp.department?.id || '',
          designationId: emp.designationId || emp.designation?.id || '',
          joiningDate: emp.joiningDate ? new Date(emp.joiningDate).toISOString().slice(0, 10) : '',
          payrollCycle: emp.payrollCycle || 'MONTHLY',
          status: emp.status || 'ACTIVE',
          permissions: parsePermissions(emp.role?.permissions),
        }));
        setUsersList(mappedList);
        setEmpCode(nextEmployeeCode(mappedList));
      }

      if (roleRes && roleRes.success && Array.isArray(roleRes.data) && roleRes.data.length > 0) {
        const mappedRoles: RoleItem[] = roleRes.data.map((r: any) => ({
          id: r.id,
          name: r.name,
          slug: r.slug,
          description: r.description || '',
          permissions: parsePermissions(r.permissions),
          tenantId: r.tenantId,
          isSystem: Boolean(r.isSystem),
          archivedAt: r.archivedAt || null,
        }));
        setRoles(mappedRoles.filter((role) => !role.archivedAt));
      } else if (roleRes?.success) {
        setRoles([]);
      }

      if (archivedRoleRes && archivedRoleRes.success && Array.isArray(archivedRoleRes.data)) {
        const mappedArchivedRoles: RoleItem[] = archivedRoleRes.data.map((r: any) => ({
          id: r.id,
          name: r.name,
          slug: r.slug,
          description: r.description || '',
          permissions: parsePermissions(r.permissions),
          tenantId: r.tenantId,
          isSystem: Boolean(r.isSystem),
          archivedAt: r.archivedAt || null,
        }));
        setArchivedRoles(mappedArchivedRoles.filter((role) => role.archivedAt));
      } else if (archivedRoleRes?.success) {
        setArchivedRoles([]);
      }
    } catch (err) {
      console.log('Database fetch fallback to initial mock:', err);
    } finally {
      setIsLoadingDb(false);
    }
  };

  // Update states when country changes
  const handleCountryChange = (isoCode: string) => {
    setSelectedCountryIso(isoCode);
    const states = State.getStatesOfCountry(isoCode);
    setStatesList(states);
    if (states.length > 0) {
      setSelectedStateIso(states[0].isoCode);
      const cities = City.getCitiesOfState(isoCode, states[0].isoCode);
      setCitiesList(cities);
      setSelectedCityName(cities.length > 0 ? cities[0].name : '');
    } else {
      setSelectedStateIso('');
      setCitiesList([]);
      setSelectedCityName('');
    }
  };

  // Update cities when state changes
  const handleStateChange = (stateIso: string) => {
    setSelectedStateIso(stateIso);
    const cities = City.getCitiesOfState(selectedCountryIso, stateIso);
    setCitiesList(cities);
    setSelectedCityName(cities.length > 0 ? cities[0].name : '');
  };

  const syncLocationByName = (countryName: string, stateName: string, cityName: string) => {
    const country = Country.getAllCountries().find((c) => c.name === countryName) || Country.getCountryByCode('IN');
    const countryIso = country?.isoCode || 'IN';
    const states = State.getStatesOfCountry(countryIso);
    const state = states.find((s) => s.name === stateName) || states[0];
    const stateIso = state?.isoCode || '';
    const cities = stateIso ? City.getCitiesOfState(countryIso, stateIso) : [];

    setSelectedCountryIso(countryIso);
    setStatesList(states);
    setSelectedStateIso(stateIso);
    setCitiesList(cities);
    setSelectedCityName(cityName || cities[0]?.name || '');
  };

  const handleEditEmployee = (employee: UserItem) => {
    const matchedRole = roles.find((r) => r.id === employee.roleId || r.name === employee.roleName);

    setEditingEmployeeId(employee.id);
    setEmpCode(employee.empCode);
    setName(employee.name);
    setEmail(employee.email);
    setPhone(employee.phone);
    setDepartment(employee.department);
    setDesignation(employee.designation);
    setSelectedRole(matchedRole?.id || roles[0]?.id || 'r-1');
    setSalaryBasis((employee.salaryBasis as 'MONTHLY' | 'DAILY' | 'HOURLY') || 'MONTHLY');
    setSalary(employee.salary);
    setDailyWorkHours(employee.dailyWorkHours);
    setPayrollCycle(employee.payrollCycle || 'MONTHLY');
    setJoiningDate(employee.joiningDate || new Date().toISOString().slice(0, 10));
    setStatus(employee.status || 'ACTIVE');
    syncLocationByName(employee.country, employee.state, employee.city);
    setHouseAddress(employee.address || '');
    setBankName(employee.bankName || '');
    setAccountNumber(employee.accountNumber || '');
    setIfscCode(employee.ifscCode || '');
    setUpiId(employee.upiId || '');
    setUserPermissions(employee.permissions?.length ? employee.permissions : matchedRole?.permissions || ['dashboard']);
    setFormStep(1);
  };

  const handleCancelEdit = () => {
    resetEmployeeForm();
    setEmpCode(nextEmployeeCode(usersList));
  };

  const handleDeleteEmployee = async (employee: UserItem) => {
    const confirmed = window.confirm(`Delete employee ${employee.name} (${employee.empCode})?`);
    if (!confirmed) return;

    setIsLoadingDb(true);
    try {
      const res = await fetch(`/api/hr/employees/${employee.id}`, { method: 'DELETE' });
      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || 'Failed to delete employee');
      }

      setUsersList((prev) => prev.filter((u) => u.id !== employee.id));
      setIsSuccessMsg(`Employee ${employee.name} deleted successfully.`);
      setTimeout(() => setIsSuccessMsg(''), 4000);
      await fetchDbData();
    } catch (err: any) {
      console.error('Error deleting employee:', err);
      alert(`Error deleting employee: ${err.message || 'Server error'}`);
    } finally {
      setIsLoadingDb(false);
    }
  };

  // Salary Preview Calculations
  const dailyEstimate = salaryBasis === 'DAILY' 
    ? salary 
    : (salaryBasis === 'HOURLY' ? salary * dailyWorkHours : salary / 30);

  const hourlyEstimate = dailyEstimate / (dailyWorkHours || 8);

  // Step 1 -> Next Click Handler
  const handleNextStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      alert('Please fill out employee full name and email address.');
      return;
    }
    setFormStep(2);
  };

  // Step 2 -> Save to Database Handler
  const handleSaveUserToDatabase = async (e: React.FormEvent) => {
    e.preventDefault();

    const countryObj = countriesList.find((c) => c.isoCode === selectedCountryIso);
    const stateObj = statesList.find((s) => s.isoCode === selectedStateIso);
    const matchedRole = roles.find((r) => r.id === selectedRole);
    const requestedEmployeeCode = empCode.trim();

    const payload = {
      employeeCode: requestedEmployeeCode || undefined,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      departmentId: editingEmployeeId ? usersList.find((u) => u.id === editingEmployeeId)?.departmentId || undefined : 'dept-1',
      designationId: undefined,
      roleId: matchedRole?.id,
      salaryBasis,
      salary,
      dailyWorkHours,
      payrollCycle,
      joiningDate,
      status,
      country: countryObj?.name || 'India',
      state: stateObj?.name || 'Delhi',
      city: selectedCityName,
      address: houseAddress,
      bankName,
      accountNumber,
      ifscCode,
      upiId,
    };

    setIsLoadingDb(true);

    try {
      const endpoint = editingEmployeeId ? `/api/hr/employees/${editingEmployeeId}` : '/api/hr/employees';
      const res = await fetch(endpoint, {
        method: editingEmployeeId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      console.log('Database Save Response:', json);

      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || 'Failed to create employee');
      }

      // Local state update & refetch
      const savedEmployeeCode = json.data?.employeeCode || requestedEmployeeCode;
      const newUser: UserItem = {
        id: json.data?.id || `u-${Date.now()}`,
        empCode: savedEmployeeCode,
        name,
        email,
        phone,
        department,
        designation,
        roleName: matchedRole?.name || 'Staff Member',
        salaryBasis,
        salary,
        dailyWorkHours,
        country: countryObj?.name || 'India',
        state: stateObj?.name || 'Delhi',
        city: selectedCityName,
        address: houseAddress,
        bankName,
        accountNumber,
        ifscCode,
        upiId,
        roleId: json.data?.roleId || matchedRole?.id || '',
        departmentId: json.data?.departmentId || usersList.find((u) => u.id === editingEmployeeId)?.departmentId || '',
        designationId: json.data?.designationId || '',
        joiningDate,
        payrollCycle,
        status,
        permissions: userPermissions,
      };

      setUsersList((prev) => editingEmployeeId
        ? prev.map((user) => (user.id === editingEmployeeId ? newUser : user))
        : [newUser, ...prev]
      );
      setIsSuccessMsg(`Employee ${name} (${savedEmployeeCode}) ${editingEmployeeId ? 'updated' : 'saved'} with ${userPermissions.length} module permissions.`);

      setTimeout(() => setIsSuccessMsg(''), 5000);

      resetEmployeeForm();
      setSubTab('users-list');

      // Refresh DB data
      await fetchDbData();
    } catch (err: any) {
      console.error('Error saving user to DB:', err);
      alert(`Error saving user to database: ${err.message || 'Server error'}`);
    } finally {
      setIsLoadingDb(false);
    }
  };

  const openCreateRoleModal = () => {
    setEditingRoleId(null);
    setNewRoleName('');
    setNewRoleDesc('');
    setSelectedRolePermissions(['hr']);
    setShowRoleModal(true);
  };

  const openEditRoleModal = (role: RoleItem) => {
    if (role.isSystem) return;
    setEditingRoleId(role.id);
    setNewRoleName(role.name);
    setNewRoleDesc(role.description || '');
    setSelectedRolePermissions(role.permissions || []);
    setShowRoleModal(true);
  };

  const closeRoleModal = () => {
    setShowRoleModal(false);
    setEditingRoleId(null);
    setNewRoleName('');
    setNewRoleDesc('');
    setSelectedRolePermissions(['hr']);
  };

  // Add / edit dynamic role handler
  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName) return;

    const payload = {
      name: newRoleName,
      slug: newRoleName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description: newRoleDesc,
      permissions: selectedRolePermissions,
    };

    try {
      const res = await fetch(editingRoleId ? `/api/hr/roles/${editingRoleId}` : '/api/hr/roles', {
        method: editingRoleId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message || 'Failed to save role');

      const newRole: RoleItem = {
        id: json.data?.id || editingRoleId || `r-${Date.now()}`,
        tenantId: json.data?.tenantId,
        name: json.data?.name || newRoleName,
        slug: json.data?.slug || newRoleName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        description: json.data?.description || newRoleDesc,
        permissions: parsePermissions(json.data?.permissions || selectedRolePermissions),
        isSystem: Boolean(json.data?.isSystem),
        archivedAt: json.data?.archivedAt || null,
      };

      setRoles((prev) => editingRoleId
        ? prev.map((role) => (role.id === editingRoleId ? newRole : role))
        : [...prev, newRole]
      );
      setSelectedRole(newRole.id);
      closeRoleModal();
      setIsSuccessMsg(`Dynamic Role '${newRoleName}' ${editingRoleId ? 'updated' : 'saved'} directly to database!`);
      setTimeout(() => setIsSuccessMsg(''), 4000);
    } catch (err: any) {
      console.log('Role save failed:', err);
      await fetchDbData();
      alert(`Role save failed: ${err.message || 'Server error'}`);
    }
  };

  const handleArchiveRole = async (role: RoleItem) => {
    if (role.isSystem) return;
    const confirmed = window.confirm(`Move role "${role.name}" to archive?`);
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/hr/roles/${role.id}/archive`, { method: 'PATCH' });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message || 'Failed to archive role');

      await fetchDbData();
      setIsSuccessMsg(`Role '${role.name}' moved to archive.`);
      setTimeout(() => setIsSuccessMsg(''), 4000);
    } catch (err: any) {
      await fetchDbData();
      alert(`Role archive failed: ${err.message || 'Server error'}`);
    }
  };

  const handleRestoreRole = async (role: RoleItem) => {
    try {
      const res = await fetch(`/api/hr/roles/${role.id}/restore`, { method: 'PATCH' });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message || 'Failed to restore role');

      await fetchDbData();
      setIsSuccessMsg(`Role '${role.name}' restored.`);
      setTimeout(() => setIsSuccessMsg(''), 4000);
    } catch (err: any) {
      await fetchDbData();
      alert(`Role restore failed: ${err.message || 'Server error'}`);
    }
  };

  const handlePermanentDeleteRole = async (role: RoleItem) => {
    const confirmed = window.confirm(`Permanently delete archived role "${role.name}"?`);
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/hr/roles/${role.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (res.status === 404) {
        setArchivedRoles((prev) => prev.filter((item) => item.id !== role.id));
        await fetchDbData();
        throw new Error('Role was not found for this tenant. Archive list refreshed.');
      }
      if (!res.ok || !json.success) throw new Error(json.error?.message || 'Failed to delete role');

      await fetchDbData();
      setIsSuccessMsg(`Role '${role.name}' permanently deleted.`);
      setTimeout(() => setIsSuccessMsg(''), 4000);
    } catch (err: any) {
      await fetchDbData();
      alert(`Role delete failed: ${err.message || 'Server error'}`);
    }
  };

  const toggleModulePermission = (modId: string) => {
    setUserPermissions((prev) =>
      prev.includes(modId) ? prev.filter((p) => p !== modId) : [...prev, modId]
    );
  };

  const selectAllPermissions = () => setUserPermissions(ALL_ERP_MODULES.map((m) => m.id));
  const clearAllPermissions = () => setUserPermissions([]);

  const filteredUsers = usersList.filter((u) =>
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.department.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      {/* TOP HR NAVIGATION TABS (Overview, Users & Roles, Staff & Payroll, Departments, Banks & Advances) */}
      <HrSubmoduleNav />

      <PageHeader
        title="Users & Roles Management"
        description="Add new workspace users, configure salary breakdown rates, country-state-city location info, bank details, and define custom dynamic roles saved to database."
      />

      {/* Sub-tab Switcher for Users & Roles Page */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-3">
        <div className="flex items-center gap-2 bg-muted/60 p-1.5 rounded-xl border border-border">
          <button
            onClick={() => { resetEmployeeForm(); setEmpCode(nextEmployeeCode(usersList)); setSubTab('add-user'); }}
            className={cn(
              "flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all",
              subTab === 'add-user'
                ? "bg-primary text-primary-foreground shadow-md"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            <UserPlus className="w-4 h-4" />
            {editingEmployeeId ? 'Edit Employee' : 'Add User Wizard'}
          </button>
          <button
            onClick={() => setSubTab('users-list')}
            className={cn(
              "flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all",
              subTab === 'users-list'
                ? "bg-primary text-primary-foreground shadow-md"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            <Users className="w-4 h-4" />
            Users Directory ({usersList.length})
          </button>
          <button
            onClick={() => setSubTab('roles')}
            className={cn(
              "flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all",
              subTab === 'roles'
                ? "bg-primary text-primary-foreground shadow-md"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            <ShieldCheck className="w-4 h-4" />
            Dynamic Roles ({roles.length})
          </button>
        </div>

        {isSuccessMsg && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 text-xs font-semibold animate-pulse">
            <CheckCircle2 className="w-4 h-4" />
            {isSuccessMsg}
          </div>
        )}
      </div>

      {/* SUB TAB 1: MULTI-STEP WIZARD FOR ADD USER */}
      {(subTab === 'add-user' || editingEmployeeId) && (
        <div
          className={cn(
            "space-y-6",
            editingEmployeeId && subTab !== 'add-user' && "fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4 sm:p-6"
          )}
        >
          <div className={cn("space-y-6", editingEmployeeId && subTab !== 'add-user' && "mx-auto w-full max-w-6xl")}>
          {/* STEP INDICATOR HEADER */}
          <div className="p-4 rounded-2xl border border-border bg-card flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center font-black text-xs transition-colors",
                  formStep === 1 ? "bg-primary text-primary-foreground shadow-md" : "bg-emerald-600 text-white"
                )}
              >
                {formStep === 1 ? '1' : '✓'}
              </div>
              <div>
                <span className="text-xs font-extrabold text-foreground block">Step 1: {editingEmployeeId ? 'Edit Employee Details' : 'Employee Registration & Profile Setup'}</span>
                <span className="text-[11px] text-muted-foreground">Personal, salary breakdown, address (Country/State/City), & bank details</span>
              </div>
            </div>

            <ChevronRight className="w-5 h-5 text-muted-foreground" />

            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center font-black text-xs transition-colors",
                  formStep === 2 ? "bg-primary text-primary-foreground shadow-md" : "bg-muted text-muted-foreground"
                )}
              >
                2
              </div>
              <div>
                <span className="text-xs font-extrabold text-foreground block">Step 2: Select User Roles & Module Access Scope</span>
                <span className="text-[11px] text-muted-foreground">Configure system/custom roles & toggle 11 ERP module visibility permissions</span>
              </div>
            </div>
          </div>

          {/* STEP 1: EMPLOYEE REGISTRATION & PROFILE SETUP */}
          {formStep === 1 && (
            <form onSubmit={handleNextStep1} className="space-y-6">
              <div className="p-6 rounded-2xl border border-border bg-card shadow-sm space-y-6">
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                      <UserPlus className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-extrabold text-foreground">{editingEmployeeId ? 'Edit Employee Details' : 'Employee Registration & Profile Setup'}</h3>
                      <p className="text-xs text-muted-foreground">Fill in basic details, salary breakdown, address location, and bank account information.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {editingEmployeeId && (
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="px-3 py-2 rounded-lg border border-input bg-card text-xs font-bold text-foreground hover:bg-muted"
                      >
                        Cancel Edit
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={openCreateRoleModal}
                      className="px-3 py-2 rounded-lg border border-primary/30 text-primary hover:bg-primary/10 text-xs font-bold flex items-center gap-1.5 transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      + Add Dynamic Role
                    </button>
                  </div>
                </div>

                {/* Basic Info Fields */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="text-xs font-bold text-foreground block mb-1">Employee Code</label>
                    <input
                      type="text"
                      value={empCode}
                      onChange={(e) => setEmpCode(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                      placeholder="EMP-001"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-foreground block mb-1">Full Name *</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                      placeholder="e.g. Rahul Sharma"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-foreground block mb-1">Email Address *</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                      placeholder="rahul@buildflow.io"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-foreground block mb-1">Mobile Number</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                      placeholder="9876543210"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-foreground block mb-1">Department</label>
                    <select
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                    >
                      <option value="Development Department">Development Department</option>
                      <option value="Marketing">Marketing</option>
                      <option value="Trainee & Developer">Trainee & Developer</option>
                      <option value="Human Resources">Human Resources</option>
                      <option value="Operations">Operations</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-foreground block mb-1">Designation</label>
                    <input
                      type="text"
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                      placeholder="Frontend Developer"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-foreground block mb-1">Salary Basis</label>
                    <select
                      value={salaryBasis}
                      onChange={(e) => setSalaryBasis(e.target.value as any)}
                      className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                    >
                      <option value="MONTHLY">Monthly Basis</option>
                      <option value="DAILY">Daily Basis</option>
                      <option value="HOURLY">Hourly Basis</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-foreground block mb-1">Base Salary (₹)</label>
                    <input
                      type="number"
                      value={salary}
                      onChange={(e) => setSalary(Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                      placeholder="65000"
                      min="0"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-foreground block mb-1">Daily Work Hours</label>
                    <input
                      type="number"
                      value={dailyWorkHours}
                      onChange={(e) => setDailyWorkHours(Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                      placeholder="8"
                      min="1"
                      max="24"
                      step="0.5"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-foreground block mb-1">Payroll Cycle</label>
                    <select
                      value={payrollCycle}
                      onChange={(e) => setPayrollCycle(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                    >
                      <option value="MONTHLY">Monthly (1st to last date)</option>
                      <option value="BI_WEEKLY">Bi-Weekly</option>
                      <option value="WEEKLY">Weekly</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-foreground block mb-1">Joining Date</label>
                    <input
                      type="date"
                      value={joiningDate}
                      onChange={(e) => setJoiningDate(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-foreground block mb-1">Employment Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="ON_LEAVE">ON LEAVE</option>
                      <option value="TERMINATED">TERMINATED</option>
                      <option value="RESIGNED">RESIGNED</option>
                    </select>
                  </div>
                </div>

                {/* PREVIEW SECTION UNDER THAT */}
                <div className="p-5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-600 font-extrabold text-xs uppercase tracking-wider">
                    <Calculator className="w-4 h-4" />
                    Salary Rate Estimation Preview (Calculated Live)
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="p-3.5 rounded-lg bg-background border border-emerald-500/20 shadow-2xs">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase">Configured Base Salary</span>
                      <div className="text-lg font-black text-foreground">
                        ₹ {salary.toLocaleString('en-IN')} <span className="text-xs font-medium text-muted-foreground">/{salaryBasis.toLowerCase()}</span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-lg bg-background border border-emerald-500/20 shadow-2xs">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase">Daily Estimated Rate</span>
                      <div className="text-lg font-black text-emerald-600">
                        ₹ {dailyEstimate.toFixed(2)} <span className="text-xs font-medium text-muted-foreground">/day</span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-lg bg-background border border-emerald-500/20 shadow-2xs">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase">Hourly Estimated Rate</span>
                      <div className="text-lg font-black text-teal-600">
                        ₹ {hourlyEstimate.toFixed(2)} <span className="text-xs font-medium text-muted-foreground">/hr</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground italic">
                    * Note: When overtime is logged or fines are levied during attendance marking, calculations will be performed dynamically based on the hourly estimate rate of <strong className="text-foreground">₹{hourlyEstimate.toFixed(2)}/hr</strong>.
                  </p>
                </div>

                {/* ADDRESS SECTION */}
                <div className="space-y-4 pt-2 border-t border-border">
                  <div className="flex items-center gap-2 text-foreground font-extrabold text-sm">
                    <MapPin className="w-4 h-4 text-primary" />
                    Address & Location Info (Powered by Country-State-City)
                  </div>
                  
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">Country</label>
                      <select
                        value={selectedCountryIso}
                        onChange={(e) => handleCountryChange(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                      >
                        {countriesList.map((c) => (
                          <option key={c.isoCode} value={c.isoCode}>
                            {c.flag} {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">State / Province</label>
                      <select
                        value={selectedStateIso}
                        onChange={(e) => handleStateChange(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                      >
                        {statesList.map((s) => (
                          <option key={s.isoCode} value={s.isoCode}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">City</label>
                      <select
                        value={selectedCityName}
                        onChange={(e) => setSelectedCityName(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                      >
                        {citiesList.map((ct) => (
                          <option key={ct.name} value={ct.name}>
                            {ct.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-foreground block mb-1">House / Flat Number & Street Address</label>
                    <textarea
                      rows={2}
                      value={houseAddress}
                      onChange={(e) => setHouseAddress(e.target.value)}
                      className="w-full p-3 rounded-lg border border-input bg-background text-xs font-medium focus:ring-2 focus:ring-primary focus:outline-none"
                      placeholder="Plot No. 42, Sector 18, Cyber City"
                    />
                  </div>
                </div>

                {/* BANK DETAILS SECTION */}
                <div className="space-y-4 pt-2 border-t border-border">
                  <div className="flex items-center gap-2 text-foreground font-extrabold text-sm">
                    <CreditCard className="w-4 h-4 text-primary" />
                    Bank Details & Payment Routing
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">Bank Name</label>
                      <input
                        type="text"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                        placeholder="State Bank of India"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">Account Number</label>
                      <input
                        type="text"
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                        placeholder="102030405060"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">IFSC Code</label>
                      <input
                        type="text"
                        value={ifscCode}
                        onChange={(e) => setIfscCode(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                        placeholder="SBIN0004921"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">UPI ID (Optional)</label>
                      <input
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                        placeholder="user@sbi"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all shadow-md flex items-center gap-2"
                  >
                    <span>Next: Select User Roles & Module Permissions</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* STEP 2: SELECT USER ROLES & MODULE PERMISSIONS SCOPE */}
          {formStep === 2 && (
            <form onSubmit={handleSaveUserToDatabase} className="space-y-6">
              <div className="p-6 rounded-2xl border border-border bg-card shadow-sm space-y-6">
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-600 flex items-center justify-center font-bold">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-extrabold text-foreground">Step 2: {editingEmployeeId ? 'Update Role & Module Access' : 'Assign System Role & Module Access Scope'}</h3>
                      <p className="text-xs text-muted-foreground">Select user role and toggle which ERP modules <strong className="text-foreground">{name || 'this user'}</strong> can see and which are hidden.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={openCreateRoleModal}
                    className="px-3 py-2 rounded-lg border border-primary/30 text-primary hover:bg-primary/10 text-xs font-bold flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    + Add Dynamic Role
                  </button>
                </div>

                {/* Role Selection */}
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">System / Custom Role Assignment</label>
                  <select
                    value={selectedRole}
                    onChange={(e) => {
                      setSelectedRole(e.target.value);
                      const matched = roles.find((r) => r.id === e.target.value);
                      if (matched) setUserPermissions(matched.permissions);
                    }}
                    className="w-full h-11 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.description || 'System role'})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Module Access Scope Checkbox Grid */}
                <div className="border border-border rounded-xl p-5 bg-muted/20 space-y-4">
                  <div className="flex items-center justify-between border-b border-border pb-3">
                    <div>
                      <h4 className="text-xs font-extrabold text-foreground uppercase tracking-wider flex items-center gap-2">
                        <Lock className="w-4 h-4 text-primary" />
                        ERP Module Visibility Scope ({userPermissions.length} / {ALL_ERP_MODULES.length} Granted)
                      </h4>
                      <p className="text-[11px] text-muted-foreground">Check modules to allow user access; unchecked modules will be hidden from their panel navigation.</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={selectAllPermissions} className="text-xs font-bold text-primary hover:underline">
                        Select All
                      </button>
                      <span className="text-muted-foreground">•</span>
                      <button type="button" onClick={clearAllPermissions} className="text-xs font-bold text-muted-foreground hover:underline">
                        Clear All
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {ALL_ERP_MODULES.map((mod) => {
                      const isGranted = userPermissions.includes(mod.id);
                      return (
                        <div
                          key={mod.id}
                          onClick={() => toggleModulePermission(mod.id)}
                          className={cn(
                            "p-3 rounded-xl border text-left cursor-pointer transition-all flex items-start gap-3 select-none",
                            isGranted
                              ? "border-primary/50 bg-primary/5 shadow-sm"
                              : "border-border bg-card opacity-60 hover:opacity-100"
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={isGranted}
                            onChange={() => {}}
                            className="mt-1 rounded border-input text-primary focus:ring-primary"
                          />
                          <div className="space-y-0.5">
                            <span className="text-xs font-extrabold text-foreground flex items-center gap-1">
                              {mod.name}
                              {isGranted ? <Eye className="w-3 h-3 text-emerald-600 ml-1" /> : <EyeOff className="w-3 h-3 text-muted-foreground ml-1" />}
                            </span>
                            <span className="text-[10px] text-muted-foreground block line-clamp-1">{mod.desc}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Buttons */}
                <div className="flex items-center justify-between pt-4 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setFormStep(1)}
                    className="px-5 py-2.5 rounded-xl border border-input bg-card text-foreground text-xs font-bold hover:bg-muted flex items-center gap-2"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Back to Profile Setup
                  </button>

                  <button
                    type="submit"
                    disabled={isLoadingDb}
                    className="px-7 py-3 rounded-xl bg-teal-600 text-white text-xs font-extrabold hover:bg-teal-700 transition-all shadow-lg flex items-center gap-2 disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {isLoadingDb ? 'Saving to Database...' : editingEmployeeId ? 'Update Employee Details' : 'Save & Add User to Database'}
                  </button>
                </div>
              </div>
            </form>
          )}
          </div>
        </div>
      )}

      {/* SUB TAB 2: USERS DIRECTORY */}
      {subTab === 'users-list' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search user by name, email, department..."
                className="w-full h-10 pl-9 pr-4 rounded-xl border border-input bg-card text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <button
              onClick={fetchDbData}
              className="px-3 py-2 rounded-xl border border-input bg-card text-xs font-bold hover:bg-muted text-foreground flex items-center gap-1.5"
            >
              Refresh from Database
            </button>
          </div>

          <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/60 text-muted-foreground font-bold uppercase text-[10px] border-b border-border">
                <tr>
                  <th className="p-4">Emp Code</th>
                  <th className="p-4">User Name</th>
                  <th className="p-4">Department & Designation</th>
                  <th className="p-4">Assigned Role</th>
                  <th className="p-4">Location</th>
                  <th className="p-4">Bank Routing</th>
                  <th className="p-4 text-center">Status</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-muted/40 transition-colors">
                    <td className="p-4 font-mono font-bold text-foreground">{u.empCode}</td>
                    <td className="p-4">
                      <div className="font-extrabold text-foreground">{u.name}</div>
                      <div className="text-[11px] text-muted-foreground">{u.email}</div>
                    </td>
                    <td className="p-4 font-medium text-foreground">
                      {u.department}
                      <span className="block text-[11px] text-muted-foreground">{u.designation}</span>
                    </td>
                    <td className="p-4 font-bold text-primary">{u.roleName}</td>
                    <td className="p-4 text-muted-foreground">{u.city}, {u.state}</td>
                    <td className="p-4 text-muted-foreground">{u.bankName} • {u.accountNumber}</td>
                    <td className="p-4 text-center">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-500/10 text-emerald-600">
                        {u.status}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleEditEmployee(u)}
                          className="w-8 h-8 rounded-lg border border-input bg-card text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/5 inline-flex items-center justify-center transition-colors"
                          title="Edit employee"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteEmployee(u)}
                          disabled={isLoadingDb}
                          className="w-8 h-8 rounded-lg border border-input bg-card text-muted-foreground hover:text-red-600 hover:border-red-500/40 hover:bg-red-500/5 inline-flex items-center justify-center transition-colors disabled:opacity-50"
                          title="Delete employee"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB TAB 3: DYNAMIC ROLES */}
      {subTab === 'roles' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-foreground">Custom Dynamic Roles Management</h3>
              <p className="text-xs text-muted-foreground">Define roles and assign fine-grained permissions for HR, Payroll, and Staff administration saved directly in database.</p>
            </div>
            <button
              onClick={openCreateRoleModal}
              className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all flex items-center gap-2 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Add Dynamic Role
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {roles.map((r) => (
              <div key={r.id} className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-foreground">{r.name}</span>
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-primary/10 text-primary uppercase">
                        {r.slug}
                      </span>
                      {!r.isSystem && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditRoleModal(r)}
                            className="w-7 h-7 rounded-lg border border-input bg-card text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/5 inline-flex items-center justify-center"
                            title="Edit role"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleArchiveRole(r)}
                            className="w-7 h-7 rounded-lg border border-input bg-card text-muted-foreground hover:text-red-600 hover:border-red-500/40 hover:bg-red-500/5 inline-flex items-center justify-center"
                            title="Move role to archive"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.description || 'No description provided.'}</p>
                  {r.isSystem && (
                    <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-bold bg-muted text-muted-foreground">
                      Protected
                    </span>
                  )}
                </div>
                <div className="space-y-1 pt-2 border-t border-border">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase">Permissions ({r.permissions.length})</span>
                  <div className="flex flex-wrap gap-1">
                    {r.permissions.map((perm) => (
                      <span key={perm} className="px-2 py-0.5 rounded text-[10px] font-semibold bg-muted text-muted-foreground">
                        {perm}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-4 pt-4 border-t border-border">
            <div>
              <h3 className="text-base font-bold text-foreground">Archived Dynamic Roles</h3>
              <p className="text-xs text-muted-foreground">Archived tenant roles stay hidden from assignment until restored or permanently deleted.</p>
            </div>

            {archivedRoles.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-border text-xs text-muted-foreground">
                No archived dynamic roles.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {archivedRoles.map((r) => (
                  <div key={r.id} className="p-5 rounded-2xl border border-border bg-muted/30 shadow-sm space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-extrabold text-foreground">{r.name}</div>
                        <div className="text-[10px] text-muted-foreground uppercase font-bold">{r.slug}</div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleRestoreRole(r)}
                          className="px-2.5 h-7 rounded-lg border border-input bg-card text-[10px] font-bold text-foreground hover:bg-muted"
                        >
                          Restore
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePermanentDeleteRole(r)}
                          className="w-7 h-7 rounded-lg border border-red-500/30 bg-card text-red-600 hover:bg-red-500/10 inline-flex items-center justify-center"
                          title="Permanently delete role"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description || 'No description provided.'}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* DYNAMIC ROLE CREATION MODAL */}
      {showRoleModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-2xl p-6 space-y-5 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-extrabold text-foreground">{editingRoleId ? 'Edit Dynamic Custom Role' : 'Create Dynamic Custom Role'}</h3>
              <button onClick={closeRoleModal} className="text-muted-foreground hover:text-foreground text-xs font-bold">✕</button>
            </div>

            <form onSubmit={handleCreateRole} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Role Name *</label>
                <input
                  type="text"
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                  placeholder="e.g. Payroll Auditor"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={newRoleDesc}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-input bg-background text-xs font-medium focus:ring-2 focus:ring-primary focus:outline-none"
                  placeholder="Role duties and scope..."
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-2">Permissions Scope</label>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {ALL_ERP_MODULES.map((p) => (
                    <label key={p.id} className="flex items-center gap-2 text-xs text-foreground font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedRolePermissions.includes(p.id)}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedRolePermissions([...selectedRolePermissions, p.id]);
                          else setSelectedRolePermissions(selectedRolePermissions.filter(item => item !== p.id));
                        }}
                        className="rounded border-input text-primary focus:ring-primary"
                      />
                      {p.name} ({p.desc})
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={closeRoleModal}
                  className="px-4 py-2 rounded-lg border border-input text-xs font-bold hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90"
                >
                  {editingRoleId ? 'Update Dynamic Role' : 'Save Dynamic Role to Database'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
