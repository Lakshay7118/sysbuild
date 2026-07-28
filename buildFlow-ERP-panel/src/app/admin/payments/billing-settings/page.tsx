'use client';
import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Settings2, Save, RefreshCw, AlertTriangle, Eye, EyeOff, Shield, Info } from 'lucide-react';

async function fetchBilling(path: string, opts?: RequestInit) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
  const res = await fetch(`/api/super-admin/billing${path}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...((opts?.headers ?? {}) as any) },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message ?? 'Request failed');
  return data;
}

interface BillingSettings {
  id: string;
  trialDurationDays: number;
  gracePeriodDays: number;
  autoLockOnExpiry: boolean;
  invoicePrefix: string;
  currency: string;
  gstPercentage: number;
  companyName: string;
  companyAddress: string;
  companyGstin: string;
  invoiceFooter: string;
  reminderDaysBefore: number[];
  razorpayKeyId: string;
  razorpayKeySecret: string;
  autoRenewal: boolean;
  supportEmail: string;
}

function FormSection({ title, icon: Icon, children }: { title: string; icon: any; children: React.ReactNode }) {
  return (
    <div className="p-6 border border-border rounded-xl bg-card shadow-sm space-y-4">
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <Icon className="h-4 w-4 text-primary" />
        <h2 className="text-sm font-bold text-foreground">{title}</h2>
      </div>
      {children}
    </div>
  );
}

const inp = "w-full px-3 py-2.5 text-xs border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50 transition-all";
const label = "block text-[10px] text-muted-foreground uppercase font-semibold tracking-wide mb-1";

export default function BillingSettingsPage() {
  const [form, setForm] = useState<Partial<BillingSettings>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [showKeyId, setShowKeyId] = useState(false);
  const [newKeyId, setNewKeyId] = useState('');
  const [newKeySecret, setNewKeySecret] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['billing-settings'],
    queryFn: () => fetchBilling('/billing-settings').then(r => r.data as BillingSettings),
  });

  useEffect(() => {
    if (data) setForm({ ...data, razorpayKeyId: '', razorpayKeySecret: '' });
  }, [data]);

  const field = (key: keyof BillingSettings) => ({
    value: (form[key] ?? '') as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm(f => ({ ...f, [key]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.type === 'number' ? Number(e.target.value) : e.target.value })),
  });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true); setError(''); setSaved(false);
    try {
      const payload: any = { ...form };
      if (newKeyId) payload.razorpayKeyId = newKeyId;
      if (newKeySecret) payload.razorpayKeySecret = newKeySecret;
      delete payload.razorpayKeyId; delete payload.razorpayKeySecret;
      if (newKeyId) payload.razorpayKeyId = newKeyId;
      if (newKeySecret) payload.razorpayKeySecret = newKeySecret;
      await fetchBilling('/billing-settings', { method: 'PATCH', body: JSON.stringify(payload) });
      setSaved(true);
      refetch();
      setTimeout(() => setSaved(false), 3000);
    } catch (e: any) { setError(e.message); }
    finally { setSaving(false); }
  }

  if (isLoading) return <div className="space-y-6 animate-pulse">{[...Array(3)].map((_, i) => <div key={i} className="h-48 bg-secondary/30 rounded-xl" />)}</div>;
  if (isError) return <div className="p-12 text-center border border-border rounded-xl bg-card"><AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Failed to load settings</p><button onClick={() => refetch()} className="mt-3 text-xs text-primary underline">Retry</button></div>;

  return (
    <form onSubmit={save} className="space-y-6 text-left">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-foreground tracking-tight">Billing Settings</h1>
          <p className="text-xs text-muted-foreground mt-1">Global billing configuration for the entire platform. Changes apply immediately.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => refetch()} className="p-2 rounded-lg border border-border bg-card hover:bg-secondary transition-all"><RefreshCw className="h-3.5 w-3.5 text-muted-foreground" /></button>
          <button type="submit" disabled={saving} className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-all disabled:opacity-50">
            <Save className="h-3.5 w-3.5" /><span>{saving ? 'Saving...' : saved ? '✓ Saved!' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl border border-red-500/30 bg-red-500/5 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
          <p className="text-xs text-red-400">{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Trial & Grace */}
        <FormSection title="Trial & Grace Period" icon={Settings2}>
          <div>
            <label className={label}>Trial Duration (Days)</label>
            <input type="number" {...field('trialDurationDays')} min={1} max={90} className={inp} />
            <p className="text-[10px] text-muted-foreground mt-1">Duration of free trial for new companies</p>
          </div>
          <div>
            <label className={label}>Grace Period (Days)</label>
            <input type="number" {...field('gracePeriodDays')} min={0} max={30} className={inp} />
            <p className="text-[10px] text-muted-foreground mt-1">Days after subscription expires before account lockout</p>
          </div>
          <div className="flex items-center gap-3">
            <input type="checkbox" id="autoLock" checked={!!form.autoLockOnExpiry}
              onChange={e => setForm(f => ({ ...f, autoLockOnExpiry: e.target.checked }))} className="h-4 w-4 rounded" />
            <label htmlFor="autoLock" className="text-xs text-foreground cursor-pointer">Auto-lock account on expiry</label>
          </div>
          <div className="flex items-center gap-3">
            <input type="checkbox" id="autoRenew" checked={!!form.autoRenewal}
              onChange={e => setForm(f => ({ ...f, autoRenewal: e.target.checked }))} className="h-4 w-4 rounded" />
            <label htmlFor="autoRenew" className="text-xs text-foreground cursor-pointer">Enable auto-renewal by default</label>
          </div>
        </FormSection>

        {/* Invoice Settings */}
        <FormSection title="Invoice Configuration" icon={Settings2}>
          <div>
            <label className={label}>Invoice Prefix</label>
            <input {...field('invoicePrefix')} placeholder="INV" className={inp} />
            <p className="text-[10px] text-muted-foreground mt-1">e.g. "INV" → INV-240601-1234</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label}>Currency</label>
              <input {...field('currency')} placeholder="INR" className={inp} />
            </div>
            <div>
              <label className={label}>GST Percentage (%)</label>
              <input type="number" {...field('gstPercentage')} min={0} max={100} step={0.5} className={inp} />
            </div>
          </div>
          <div>
            <label className={label}>Invoice Footer</label>
            <textarea value={form.invoiceFooter ?? ''} onChange={e => setForm(f => ({ ...f, invoiceFooter: e.target.value }))}
              rows={2} className={inp + ' resize-none'} placeholder="Thank you for your business." />
          </div>
        </FormSection>

        {/* Company Info */}
        <FormSection title="Company Information" icon={Info}>
          <div>
            <label className={label}>Company Name</label>
            <input {...field('companyName')} className={inp} />
          </div>
          <div>
            <label className={label}>Company Address</label>
            <textarea value={form.companyAddress ?? ''} onChange={e => setForm(f => ({ ...f, companyAddress: e.target.value }))}
              rows={2} className={inp + ' resize-none'} />
          </div>
          <div>
            <label className={label}>GSTIN</label>
            <input {...field('companyGstin')} placeholder="22AAAAA0000A1Z5" className={inp} />
          </div>
          <div>
            <label className={label}>Support Email</label>
            <input type="email" {...field('supportEmail')} className={inp} />
          </div>
        </FormSection>

        {/* Razorpay */}
        <FormSection title="Razorpay Configuration" icon={Shield}>
          <div className="p-3 rounded-lg bg-amber-500/5 border border-amber-500/20 flex items-start gap-2">
            <Shield className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-[10px] text-amber-400">Keys are masked for security. Enter new values only to update. Leave blank to keep existing keys.</p>
          </div>
          <div>
            <label className={label}>Current Key ID (masked)</label>
            <div className="px-3 py-2.5 text-xs border border-border rounded-lg bg-secondary/30 text-muted-foreground font-mono">{data?.razorpayKeyId || 'Not configured'}</div>
          </div>
          <div>
            <label className={label}>New Razorpay Key ID</label>
            <div className="relative">
              <input type={showKeyId ? 'text' : 'password'} value={newKeyId} onChange={e => setNewKeyId(e.target.value)} placeholder="rzp_live_XXXXXXXXXXXX" className={inp} />
              <button type="button" onClick={() => setShowKeyId(v => !v)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                {showKeyId ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
          <div>
            <label className={label}>New Razorpay Key Secret</label>
            <input type="password" value={newKeySecret} onChange={e => setNewKeySecret(e.target.value)} placeholder="Leave blank to keep existing" className={inp} />
          </div>
          <div className="p-3 rounded-lg bg-secondary/30 border border-border text-[10px] text-muted-foreground space-y-1">
            <p className="font-semibold text-foreground">Webhook Configuration</p>
            <p>Configure this URL in your Razorpay Dashboard → Webhooks:</p>
            <code className="block bg-background border border-border rounded px-2 py-1 text-primary break-all">
              {typeof window !== 'undefined' ? `${window.location.protocol}//${window.location.host.replace('3000', '4000')}/api/v1/webhooks/razorpay` : 'https://your-backend.com/api/v1/webhooks/razorpay'}
            </code>
          </div>
        </FormSection>
      </div>

      <div className="flex justify-end pt-2">
        <button type="submit" disabled={saving} className="flex items-center gap-2 px-6 py-2.5 text-xs font-bold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 disabled:opacity-50">
          <Save className="h-3.5 w-3.5" /><span>{saving ? 'Saving...' : saved ? '✓ Settings Saved!' : 'Save All Changes'}</span>
        </button>
      </div>
    </form>
  );
}
