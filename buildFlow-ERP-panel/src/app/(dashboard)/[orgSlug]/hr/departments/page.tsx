'use client';

import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { HrSubmoduleNav } from '@/components/hr/hr-submodule-nav';
import {
  Plus, Edit2, Trash2, Clock, Building2, Loader2, AlertCircle, X, RefreshCw, Users, CheckCircle2, Tag
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Shift {
  name: string;
  startTime: string;
  endTime: string;
  breakHours: number;
  workHours: number;
}

interface EmployeeSummary {
  id: string;
  name: string;
  employeeCode: string;
}

interface Designation {
  id: string;
  title: string;
  level: number;
  departmentId: string;
}

interface Department {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  offDays: string[];
  paidLeavesPerCycle: number;
  shortLeavesPerCycle: number;
  shifts: Shift[];
  employees?: EmployeeSummary[];
  designations?: Designation[];
}

const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

async function readJson(res: Response) {
  const payload = await res.json().catch(() => null);
  if (!res.ok || payload?.success === false) {
    throw new Error(payload?.error?.message ?? 'Request failed');
  }
  return payload?.data ?? payload;
}

function mapDepartment(raw: any): Department {
  return {
    id: raw.id,
    name: raw.name,
    code: raw.code,
    description: raw.description ?? '',
    offDays: Array.isArray(raw.offDays) ? raw.offDays : ['Sun'],
    paidLeavesPerCycle: Number(raw.paidLeavesPerCycle ?? 1),
    shortLeavesPerCycle: Number(raw.shortLeavesPerCycle ?? 2),
    shifts: Array.isArray(raw.shifts) ? raw.shifts : [],
    employees: Array.isArray(raw.employees) ? raw.employees : [],
    designations: Array.isArray(raw.designations) ? raw.designations : [],
  };
}

const BLANK_SHIFT: Shift = { name: 'Shift 1', startTime: '09:30', endTime: '18:30', breakHours: 1, workHours: 8 };

export default function DepartmentsSubmodulePage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Modal mode: 'add' | 'edit' | null
  const [modalMode, setModalMode] = useState<'add' | 'edit' | null>(null);
  const [editingDept, setEditingDept] = useState<Department | null>(null);

  // Designation modal
  const [designationModal, setDesignationModal] = useState<Department | null>(null);
  const [newDesigTitle, setNewDesigTitle] = useState('');
  const [newDesigLevel, setNewDesigLevel] = useState(1);
  const [savingDesig, setSavingDesig] = useState(false);

  // Department Form
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [offDays, setOffDays] = useState<string[]>(['Sun']);
  const [paidLeaves, setPaidLeaves] = useState(1);
  const [shortLeaves, setShortLeaves] = useState(2);
  const [shifts, setShifts] = useState<Shift[]>([{ ...BLANK_SHIFT }]);

  const loadDepartments = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetch('/api/hr/departments', { cache: 'no-store' }).then(readJson);
      setDepartments(Array.isArray(data) ? data.map(mapDepartment) : []);
    } catch (err: any) {
      setError(err.message || 'Failed to load departments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadDepartments(); }, []);

  const openAddModal = () => {
    setEditingDept(null);
    setName('');
    setCode('');
    setDescription('');
    setOffDays(['Sun']);
    setPaidLeaves(1);
    setShortLeaves(2);
    setShifts([{ ...BLANK_SHIFT }]);
    setModalMode('add');
  };

  const openEditModal = (dept: Department) => {
    setEditingDept(dept);
    setName(dept.name);
    setCode(dept.code);
    setDescription(dept.description ?? '');
    setOffDays([...dept.offDays]);
    setPaidLeaves(dept.paidLeavesPerCycle);
    setShortLeaves(dept.shortLeavesPerCycle);
    setShifts(dept.shifts.length > 0 ? dept.shifts.map((s) => ({ ...s })) : [{ ...BLANK_SHIFT }]);
    setModalMode('edit');
  };

  const handleAddShift = () => {
    setShifts((prev) => [
      ...prev,
      { name: `Shift ${prev.length + 1}`, startTime: '09:00', endTime: '17:00', breakHours: 1, workHours: 7 },
    ]);
  };

  const handleRemoveShift = (idx: number) => {
    setShifts((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        description: description.trim() || null,
        offDays,
        paidLeavesPerCycle: paidLeaves,
        shortLeavesPerCycle: shortLeaves,
        shifts,
      };

      let res: Response;
      if (modalMode === 'edit' && editingDept) {
        res = await fetch(`/api/hr/departments/${editingDept.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch('/api/hr/departments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      const data = await res.json();
      if (!res.ok || data?.success === false) {
        throw new Error(data?.error?.message ?? 'Failed to save department');
      }

      setModalMode(null);
      await loadDepartments();
    } catch (err: any) {
      setError(err.message || 'Failed to save department');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (dept: Department) => {
    if (!confirm(`Delete "${dept.name}"? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/hr/departments/${dept.id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error?.message ?? 'Failed to delete department');
      await loadDepartments();
    } catch (err: any) {
      setError(err.message || 'Failed to delete department');
    }
  };

  const handleAddDesignation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDesigTitle.trim() || !designationModal) return;
    setSavingDesig(true);
    try {
      const res = await fetch('/api/hr/designations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newDesigTitle.trim(),
          departmentId: designationModal.id,
          level: newDesigLevel,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message ?? 'Failed to add designation');
      setNewDesigTitle('');
      setNewDesigLevel(1);
      await loadDepartments();
      // Re-sync the modal's dept data
      const fresh = await fetch('/api/hr/departments', { cache: 'no-store' }).then(readJson);
      const freshArr: Department[] = Array.isArray(fresh) ? fresh.map(mapDepartment) : [];
      const updated = freshArr.find((d) => d.id === designationModal.id);
      if (updated) setDesignationModal(updated);
    } catch (err: any) {
      setError(err.message || 'Failed to add designation');
    } finally {
      setSavingDesig(false);
    }
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <HrSubmoduleNav />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-foreground">Departments</h2>
          <p className="text-xs text-muted-foreground">
            Manage departments, weekly offs, leave policies, shift timings, and designations.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadDepartments}
            disabled={loading}
            className="p-2 rounded-xl border border-border bg-card text-foreground hover:bg-muted transition-colors"
          >
            <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
          </button>
          <button
            onClick={openAddModal}
            className="px-5 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 transition-all shadow-md flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Department
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-600 text-xs font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
          <button onClick={() => setError('')} className="ml-auto">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          <span className="text-sm font-medium">Loading departments...</span>
        </div>
      )}

      {/* Empty State */}
      {!loading && departments.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 border border-dashed border-border rounded-2xl text-center space-y-3">
          <Building2 className="w-8 h-8 text-muted-foreground" />
          <p className="text-sm font-bold text-foreground">No departments yet</p>
          <p className="text-xs text-muted-foreground">Add your first department to organise your HR structure.</p>
          <button
            onClick={openAddModal}
            className="mt-2 px-5 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700"
          >
            + Add Department
          </button>
        </div>
      )}

      {/* DEPARTMENT CARDS GRID */}
      {!loading && departments.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {departments.map((dept) => (
            <div
              key={dept.id}
              className="p-6 rounded-2xl border border-border bg-card shadow-sm space-y-4 hover:border-teal-500/40 transition-colors flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-extrabold text-foreground truncate">{dept.name}</h3>
                    <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                      {dept.description || 'No description'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 ml-2 shrink-0">
                    <button
                      onClick={() => openEditModal(dept)}
                      className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg border border-input bg-background"
                      title="Edit department"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(dept)}
                      className="p-1.5 text-rose-600 hover:text-rose-700 rounded-lg border border-rose-500/20 bg-rose-500/10"
                      title="Delete department"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Stats Row */}
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {dept.employees?.length ?? 0} staff
                  </span>
                  <span className="flex items-center gap-1">
                    <Tag className="w-3 h-3" />
                    {dept.designations?.length ?? 0} designations
                  </span>
                </div>

                {/* Leave Policy */}
                <div className="text-[11px] font-bold text-muted-foreground space-y-1 pt-1">
                  <div>
                    Off: <span className="text-foreground">{dept.offDays.join(', ')}</span>
                    <span className="mx-2">•</span>
                    Paid leave: <span className="text-foreground">{dept.paidLeavesPerCycle}/cycle</span>
                    <span className="mx-2">•</span>
                    Short leave: <span className="text-foreground">{dept.shortLeavesPerCycle}/cycle</span>
                  </div>
                </div>

                {/* Shifts */}
                {dept.shifts.length > 0 ? (
                  <div className="space-y-2 pt-1">
                    {dept.shifts.map((shift, idx) => (
                      <div
                        key={idx}
                        className="px-3 py-2 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-600 text-xs font-bold flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{shift.name}: {shift.startTime} – {shift.endTime}, Break {shift.breakHours}h</span>
                        </div>
                        <span className="text-[11px] font-black uppercase text-teal-700 bg-teal-500/20 px-2 py-0.5 rounded">
                          {shift.workHours}h
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-muted-foreground italic">No shifts configured</p>
                )}

                {/* Designations */}
                {dept.designations && dept.designations.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {dept.designations.map((d) => (
                      <span
                        key={d.id}
                        className="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[10px] font-bold border border-primary/20"
                      >
                        {d.title}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-border flex items-center justify-between text-[11px] text-muted-foreground font-semibold">
                <span>Code: <strong className="text-foreground font-mono">{dept.code}</strong></span>
                <button
                  onClick={() => { setDesignationModal(dept); setNewDesigTitle(''); setNewDesigLevel(1); }}
                  className="text-primary font-bold hover:underline"
                >
                  + Add Designation
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ADD / EDIT DEPARTMENT MODAL */}
      {modalMode && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-5 border-b border-border shrink-0">
              <h3 className="text-sm font-extrabold text-foreground">
                {modalMode === 'edit' ? `Edit — ${editingDept?.name}` : 'Add New Department & Shift Policy'}
              </h3>
              <button onClick={() => setModalMode(null)} className="text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto flex-1">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">Department Name *</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    placeholder="e.g. Civil Engineering"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">Department Code *</label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold uppercase focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    placeholder="CIV"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-input bg-background text-xs font-medium focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  placeholder="Department scope and responsibilities..."
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">Paid Leaves / Cycle</label>
                  <input
                    type="number"
                    value={paidLeaves}
                    onChange={(e) => setPaidLeaves(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    min="0"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">Short Leaves / Cycle</label>
                  <input
                    type="number"
                    value={shortLeaves}
                    onChange={(e) => setShortLeaves(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    min="0"
                  />
                </div>
              </div>

              {/* Weekly Off */}
              <div>
                <label className="text-xs font-bold text-foreground block mb-1.5">Weekly Off Days</label>
                <div className="flex flex-wrap gap-2">
                  {DAYS_OF_WEEK.map((day) => (
                    <label key={day} className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={offDays.includes(day)}
                        onChange={(e) => {
                          if (e.target.checked) setOffDays((prev) => [...prev, day]);
                          else setOffDays((prev) => prev.filter((d) => d !== day));
                        }}
                        className="rounded border-input text-teal-600 focus:ring-teal-500"
                      />
                      <span className="text-xs font-semibold text-foreground">{day}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Shifts */}
              <div className="space-y-3 pt-2 border-t border-border">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-foreground">Configure Shifts</label>
                  <button
                    type="button"
                    onClick={handleAddShift}
                    className="text-[11px] font-bold text-teal-600 hover:text-teal-700 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Shift
                  </button>
                </div>

                {shifts.map((shift, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-muted/40 border border-border space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={shift.name}
                        onChange={(e) => {
                          const updated = [...shifts];
                          updated[idx] = { ...updated[idx], name: e.target.value };
                          setShifts(updated);
                        }}
                        className="h-8 px-2 rounded border border-input bg-background font-bold text-xs flex-1"
                      />
                      {shifts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveShift(idx)}
                          className="text-rose-600 hover:text-rose-700 text-xs font-bold shrink-0"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { label: 'Start', key: 'startTime' },
                        { label: 'End', key: 'endTime' },
                        { label: 'Break (h)', key: 'breakHours' },
                        { label: 'Work (h)', key: 'workHours' },
                      ].map(({ label, key }) => (
                        <div key={key}>
                          <span className="text-[10px] text-muted-foreground block">{label}</span>
                          <input
                            type={key.includes('Hours') ? 'number' : 'text'}
                            value={(shift as any)[key]}
                            onChange={(e) => {
                              const updated = [...shifts];
                              updated[idx] = {
                                ...updated[idx],
                                [key]: key.includes('Hours') ? Number(e.target.value) : e.target.value,
                              };
                              setShifts(updated);
                            }}
                            className="w-full h-8 px-2 rounded border border-input bg-background text-xs font-semibold"
                            step={key.includes('Hours') ? '0.5' : undefined}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 rounded-lg border border-input text-xs font-bold hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 disabled:opacity-60 flex items-center gap-2"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {modalMode === 'edit' ? 'Update Department' : 'Save Department'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD DESIGNATION MODAL */}
      {designationModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <div>
                <h3 className="text-sm font-extrabold text-foreground">Manage Designations</h3>
                <p className="text-[10px] text-muted-foreground">{designationModal.name}</p>
              </div>
              <button onClick={() => setDesignationModal(null)} className="text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Existing Designations */}
              {(designationModal.designations?.length ?? 0) > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">Existing Designations</p>
                  <div className="flex flex-wrap gap-2">
                    {designationModal.designations?.map((d) => (
                      <span key={d.id} className="px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-xs font-bold border border-primary/20 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> {d.title}
                        <span className="text-[9px] text-muted-foreground ml-1">L{d.level}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Add New Designation */}
              <form onSubmit={handleAddDesignation} className="space-y-3 pt-2 border-t border-border">
                <p className="text-xs font-bold text-foreground">Add New Designation</p>
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <input
                      type="text"
                      value={newDesigTitle}
                      onChange={(e) => setNewDesigTitle(e.target.value)}
                      placeholder="e.g. Senior Engineer"
                      className="w-full h-9 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <input
                      type="number"
                      value={newDesigLevel}
                      onChange={(e) => setNewDesigLevel(Number(e.target.value))}
                      placeholder="Level"
                      min="1"
                      className="w-full h-9 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDesignationModal(null)}
                    className="px-4 py-2 rounded-lg border border-input text-xs font-bold hover:bg-muted"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={savingDesig}
                    className="px-5 py-2 rounded-lg bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 disabled:opacity-60 flex items-center gap-2"
                  >
                    {savingDesig && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Add Designation
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
