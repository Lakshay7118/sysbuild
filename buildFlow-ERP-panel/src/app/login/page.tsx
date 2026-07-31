'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, Building2, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { API_BASE_URL } from '@/config/api';

function storeSession(session: any) {
  if (typeof window === 'undefined') return;

  const activeTenantId = session.activeTenantId || session.activeTenant?.id || '';
  const activeTenantSlug = session.activeTenant?.slug || session.tenants?.[0]?.slug || '';

  localStorage.setItem('active_tenant_id', activeTenantId);
  localStorage.setItem('active_tenant_slug', activeTenantSlug);
  localStorage.setItem('buildflow_user', JSON.stringify({
    id: session.user?.id,
    email: session.user?.email,
    fullName: [session.user?.firstName, session.user?.lastName].filter(Boolean).join(' '),
    isSuperAdmin: Boolean(session.user?.isSuperAdmin),
    signedInAt: new Date().toISOString(),
  }));
}

<<<<<<< HEAD
function LoginContent() {
=======
function ErpLoginContent() {
>>>>>>> 60e1b86899189939df099b04c11b39e0c4f75012
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const completeHandoff = async () => {
      if (typeof window === 'undefined' || !window.location.hash.includes('session=')) return;

      try {
        const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        const encodedSession = params.get('session');
        if (!encodedSession) return;

        const session = JSON.parse(decodeURIComponent(escape(window.atob(encodedSession))));
        const res = await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(session),
        });

        if (!res.ok) {
          throw new Error('Unable to complete ERP session handoff');
        }

        storeSession(session);
        const activeTenantSlug = session.activeTenant?.slug || session.tenants?.[0]?.slug;
        window.location.replace(session.user?.isSuperAdmin ? '/admin' : `/${activeTenantSlug}`);
      } catch (err: any) {
        setError(err.message || 'Unable to complete login handoff');
      }
    };

    completeHandoff();
  }, []);

  const companyHint = useMemo(() => {
    const domain = email.includes('@') ? email.split('@')[1]?.split('.')[0] : '';
    if (!domain) return 'Your approved workspace';
    return `${domain.charAt(0).toUpperCase()}${domain.slice(1)} workspace`;
  }, [email]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });

      const json = await res.json();
      if (!res.ok || json?.success === false) {
        throw new Error(json?.error?.message || 'Invalid email or password');
      }

      const session = json.data;
      const sessionRes = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(session),
      });

      if (!sessionRes.ok) {
        throw new Error('Login succeeded, but the ERP session could not be saved');
      }

      storeSession(session);

      const requestedNext = searchParams.get('next');
      const activeTenantSlug = session.activeTenant?.slug || session.tenants?.[0]?.slug;
      const target = session.user?.isSuperAdmin
        ? '/admin'
        : requestedNext && requestedNext !== '/login'
          ? requestedNext
          : `/${activeTenantSlug}`;

      window.location.assign(target);
    } catch (err: any) {
      setError(err.message || 'Unable to sign in');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#EDF2F9] text-slate-950 grid lg:grid-cols-[0.95fr_1.05fr]">
      <section className="relative hidden overflow-hidden bg-slate-950 text-white lg:flex lg:flex-col lg:justify-between p-10">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-35"
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1503387762-592deb58ef4e?q=80&w=1600')" }}
        />
        <div className="absolute inset-0 bg-slate-950/70" />

        <div className="relative flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-[#0F4C81] flex items-center justify-center">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <div className="font-black tracking-tight">BuildFlow ERP</div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Secure SaaS Console</div>
          </div>
        </div>

        <div className="relative max-w-xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-300">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Open testing mode active
          </div>
          <h1 className="text-4xl font-black leading-tight">
            Sign in once. Work inside the right company every time.
          </h1>
          <p className="text-sm leading-6 text-slate-300">
            Approved users can still sign in for navigation, but API requests are open while the full ERP flow is being tested.
          </p>
        </div>

        <div className="relative grid grid-cols-3 gap-4 border-t border-white/10 pt-5 text-xs">
          <div>
            <div className="font-black">Isolated</div>
            <div className="text-slate-400">Tenant data</div>
          </div>
          <div>
            <div className="font-black">Rotated</div>
            <div className="text-slate-400">Open APIs</div>
          </div>
          <div>
            <div className="font-black">Guarded</div>
            <div className="text-slate-400">Super admin APIs</div>
          </div>
        </div>
      </section>

      <section className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/70">
          <div className="mb-6 space-y-2">
            <div className="h-11 w-11 rounded-lg bg-[#0F4C81] text-white flex items-center justify-center lg:hidden">
              <Building2 className="h-5 w-5" />
            </div>
            <h2 className="text-2xl font-black tracking-tight">ERP Panel Login</h2>
            <p className="text-xs leading-5 text-slate-500">
              Login with your approved company admin, employee, or super admin credentials.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-[10px] font-black uppercase tracking-wider text-slate-500">
                Work Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  placeholder="admin@company.com"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#0F4C81] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[10px] font-black uppercase tracking-wider text-slate-500">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  placeholder="Enter your password"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-sm outline-none focus:border-[#0F4C81] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
              <label className="flex items-center gap-2 font-semibold text-slate-600">
                <input
                  type="checkbox"
                  checked={rememberDevice}
                  onChange={() => setRememberDevice((value) => !value)}
                  className="h-3.5 w-3.5"
                />
                Remember device
              </label>
              <span className="font-bold text-slate-500">{companyHint}</span>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F4C81] px-4 py-2.5 text-sm font-black text-white shadow-md transition hover:bg-[#0C3B65] disabled:opacity-60"
            >
              {isSubmitting ? 'Signing in' : 'Sign in'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}

export default function ErpLoginPage() {
  return (
<<<<<<< HEAD
    <Suspense fallback={null}>
      <LoginContent />
=======
    <Suspense fallback={<main className="min-h-screen bg-[#EDF2F9]" />}>
      <ErpLoginContent />
>>>>>>> 60e1b86899189939df099b04c11b39e0c4f75012
    </Suspense>
  );
}
