'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Building2, Lock, ShieldCheck, Mail, ArrowRight, 
  Terminal, Globe, Sparkles, Phone, User, CheckCircle2, RefreshCw
} from 'lucide-react';

const COUNTRIES = [
  { name: 'India', code: 'IN', phoneCode: '+91' },
  { name: 'Australia', code: 'AU', phoneCode: '+61' },
  { name: 'United States', code: 'US', phoneCode: '+1' },
  { name: 'United Kingdom', code: 'UK', phoneCode: '+44' },
  { name: 'Singapore', code: 'SG', phoneCode: '+65' }
];

export default function SignupPage() {
  const [step, setStep] = useState<'form' | 'otp' | 'success'>('form');

  const handleGoToDashboard = () => {
    if (typeof window !== 'undefined') {
      const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      if (isLocalhost) {
        window.location.href = 'http://localhost:3001/buildco';
      } else {
        window.location.href = '/buildco';
      }
    }
  };

  // Form inputs
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [phoneCode, setPhoneCode] = useState('+91');
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [country, setCountry] = useState('India');
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [newsletter, setNewsletter] = useState(false);

  // OTP inputs
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [timeLeft, setTimeLeft] = useState(59);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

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

  // OTP Timer countdown
  useEffect(() => {
    if (step === 'otp' && timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [step, timeLeft]);

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next input
    if (value !== '' && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && otp[index] === '' && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      alert("Passwords do not match!");
      return;
    }
    setStep('otp');
    setTimeLeft(59);
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    // Simulate successful verification
    setStep('success');
  };

  const resendOtpCode = () => {
    setOtp(['', '', '', '', '', '']);
    setTimeLeft(59);
    otpRefs.current[0]?.focus();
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

                  {/* Email & Phone */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Work Email Address</label>
                      <div className="relative">
                        <input
                          type="email"
                          value={workEmail}
                          onChange={(e) => setWorkEmail(e.target.value)}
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
                            onChange={(e) => setMobileNumber(e.target.value)}
                            placeholder="98765 43210"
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
                        />
                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      </div>
                      
                      {/* Password strength visual indicator */}
                      {password.length > 0 && (
                        <div className="flex gap-1 pt-1 h-1">
                          {[1, 2, 3, 4].map((s) => (
                            <div 
                              key={s} 
                              className={`flex-1 rounded-full h-full transition-all duration-300 ${
                                s <= passwordStrength 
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
                    <label className="flex items-start gap-2.5 text-slate-650 cursor-pointer font-light select-none">
                      <input
                        type="checkbox"
                        checked={newsletter}
                        onChange={() => setNewsletter(!newsletter)}
                        className="h-4 w-4 mt-0.5 rounded border-slate-350 text-blue-600 focus:ring-blue-500/20"
                      />
                      <span>I would like to receive product updates and best practice templates.</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="w-full btn-premium py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md shadow-blue-500/10 rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    Verify & Create Account <ArrowRight className="h-4 w-4" />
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

            {/* Step 2: OTP Verification Step */}
            {step === 'otp' && (
              <motion.div
                key="otp-step"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="space-y-6 text-center"
              >
                <div className="space-y-1">
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                    Verify Your Email Address
                  </h2>
                  <p className="text-xs text-slate-550 font-light leading-normal">
                    We've sent a 6-digit confirmation code to <strong className="text-slate-800">{workEmail || 'name@company.com'}</strong>.
                  </p>
                </div>

                <form onSubmit={handleVerifyOtp} className="space-y-6 text-left">
                  
                  {/* 6 OTP boxes */}
                  <div className="flex gap-2.5 justify-center items-center py-4">
                    {otp.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => { otpRefs.current[idx] = el; }}
                        type="text"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        className="w-11 h-12 text-center rounded-xl border border-slate-250 bg-slate-50/50 focus:bg-white text-base font-bold font-mono focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 outline-none transition-all text-slate-800"
                        required
                      />
                    ))}
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    {timeLeft > 0 ? (
                      <span className="text-slate-450 font-medium">
                        Resend code in <strong className="font-mono text-slate-700">{timeLeft}s</strong>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={resendOtpCode}
                        className="flex items-center gap-1 font-bold text-blue-600 hover:text-blue-500 transition-colors cursor-pointer"
                      >
                        <RefreshCw className="h-3 w-3" /> Resend Code
                      </button>
                    )}
                    
                    <span className="flex items-center gap-1 text-[10px] text-slate-400">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Encrypted SSL Channel</span>
                    </span>
                  </div>

                  <button
                    type="submit"
                    className="w-full btn-premium py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md shadow-blue-500/10 rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    Verify Email & Activate <CheckCircle2 className="h-4 w-4" />
                  </button>
                </form>
              </motion.div>
            )}

            {/* Step 3: Success Welcome Step */}
            {step === 'success' && (
              <motion.div
                key="success-step"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6 text-center py-6"
              >
                <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-250 flex items-center justify-center mx-auto shadow-md shadow-emerald-500/5">
                  <CheckCircle2 className="h-8 w-8 text-emerald-600" />
                </div>

                <div className="space-y-2">
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                    Workspace Activated!
                  </h2>
                  <p className="text-xs text-slate-500 font-light leading-relaxed max-w-sm mx-auto">
                    Welcome to BuildFlow. Your digital construction workspace is verified and active.
                  </p>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl text-left max-w-sm mx-auto space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Admin Account</span>
                    <span className="font-bold text-slate-700 font-mono">{workEmail}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Base Country</span>
                    <span className="font-bold text-slate-700">{country}</span>
                  </div>
                </div>

                <div className="pt-4 max-w-sm mx-auto">
                  <button 
                    onClick={handleGoToDashboard} 
                    className="w-full btn-premium py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md shadow-blue-500/10 rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    Go to Dashboard <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </div>

    </div>
  );
}
