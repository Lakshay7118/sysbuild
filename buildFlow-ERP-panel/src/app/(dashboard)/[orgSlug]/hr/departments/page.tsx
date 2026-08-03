'use client';

import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { HrSubmoduleNav } from '@/components/hr/hr-submodule-nav';
import { Plus, Edit2, Trash2, Clock, Calendar, CheckCircle2, ShieldCheck, Building2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Shift {
  name: string;
  startTime: string;
  endTime: string;
  breakHours: number;
  workHours: number;
}

interface DepartmentItem {
  id: string;
  name: string;
  code: string;
  description: string;
  offDays: string[];
  paidLeavesPerCycle: number;
  shortLeavesPerCycle: number;
  shifts: Shift[];
}

const INITIAL_DEPARTMENTS: DepartmentItem[] = [
  {
    id: 'dept-1',
    name: 'Development Department',
    code: 'DEV',
    description: 'Software development, engineering, and product operations.',
    offDays: ['Sun', 'Sat'],
    paidLeavesPerCycle: 1,
    shortLeavesPerCycle: 2,
    shifts: [
      { name: 'Shift 1', startTime: '09:30', endTime: '18:30', breakHours: 1, workHours: 8 },
      { name: 'Shift 2', startTime: '09:30', endTime: '17:30', breakHours: 1, workHours: 7 },
    ],
  },
  {
    id: 'dept-2',
    name: 'Marketing',
    code: 'MKT',
    description: 'Digital marketing, growth hacking, branding, and customer acquisition.',
    offDays: ['Sun'],
    paidLeavesPerCycle: 1,
    shortLeavesPerCycle: 2,
    shifts: [
      { name: 'Shift 1', startTime: '09:00', endTime: '18:00', breakHours: 1, workHours: 8 },
      { name: 'Shift 2', startTime: '09:00', endTime: '17:00', breakHours: 0.5, workHours: 7.5 },
      { name: 'Shift 3', startTime: '09:30', endTime: '16:30', breakHours: 1, workHours: 6 },
    ],
  },
  {
    id: 'dept-3',
    name: 'Trainee & Developer',
    code: 'TRN',
    description: 'Internship programs, junior devs, and technical onboarding.',
    offDays: ['Sun'],
    paidLeavesPerCycle: 1,
    shortLeavesPerCycle: 2,
    shifts: [
      { name: 'Shift 1', startTime: '09:30', endTime: '18:30', breakHours: 1, workHours: 8 },
      { name: 'Shift 2', startTime: '09:30', endTime: '17:30', breakHours: 1, workHours: 7 },
    ],
  },
];

export default function DepartmentsSubmodulePage() {
  const [departments, setDepartments] = useState<DepartmentItem[]>(INITIAL_DEPARTMENTS);
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [offDays, setOffDays] = useState<string[]>(['Sun']);
  const [paidLeaves, setPaidLeaves] = useState<number>(1);
  const [shortLeaves, setShortLeaves] = useState<number>(2);

  // Shifts state in modal
  const [shifts, setShifts] = useState<Shift[]>([
    { name: 'Shift 1', startTime: '09:30', endTime: '18:30', breakHours: 1, workHours: 8 },
  ]);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    fetch('/api/hr/departments')
      .then((res) => res.json())
      .then((payload) => {
        const rows = Array.isArray(payload?.data) ? payload.data : [];
        if (isMounted && rows.length > 0) {
          setDepartments(rows.map((dept: any) => ({
            id: dept.id,
            name: dept.name,
            code: dept.code,
            description: dept.description || '',
            offDays: Array.isArray(dept.offDays) ? dept.offDays : ['Sun'],
            paidLeavesPerCycle: Number(dept.paidLeavesPerCycle ?? 1),
            shortLeavesPerCycle: Number(dept.shortLeavesPerCycle ?? 2),
            shifts: Array.isArray(dept.shifts) ? dept.shifts : [],
          })));
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleAddShift = () => {
    setShifts((prev) => [
      ...prev,
      {
        name: `Shift ${prev.length + 1}`,
        startTime: '09:00',
        endTime: '17:00',
        breakHours: 1,
        workHours: 7,
      },
    ]);
  };

  const handleRemoveShift = (index: number) => {
    setShifts((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !code) return;

    const draftDept: DepartmentItem = {
      id: `dept-${Date.now()}`,
      name,
      code: code.toUpperCase(),
      description: description || 'No description',
      offDays,
      paidLeavesPerCycle: paidLeaves,
      shortLeavesPerCycle: shortLeaves,
      shifts,
    };

    const response = await fetch('/api/hr/departments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draftDept),
    });
    const payload = await response.json();
    const newDept = payload?.data || draftDept;

    if (!response.ok) {
      alert(payload?.error?.message || 'Failed to create department');
      return;
    }

    setDepartments((prev) => [...prev, {
      ...draftDept,
      ...newDept,
      offDays: Array.isArray(newDept.offDays) ? newDept.offDays : draftDept.offDays,
      shifts: Array.isArray(newDept.shifts) ? newDept.shifts : draftDept.shifts,
    }]);
    setShowAddModal(false);

    // Reset Form
    setName('');
    setCode('');
    setDescription('');
    setOffDays(['Sun']);
    setPaidLeaves(1);
    setShortLeaves(2);
    setShifts([{ name: 'Shift 1', startTime: '09:30', endTime: '18:30', breakHours: 1, workHours: 8 }]);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this department?')) {
      const response = await fetch(`/api/hr/departments/${id}`, { method: 'DELETE' });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        alert(payload?.error?.message || 'Failed to delete department');
        return;
      }
      setDepartments((prev) => prev.filter((d) => d.id !== id));
    }
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <HrSubmoduleNav />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-foreground">Departments</h2>
          <p className="text-xs text-muted-foreground">Manage departments, weekly offs, leave policy, and shift timings.</p>
          {loading ? <p className="text-[11px] font-bold text-teal-600 mt-1">Syncing HR policies...</p> : null}
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-5 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 transition-all shadow-md flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Department
        </button>
      </div>

      {/* DEPARTMENT CARDS GRID (Matching Screenshot 3) */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {departments.map((dept) => (
          <div
            key={dept.id}
            className="p-6 rounded-2xl border border-border bg-card shadow-sm space-y-4 hover:border-teal-500/40 transition-colors flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-base font-extrabold text-foreground">{dept.name}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-1">{dept.description || 'No description'}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg border border-input bg-background">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(dept.id)}
                    className="p-1.5 text-rose-600 hover:text-rose-700 rounded-lg border border-rose-500/20 bg-rose-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Leave Policy & Off Days Info */}
              <div className="text-[11px] font-bold text-muted-foreground space-y-1 pt-1">
                <div>
                  Off: <span className="text-foreground">{dept.offDays.join(', ')}</span>
                  <span className="mx-2">•</span>
                  Paid leave: <span className="text-foreground">{dept.paidLeavesPerCycle}/cycle</span>
                  <span className="mx-2">•</span>
                  Short leave: <span className="text-foreground">{dept.shortLeavesPerCycle}/cycle</span>
                </div>
              </div>

              {/* Shifts List Pills */}
              <div className="space-y-2 pt-2">
                {dept.shifts.map((shift, idx) => (
                  <div
                    key={idx}
                    className="px-3 py-2 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-600 text-xs font-bold flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{shift.startTime} - {shift.endTime}, Break {shift.breakHours} hr</span>
                    </div>
                    <span className="text-[11px] font-black uppercase text-teal-700 bg-teal-500/20 px-2 py-0.5 rounded">
                      {shift.workHours}h
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-border flex items-center justify-between text-[11px] text-muted-foreground font-semibold">
              <span>Department Code: {dept.code}</span>
              <span className="text-emerald-600 font-bold">Active Policy</span>
            </div>
          </div>
        ))}
      </div>

      {/* ADD DEPARTMENT MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-card border border-border rounded-2xl p-6 space-y-5 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-extrabold text-foreground">Add New Department & Shift Policy</h3>
              <button onClick={() => setShowAddModal(false)} className="text-muted-foreground hover:text-foreground font-bold">✕</button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">Department Name *</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                    placeholder="e.g. Development Department"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">Department Code *</label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                    placeholder="DEV"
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
                  className="w-full p-2.5 rounded-lg border border-input bg-background text-xs font-medium focus:ring-2 focus:ring-primary focus:outline-none"
                  placeholder="Department scope..."
                />
              </div>

              {/* Leave Policy Limits */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">Paid Leaves / Cycle</label>
                  <input
                    type="number"
                    value={paidLeaves}
                    onChange={(e) => setPaidLeaves(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                    min="0"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">Short Leaves / Cycle</label>
                  <input
                    type="number"
                    value={shortLeaves}
                    onChange={(e) => setShortLeaves(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg border border-input bg-background text-xs font-semibold focus:ring-2 focus:ring-primary focus:outline-none"
                    min="0"
                  />
                </div>
              </div>

              {/* Weekly Off Checkboxes */}
              <div>
                <label className="text-xs font-bold text-foreground block mb-1.5">Weekly Off Days</label>
                <div className="flex flex-wrap gap-3">
                  {['Sun', 'Sat', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((day) => (
                    <label key={day} className="flex items-center gap-1.5 text-xs text-foreground font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={offDays.includes(day)}
                        onChange={(e) => {
                          if (e.target.checked) setOffDays([...offDays, day]);
                          else setOffDays(offDays.filter((d) => d !== day));
                        }}
                        className="rounded border-input text-teal-600 focus:ring-teal-500"
                      />
                      {day}
                    </label>
                  ))}
                </div>
              </div>

              {/* Shifts Section */}
              <div className="space-y-3 pt-2 border-t border-border">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-foreground">Configure Shifts</label>
                  <button
                    type="button"
                    onClick={handleAddShift}
                    className="text-[11px] font-bold text-teal-600 hover:text-teal-700 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    + Add Shift
                  </button>
                </div>

                {shifts.map((shift, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-muted/40 border border-border space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <input
                        type="text"
                        value={shift.name}
                        onChange={(e) => {
                          const updated = [...shifts];
                          updated[idx].name = e.target.value;
                          setShifts(updated);
                        }}
                        className="h-8 px-2 rounded border border-input bg-background font-bold text-xs"
                      />
                      {shifts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveShift(idx)}
                          className="text-rose-600 hover:text-rose-700 text-xs font-bold"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      <div>
                        <span className="text-[10px] text-muted-foreground block">Start Time</span>
                        <input
                          type="text"
                          value={shift.startTime}
                          onChange={(e) => {
                            const updated = [...shifts];
                            updated[idx].startTime = e.target.value;
                            setShifts(updated);
                          }}
                          className="w-full h-8 px-2 rounded border border-input bg-background text-xs font-semibold"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground block">End Time</span>
                        <input
                          type="text"
                          value={shift.endTime}
                          onChange={(e) => {
                            const updated = [...shifts];
                            updated[idx].endTime = e.target.value;
                            setShifts(updated);
                          }}
                          className="w-full h-8 px-2 rounded border border-input bg-background text-xs font-semibold"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground block">Break (hrs)</span>
                        <input
                          type="number"
                          value={shift.breakHours}
                          onChange={(e) => {
                            const updated = [...shifts];
                            updated[idx].breakHours = Number(e.target.value);
                            setShifts(updated);
                          }}
                          className="w-full h-8 px-2 rounded border border-input bg-background text-xs font-semibold"
                          step="0.5"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground block">Work (hrs)</span>
                        <input
                          type="number"
                          value={shift.workHours}
                          onChange={(e) => {
                            const updated = [...shifts];
                            updated[idx].workHours = Number(e.target.value);
                            setShifts(updated);
                          }}
                          className="w-full h-8 px-2 rounded border border-input bg-background text-xs font-semibold"
                          step="0.5"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg border border-input text-xs font-bold hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-teal-600 text-white text-xs font-bold hover:bg-teal-700"
                >
                  Save Department
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
