'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2, Lock, ShieldCheck, Mail, ArrowRight,
  Terminal, Globe, Sparkles, Phone, User, CheckCircle2, RefreshCw, Calendar
} from 'lucide-react';

import { API_BASE_URL, getErpRedirectUrl } from '@/config/api';

const COUNTRIES = [
  { name: 'India', code: 'IN', phoneCode: '+91' },
  { name: 'Australia', code: 'AU', phoneCode: '+61' },
  { name: 'United States', code: 'US', phoneCode: '+1' },
  { name: 'United Kingdom', code: 'UK', phoneCode: '+44' },
  { name: 'Singapore', code: 'SG', phoneCode: '+65' }
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneDigits = (value: string) => value.replace(/\D/g, '');
const isValidPhone = (value: string) => {
  const digits = phoneDigits(value);
  return digits.length >= 10 && digits.length <= 15;
};
const isStrongPassword = (value: string) =>
  value.length >= 8 && /[A-Z]/.test(value) && /[0-9]/.test(value) && /[^A-Za-z0-9]/.test(value);

export default function SignupPage() {
  const [step, setStep] = useState<'form' | 'otp' | 'success'>('form');

  const handleGoToDashboard = () => {
    if (typeof window !== 'undefined') {
      window.location.href = getErpRedirectUrl('/buildco');
    }
  };

  // Form inputs
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [phoneCode, setPhoneCode] = useState('+91');
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [country, setCountry] = useState('India');
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [newsletter, setNewsletter] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [error, setError] = useState('');

  // Password strength check
  const [passwordStrength, setPasswordStrength] = useState<number>(0);
  useEffect(() => {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    setPasswordStrength(score);
  }, [password]);

  const [demoDate, setDemoDate] = useState<string | null>(null);
  const [demoTime, setDemoTime] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const dDate = params.get('demoDate');
      const dTime = params.get('demoTime');
      if (dDate && dTime) {
        setDemoDate(dDate);
        setDemoTime(dTime);
      }
    }
  }, []);

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullName = `${firstName} ${lastName}`.trim().replace(/\s+/g, ' ');
    const normalizedEmail = workEmail.trim().toLowerCase();
    const normalizedCompany = companyName.trim().replace(/\s+/g, ' ');
    const phone = `${phoneCode} ${mobileNumber}`.trim();

    if (fullName.length < 2 || firstName.trim().length < 2 || lastName.trim().length < 2) {
      setError('Enter a valid first and last name.');
      return;
    }
    if (normalizedCompany.length < 2) {
      setError('Enter your registered company name.');
      return;
    }
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setError('Enter a valid work email address.');
      return;
    }
    if (!isValidPhone(phone)) {
      setError('Enter a valid mobile number with 10 to 15 digits.');
      return;
    }
    if (!isStrongPassword(password)) {
      setError('Password must be 8+ characters with uppercase, number, and special character.');
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match!");
      return;
    }
    if (!agreeTerms) {
      setError('Please accept the Terms of Service and Privacy Policy.');
      return;
    }
    setError('');
    setIsSubmitting(true);

    try {
      const res = await fetch(`${API_BASE_URL}/public/signups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          companyName: normalizedCompany,
          email: normalizedEmail,
          phone,
          password,
          demoDate: demoDate || undefined,
          demoTime: demoTime || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        const duplicateDetails = data.error?.details;
        if (res.status === 409 && duplicateDetails?.redirectTo) {
          const loginUrl = `${duplicateDetails.redirectTo}?email=${encodeURIComponent(duplicateDetails.loginEmail || normalizedEmail)}`;
          setError(`${data.error?.message || 'This account already exists.'} Redirecting to login...`);
          setIsSubmitting(false);
          setTimeout(() => {
            window.location.href = loginUrl;
          }, 1800);
          return;
        }
        throw new Error(data.error?.message || 'Failed to submit registration');
      }

      if (demoDate && demoTime) {
        setSuccessMessage(`Thank you, ${fullName}! Your demo is scheduled for ${demoDate} at ${demoTime}. Further our team will connect with you shortly.`);
      } else {
        setSuccessMessage('Your account has been created successfully. Signing you in...');
      }
      setIsSubmitting(false);

      // Auto sign in user on landing page
      if (typeof window !== 'undefined') {
        const userProfile = {
          fullName,
          companyName: normalizedCompany,
          email: normalizedEmail,
          phone,
          signedInAt: new Date().toISOString(),
        };
        window.localStorage.setItem('buildflow_user', JSON.stringify(userProfile));
      }

      // Automatically redirect user back to the BuildFlow Landing Page after 3 seconds
      setTimeout(() => {
        if (typeof window !== 'undefined') {
          window.location.href = '/';
        }
      }, 3000);
    } catch (err: any) {
      setIsSubmitting(false);
      setError(err.message || 'Signup failed. Please try again.');
    }
  };



  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col lg:flex-row relative overflow-hidden font-sans">

      {/* LEFT SIDE PANEL (40% width) */}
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
              Create Your Digital Construction Workspace
            </h1>
            <p className="text-xs text-slate-400 font-light leading-relaxed">
              Unlock a full suite of quantity estimating, geofenced workforce tracking, site log journals, and live budget auditing systems in seconds.
            </p>
          </div>

          {/* Statistics counter stack */}
          <div className="space-y-4 border-l-2 border-blue-500 pl-4">
            <div>
              <h5 className="font-mono text-xl font-black text-white">$1.2B+</h5>
              <p className="text-[10px] text-slate-450 uppercase font-bold tracking-wider">Project Value Audited</p>
            </div>
            <div>
              <h5 className="font-mono text-xl font-black text-white">42,000+</h5>
              <p className="text-[10px] text-slate-450 uppercase font-bold tracking-wider">Drawings Versioned</p>
            </div>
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

      {/* RIGHT SIDE PANEL (60% width) */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12 relative overflow-hidden bg-dot-pattern bg-slate-50/50">
        <div className="absolute inset-0 bg-gradient-to-tr from-white/90 via-transparent to-slate-100 pointer-events-none" />

        <div className="w-full max-w-[540px] bg-white border border-slate-200/80 rounded-3xl p-8 shadow-xl shadow-slate-200/40 relative z-10">
          <AnimatePresence mode="wait">

            {/* Step 1: Sign Up Form */}
            {step === 'form' && (
              <motion.div
                key="signup-form"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="space-y-6"
              >
                <div className="space-y-1 text-left">
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                    Create Your BuildFlow Account
                  </h2>
                  <p className="text-xs text-slate-550 font-light">
                    Start your digital construction workspace in minutes.
                  </p>
                </div>

                <form onSubmit={handleSignupSubmit} className="space-y-4 text-left">

                  {demoDate && demoTime && !successMessage && (
                    <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl flex items-center gap-3 text-xs text-blue-900 font-medium">
                      <Calendar className="h-5 w-5 text-blue-600 shrink-0" />
                      <div>
                        <strong className="block text-blue-950 font-bold text-xs">Product Demo Scheduled</strong>
                        <span className="text-[11px] text-blue-800">Date: <span className="font-bold">{demoDate}</span> at <span className="font-bold">{demoTime}</span>. Complete your details below to finalize.</span>
                      </div>
                    </div>
                  )}

                  {successMessage && (
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-250 text-emerald-700 text-xs font-semibold flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                      <span>{successMessage} Redirecting to Home...</span>
                    </div>
                  )}

                  {error && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-medium">
                      {error}
                    </div>
                  )}

                  {/* Name fields */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">First Name</label>
                      <div className="relative">
                        <input
                          type="text"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="John"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 text-xs outline-none bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono"
                          required
                        />
                        <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Last Name</label>
                      <div className="relative">
                        <input
                          type="text"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder="Doe"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 text-xs outline-none bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono"
                          required
                        />
                        <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      </div>
                    </div>
                  </div>

                  {/* Company Name */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Registered Company Name</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="e.g. Apex Enterprise Builders"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 text-xs outline-none bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono"
                        required
                      />
                      <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    </div>
                  </div>

                  {/* Email & Phone */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Work Email Address</label>
                      <div className="relative">
                        <input
                          type="email"
                          value={workEmail}
                          onChange={(e) => setWorkEmail(e.target.value.trimStart())}
                          placeholder="name@company.com"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 text-xs outline-none bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono"
                          required
                        />
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Mobile Number</label>
                      <div className="flex gap-2">
                        <select
                          value={phoneCode}
                          onChange={(e) => setPhoneCode(e.target.value)}
                          className="px-2 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none font-mono focus:bg-white focus:border-blue-500"
                        >
                          {COUNTRIES.map((c) => (
                            <option key={c.code} value={c.phoneCode}>{c.code} ({c.phoneCode})</option>
                          ))}
                        </select>
                        <div className="relative flex-1">
                          <input
                            type="tel"
                            value={mobileNumber}
                            onChange={(e) => setMobileNumber(e.target.value.replace(/[^\d\s-]/g, ''))}
                            placeholder="98765 43210"
                            minLength={10}
                            maxLength={18}
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 text-xs outline-none bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono"
                            required
                          />
                          <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Passwords */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Password</label>
                      <div className="relative">
                        <input
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••••••"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 text-xs outline-none bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono"
                          required
                          minLength={8}
                        />
                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      </div>
                      {/* Password strength visual indicator */}
                      {password.length > 0 && (
                        <div className="flex gap-1 pt-1 h-1">
                          {[1, 2, 3, 4].map((s) => (
                            <div
                              key={s}
                              className={`flex-1 rounded-full h-full transition-all duration-300 ${s <= passwordStrength
                                ? passwordStrength <= 2 ? 'bg-amber-500' : 'bg-emerald-500'
                                : 'bg-slate-100'
                                }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Confirm Password</label>
                      <div className="relative">
                        <input
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="••••••••••••"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 text-xs outline-none bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono"
                          required
                        />
                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      </div>
                    </div>
                  </div>

                  {/* Country Picker */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Workspace Base Country</label>
                    <div className="relative">
                      <select
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:bg-white focus:border-blue-500 transition-all font-mono"
                      >
                        {COUNTRIES.map((c) => (
                          <option key={c.code} value={c.name}>{c.name}</option>
                        ))}
                      </select>
                      <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    </div>
                  </div>

                  {/* Agreements */}
                  <div className="space-y-2 pt-2 text-xs">
                    <label className="flex items-start gap-2.5 text-slate-650 cursor-pointer font-light select-none">
                      <input
                        type="checkbox"
                        checked={agreeTerms}
                        onChange={() => setAgreeTerms(!agreeTerms)}
                        className="h-4 w-4 mt-0.5 rounded border-slate-350 text-blue-600 focus:ring-blue-500/20"
                        required
                      />
                      <span>
                        I agree to BuildFlow's{' '}
                        <Link href="/terms" className="font-bold text-blue-600 hover:underline">Terms of Service</Link>{' '}
                        and{' '}
                        <Link href="/privacy" className="font-bold text-blue-600 hover:underline">Privacy Policy</Link>.
                      </span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full btn-premium py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-blue-500/10 rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {isSubmitting ? (
                      <span>Submitting Registration...</span>
                    ) : (
                      <>
                        <span>Complete Sign Up</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>

                {/* Footer Navigation */}
                <div className="space-y-4 pt-4 border-t border-slate-100 text-center">
                  <p className="text-xs text-slate-500">
                    Already have an account?{' '}
                    <Link href="/login" className="font-bold text-blue-600 hover:text-blue-500 transition-colors">
                      Login
                    </Link>
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

    </div>
  );
}
