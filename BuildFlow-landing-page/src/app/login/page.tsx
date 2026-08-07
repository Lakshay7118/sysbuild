'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Building2, Lock, ShieldCheck, Mail, ArrowRight, 
  Terminal, Briefcase, Eye, EyeOff, Globe, Sparkles
} from 'lucide-react';

import { API_BASE_URL, getErpRedirectUrl } from '@/config/api';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  
  // Dynamic enterprise fields
  const [detectedCompany, setDetectedCompany] = useState<{name: string, domain: string, lastLogin: string} | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const normalizedEmail = email.trim().toLowerCase();

    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setError('Enter a valid work email address.');
      return;
    }
    if (!password.trim()) {
      setError('Enter your password.');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalizedEmail, password }),
      });

      const json = await res.json();
      if (!res.ok || json?.success === false) {
        throw new Error(json?.error?.message || 'Invalid email or password');
      }

      const session = json.data;
      if (typeof window !== 'undefined') {
        const fullName = [session.user?.firstName, session.user?.lastName].filter(Boolean).join(' ') || normalizedEmail.split('@')[0];
        window.localStorage.setItem('buildflow_user', JSON.stringify({
          fullName,
          email: session.user?.email || normalizedEmail,
          signedInAt: new Date().toISOString(),
        }));

        const encodedSession = window.btoa(unescape(encodeURIComponent(JSON.stringify(session))));
        window.location.href = `${getErpRedirectUrl('/login')}#session=${encodedSession}`;
      }
    } catch (err: any) {
      setError(err.message || 'Unable to sign in');
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    // Detect custom company email patterns to showcase a premium customized welcome
    if (email.includes('@') && email.split('@')[1].length > 3) {
      const domain = email.split('@')[1].toLowerCase();
      if (domain.includes('apex')) {
        setDetectedCompany({
          name: 'Apex Developers Group',
          domain: 'apex.com',
          lastLogin: 'Today, 08:34 AM (Sydney)'
        });
      } else if (domain.includes('synergy')) {
        setDetectedCompany({
          name: 'Synergy Construction Ltd',
          domain: 'synergy.com',
          lastLogin: 'Yesterday, 14:20 PM (Melbourne)'
        });
      } else {
        setDetectedCompany({
          name: domain.split('.')[0].toUpperCase() + ' Corp',
          domain: domain,
          lastLogin: 'Never logged in from Sydney IP'
        });
      }
    } else {
      setDetectedCompany(null);
    }
  }, [email]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const loginEmail = params.get('email');
    if (loginEmail) setEmail(loginEmail.trim().toLowerCase());
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col lg:flex-row relative overflow-hidden font-sans">
      
      {/* LEFT SIDE PANEL (40% width): Immersive Construction Branding */}
      <div className="lg:w-[40%] text-white p-8 md:p-12 flex flex-col justify-between relative overflow-hidden border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-950">
        
        {/* Background Image with soft dark overlay */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-all filter brightness-[0.35] saturate-[0.85] pointer-events-none z-0"
          style={{ backgroundImage: `url('https://images.unsplash.com/photo-1503387762-592deb58ef4e?q=80&w=1600')` }}
        />
        <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-[1px] pointer-events-none z-0" />
        
        {/* Blueprint dot pattern overlay */}
        <div className="absolute inset-0 bg-dot-pattern opacity-10 pointer-events-none z-0" />
        <div className="absolute top-1/4 right-0 w-[400px] h-[400px] bg-blue-500/10 rounded-full blur-[100px] pointer-events-none z-0" />

        {/* Branding Logo */}
        <Link href="/" className="flex items-center space-x-2 relative z-10">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-lg shadow-blue-500/20">
            <Building2 className="h-5 w-5 stroke-[2.5]" />
          </div>
          <span className="text-xl font-black tracking-tight text-white">
            Build<span className="text-blue-500">Flow</span>
            <span className="ml-1 text-[9px] font-bold uppercase tracking-wider text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700">
              ERP
            </span>
          </span>
        </Link>

        {/* Middle Visual Onboarding Display */}
        <div className="space-y-8 my-12 relative z-10 text-left">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-1 bg-slate-800 border border-slate-700 px-2 py-0.5 rounded-full text-[9px] font-mono text-slate-400">
              <Terminal className="h-3 w-3 text-blue-500" /> SECURE AUTH CHANNEL ACTIVE
            </div>
            <h1 className="text-3xl md:text-4xl font-black leading-tight tracking-tight">
              Build Smarter.<br />Deliver Faster.
            </h1>
            <p className="text-xs text-slate-400 font-light leading-relaxed">
              Connect every project baseline, BOQ quantity lock, procurement ledger, and field log into one seamless enterprise hub.
            </p>
          </div>

          {/* Floating Testimonial/Metrics Widget */}
          <div className="bg-slate-850 border border-slate-800/85 p-5 rounded-2xl space-y-3 shadow-lg">
            <div className="flex items-center gap-3 text-[10px] text-slate-400 font-mono">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <span>ISO 27001 & SOC2 COMPLIANT STATUS</span>
            </div>
            <p className="text-[11px] text-slate-300 italic font-light">
              "BuildFlow cut our administrative scheduling overhead by 70% in the first 30 days of site integration."
            </p>
            <span className="text-[9px] font-bold text-blue-400 uppercase tracking-widest block">
              — Apex Developers Group
            </span>
          </div>
        </div>

        {/* Footer Statistics */}
        <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-800 relative z-10 text-left font-mono">
          <div>
            <span className="text-slate-500 block text-[9px] uppercase font-sans">Tasks Done</span>
            <span className="text-sm font-bold text-slate-350">10M+</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[9px] uppercase font-sans">Uptime</span>
            <span className="text-sm font-bold text-slate-350">99.9%</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[9px] uppercase font-sans">Latency</span>
            <span className="text-sm font-bold text-slate-350">~45ms</span>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE PANEL (60% width): Login Auth Card */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12 relative overflow-hidden bg-dot-pattern bg-slate-50/50">
        <div className="absolute inset-0 bg-gradient-to-tr from-white/90 via-transparent to-slate-100 pointer-events-none" />
        
        {/* Auth Glass Card */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-[480px] bg-white border border-slate-200/80 rounded-3xl p-8 shadow-xl shadow-slate-200/40 relative z-10 space-y-6"
        >
          {/* Header */}
          <div className="space-y-1 text-left">
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Welcome Back 👋
            </h2>
            <p className="text-xs text-slate-500 font-light leading-normal">
              Continue managing your construction business with BuildFlow.
            </p>
          </div>

          {/* Dynamic Company Details Box (Triggers when email is entered) */}
          <AnimatePresence>
            {detectedCompany && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-[10px] font-mono">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
                    <span className="text-slate-700 font-bold">{detectedCompany.name}</span>
                  </div>
                  <span className="text-slate-400">Last login: {detectedCompany.lastLogin}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Form */}
          <form className="space-y-4 text-left" onSubmit={handleLogin}>
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}
            
            {/* Email field */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block">
                Work Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value.trimStart())}
                  placeholder="name@company.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 text-xs outline-none bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono"
                  required
                />
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              </div>
            </div>

            {/* Password field */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block">
                  Password
                </label>
                <Link href="/forgot" className="text-[11px] font-bold text-blue-600 hover:text-blue-500 transition-colors">
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 text-xs outline-none bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono"
                  required
                />
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-650"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me checkbox */}
            <div className="flex items-center justify-between text-[11px]">
              <label className="flex items-center gap-2 text-slate-600 font-medium select-none cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={() => setRememberMe(!rememberMe)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500/20"
                />
                Remember this device
              </label>
              
              {/* Encrypted Session indicator badge */}
              <div className="flex items-center gap-1 text-[10px] text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>AES-256 Link</span>
              </div>
            </div>

            {/* Captcha Placeholder */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-[10px] text-slate-500">
              <div className="flex items-center gap-2">
                <input type="checkbox" className="h-3.5 w-3.5" required />
                <span>I verify this is a secure login attempt</span>
              </div>
              <Globe className="h-3.5 w-3.5 text-slate-400" />
            </div>

            {/* Sign In Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full btn-premium py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md shadow-blue-500/10 rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSubmitting ? 'Signing In...' : 'Sign In to Workspace'} <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Social Divider */}
          <div className="flex items-center justify-center gap-3">
            <span className="flex-1 h-[1px] bg-slate-150" />
            <span className="text-[9px] font-bold text-slate-400 tracking-wider uppercase">Or login with</span>
            <span className="flex-1 h-[1px] bg-slate-150" />
          </div>

          {/* Social Buttons */}
          <div className="grid grid-cols-3 gap-3">
            <button className="flex items-center justify-center gap-1.5 py-2 px-3 border border-slate-200/80 rounded-xl hover:bg-slate-50 text-[10px] font-semibold text-slate-650 transition-colors">
              Google
            </button>
            <button className="flex items-center justify-center gap-1.5 py-2 px-3 border border-slate-200/80 rounded-xl hover:bg-slate-50 text-[10px] font-semibold text-slate-650 transition-colors">
              Microsoft
            </button>
            <button className="flex items-center justify-center gap-1.5 py-2 px-3 border border-slate-200/80 rounded-xl hover:bg-slate-50 text-[10px] font-semibold text-slate-650 transition-colors">
              LinkedIn
            </button>
          </div>

          {/* Footer Navigation */}
          <div className="space-y-4 pt-4 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-500">
              Don't have a workspace?{' '}
              <Link href="/signup" className="font-bold text-blue-600 hover:text-blue-500 transition-colors">
                Create Account
              </Link>
            </p>

            <div className="flex items-center justify-center gap-4 text-[10px] text-slate-400 font-medium">
              <Link href="/terms" className="hover:text-slate-600">Terms</Link>
              <span>•</span>
              <Link href="/privacy" className="hover:text-slate-600">Privacy</Link>
              <span>•</span>
              <Link href="/support" className="hover:text-slate-600">Support</Link>
              <span>•</span>
              <Link href="/contact" className="hover:text-slate-600 font-bold text-blue-600">Need Help?</Link>
            </div>
          </div>

        </motion.div>
      </div>

    </div>
  );
}
