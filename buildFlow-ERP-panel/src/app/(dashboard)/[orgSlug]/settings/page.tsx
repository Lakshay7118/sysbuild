'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Check,
  CreditCard,
  FileText,
  History,
  Loader2,
  Lock,
  RotateCcw,
  Save,
  Search,
  Shield,
  Workflow,
} from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { cn } from '@/lib/utils';

type SettingsPayload = {
  tenant: { id: string; name: string; slug: string; updatedAt: string };
  settings: any;
  pendingCompanyProfileChange?: {
    status: string;
    requestedAt: string;
    requested: Record<string, any>;
  } | null;
};

const categories = [
  { key: 'companyProfile', label: 'Company Profile', icon: Building2 },
  { key: 'finance', label: 'Currency & Tax', icon: CreditCard },
  { key: 'approvals', label: 'Approvals', icon: Workflow },
  { key: 'security', label: 'Security', icon: Lock },
  { key: 'documents', label: 'Documents', icon: FileText },
  { key: 'audit', label: 'Change History', icon: History },
] as const;

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="space-y-1.5 text-left">
      <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function inputClass() {
  return 'w-full rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20';
}

function ToggleRow({ label, checked, onChange, desc }: { label: string; checked: boolean; onChange: (checked: boolean) => void; desc?: string }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-background px-3 py-2.5">
      <div>
        <div className="text-xs font-bold text-foreground">{label}</div>
        {desc && <div className="text-[10px] text-muted-foreground">{desc}</div>}
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-6 w-11 rounded-full transition-colors',
          checked ? 'bg-primary' : 'bg-muted-foreground/30',
        )}
        aria-pressed={checked}
      >
        <span className={cn('absolute top-1 h-4 w-4 rounded-full bg-white transition-all', checked ? 'left-6' : 'left-1')} />
      </button>
    </div>
  );
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

export default function SettingsPage() {
  const [payload, setPayload] = useState<SettingsPayload | null>(null);
  const [draft, setDraft] = useState<any>(null);
  const [active, setActive] = useState<string>('companyProfile');
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [auditRows, setAuditRows] = useState<any[]>([]);

  const filteredCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? categories.filter((category) => category.label.toLowerCase().includes(q)) : categories;
  }, [query]);

  const isDirty = payload && draft ? JSON.stringify(payload.settings[active]) !== JSON.stringify(draft[active]) : false;

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setError('');
      try {
        const response = await fetch('/api/settings');
        const body = await response.json();
        if (!response.ok || body.success === false) throw new Error(body.error?.message || 'Failed to load settings');
        if (!cancelled) {
          setPayload(body.data);
          setDraft(clone(body.data.settings));
        }
      } catch (err: any) {
        if (!cancelled) setError(err.message || 'Failed to load settings');
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (active !== 'audit') return;
    fetch('/api/settings/audit-history')
      .then((response) => response.json())
      .then((body) => setAuditRows(Array.isArray(body.data) ? body.data : []))
      .catch(() => setAuditRows([]));
  }, [active, notice]);

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (!isDirty) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const updateCategory = (category: string, patch: Record<string, any>) => {
    setDraft((current: any) => ({ ...current, [category]: { ...current[category], ...patch } }));
  };

  const saveActive = async () => {
    if (!payload || active === 'audit') return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/settings/${active}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'If-Unmodified-Since': payload.tenant.updatedAt,
        },
        body: JSON.stringify({ value: draft[active] }),
      });
      const body = await response.json();
      if (!response.ok || body.success === false) throw new Error(body.error?.message || 'Failed to save settings');
      setPayload(body.data);
      setDraft(clone(body.data.settings));
      setNotice(active === 'companyProfile' ? 'Company detail changes sent for super admin approval.' : 'Settings saved and applied.');
    } catch (err: any) {
      setError(err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const resetActive = () => {
    if (!payload || active === 'audit') return;
    setDraft((current: any) => ({ ...current, [active]: clone(payload.settings[active]) }));
  };

  if (!payload || !draft) {
    return (
      <div className="space-y-5">
        <PageHeader title="Workspace Settings" description="Tenant-scoped configuration and controls." />
        <div className="rounded-lg border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          <Loader2 className="mx-auto mb-3 h-5 w-5 animate-spin text-primary" />
          Loading effective settings...
        </div>
      </div>
    );
  }

  const c = draft.companyProfile;
  const f = draft.finance;

  return (
    <div className="space-y-5 text-left">
      <PageHeader title="Workspace Settings" description="Tenant-scoped settings with backend validation and audit history." />

      {(error || notice) && (
        <div className={cn('rounded-lg border px-4 py-3 text-xs font-semibold', error ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700')}>
          {error || notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr]">
        <aside className="rounded-lg border border-border bg-card p-3 h-fit">
          <div className="relative mb-3">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search settings" className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-xs outline-none focus:border-primary" />
          </div>
          <div className="space-y-1">
            {filteredCategories.map((category) => {
              const Icon = category.icon;
              return (
                <button
                  key={category.key}
                  type="button"
                  onClick={() => setActive(category.key)}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-bold transition-all',
                    active === category.key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{category.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="rounded-lg border border-border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              <h2 className="text-sm font-black text-foreground">{categories.find((category) => category.key === active)?.label}</h2>
              <p className="text-[11px] text-muted-foreground">Last updated {new Date(payload.tenant.updatedAt).toLocaleString()}</p>
            </div>
            {active !== 'audit' && (
              <div className="flex items-center gap-2">
                {isDirty && <span className="text-[11px] font-bold text-amber-600">Unsaved changes</span>}
                <button type="button" onClick={resetActive} disabled={!isDirty || saving} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-bold text-muted-foreground hover:bg-secondary disabled:opacity-50">
                  <RotateCcw className="h-3.5 w-3.5" /> Cancel
                </button>
                <button type="button" onClick={saveActive} disabled={!isDirty || saving} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground disabled:opacity-50">
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} {active === 'companyProfile' ? 'Request Approval' : 'Save'}
                </button>
              </div>
            )}
          </div>

          <div className="p-5">
            {active === 'companyProfile' && (
              <div className="space-y-4">
                {payload.pendingCompanyProfileChange?.status === 'pending' && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-700">
                    A company detail change is waiting for super admin approval. Approved changes will replace the current registered details.
                  </div>
                )}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Field label="Legal Company Name"><input disabled className={`${inputClass()} opacity-70`} value={c.legalName} /></Field>
                  <Field label="Display Name"><input disabled className={`${inputClass()} opacity-70`} value={c.displayName} /></Field>
                  <Field label="Registration Number"><input className={inputClass()} value={c.registrationNumber} onChange={(e) => updateCategory('companyProfile', { registrationNumber: e.target.value })} /></Field>
                  <Field label="Tax Registration Number"><input className={inputClass()} value={c.taxRegistrationNumber} onChange={(e) => updateCategory('companyProfile', { taxRegistrationNumber: e.target.value })} /></Field>
                  <Field label="Email"><input className={inputClass()} value={c.email} onChange={(e) => updateCategory('companyProfile', { email: e.target.value })} /></Field>
                  <Field label="Phone"><input className={inputClass()} value={c.phone} onChange={(e) => updateCategory('companyProfile', { phone: e.target.value })} /></Field>
                  <Field label="Registered Address"><textarea className={inputClass()} value={c.registeredAddress} onChange={(e) => updateCategory('companyProfile', { registeredAddress: e.target.value })} /></Field>
                  <Field label="Operational Address"><textarea className={inputClass()} value={c.operationalAddress} onChange={(e) => updateCategory('companyProfile', { operationalAddress: e.target.value })} /></Field>
                </div>
              </div>
            )}

            {active === 'finance' && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Base Currency"><input className={inputClass()} value={f.baseCurrency} onChange={(e) => updateCategory('finance', { baseCurrency: e.target.value.toUpperCase() })} /></Field>
                <Field label="Currency Symbol"><input className={inputClass()} value={f.currencySymbol} onChange={(e) => updateCategory('finance', { currencySymbol: e.target.value })} /></Field>
                <Field label="Default Tax Rate (%)"><input type="number" min={0} max={100} className={inputClass()} value={f.defaultTaxRate} onChange={(e) => updateCategory('finance', { defaultTaxRate: Number(e.target.value) })} /></Field>
                <Field label="Payment Terms Days"><input type="number" min={0} className={inputClass()} value={f.paymentTermsDays} onChange={(e) => updateCategory('finance', { paymentTermsDays: Number(e.target.value) })} /></Field>
                <Field label="Tax Mode">
                  <select className={inputClass()} value={f.taxMode} onChange={(e) => updateCategory('finance', { taxMode: e.target.value })}>
                    <option value="exclusive">Tax Exclusive</option>
                    <option value="inclusive">Tax Inclusive</option>
                  </select>
                </Field>
                <Field label="Accounting Lock Date"><input type="datetime-local" className={inputClass()} value={f.accountingLockDate ? f.accountingLockDate.slice(0, 16) : ''} onChange={(e) => updateCategory('finance', { accountingLockDate: e.target.value ? new Date(e.target.value).toISOString() : '' })} /></Field>
              </div>
            )}

            {['approvals', 'security', 'documents'].includes(active) && (
              <GenericCategoryEditor value={draft[active]} onChange={(value) => setDraft((current: any) => ({ ...current, [active]: value }))} />
            )}

            {active === 'audit' && (
              <div className="overflow-hidden rounded-lg border border-border">
                <table className="w-full text-left text-xs">
                  <thead className="bg-secondary text-[10px] font-black uppercase text-muted-foreground">
                    <tr><th className="p-3">When</th><th className="p-3">Actor</th><th className="p-3">Category</th><th className="p-3">Action</th></tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {auditRows.length === 0 ? (
                      <tr><td colSpan={4} className="p-6 text-center text-muted-foreground">No settings changes recorded yet.</td></tr>
                    ) : auditRows.map((row) => (
                      <tr key={row.id}>
                        <td className="p-3">{new Date(row.createdAt).toLocaleString()}</td>
                        <td className="p-3">{row.user?.email || 'System / dev'}</td>
                        <td className="p-3 font-bold">{row.changes?.category || '-'}</td>
                        <td className="p-3"><Check className="inline h-3.5 w-3.5 text-emerald-600" /> Saved</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function GenericCategoryEditor({ value, onChange }: { value: any; onChange: (value: any) => void }) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {Object.entries(value).map(([key, entry]) => {
        if (typeof entry === 'boolean') {
          return <ToggleRow key={key} label={key.replace(/([A-Z])/g, ' $1')} checked={entry} onChange={(checked) => onChange({ ...value, [key]: checked })} />;
        }
        if (typeof entry === 'number') {
          return <Field key={key} label={key.replace(/([A-Z])/g, ' $1')}><input type="number" className={inputClass()} value={entry} onChange={(event) => onChange({ ...value, [key]: Number(event.target.value) })} /></Field>;
        }
        if (typeof entry === 'string') {
          return <Field key={key} label={key.replace(/([A-Z])/g, ' $1')}><input className={inputClass()} value={entry} onChange={(event) => onChange({ ...value, [key]: event.target.value })} /></Field>;
        }
        return (
          <Field key={key} label={key.replace(/([A-Z])/g, ' $1')}>
            <textarea
              className={`${inputClass()} min-h-24 font-mono`}
              value={JSON.stringify(entry, null, 2)}
              onChange={(event) => {
                try {
                  onChange({ ...value, [key]: JSON.parse(event.target.value) });
                } catch {
                  onChange({ ...value, [key]: entry });
                }
              }}
            />
          </Field>
        );
      })}
    </div>
  );
}
