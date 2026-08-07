'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Country, State, City } from 'country-state-city';
import {
  Building2, ShieldCheck, Mail, ArrowRight, ArrowLeft,
  Terminal, Globe, Sparkles, Phone, User, Check, UploadCloud,
  Briefcase, Calendar, CheckCircle2, LayoutDashboard, Database, Clock
} from 'lucide-react';

import { API_BASE_URL, getErpRedirectUrl } from '@/config/api';
import { COUNTRY_CALLING_CODES } from '@/config/country-calling-codes';

const ERP_MODULE_OPTIONS = [
  'CRM & Leads',
  'Projects',
  'Planning',
  'BOQ & Estimation',
  'Procurement',
  'Inventory',
  'Site Execution',
  'Resources',
  'Workforce HR',
  'Attendance & Payroll',
  'Banks & Advances',
  'Finance Ledger',
  'Documents',
  'Reports & Analytics',
  'AI Copilot',
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneDigits = (value: string) => value.replace(/\D/g, '');
const isValidPhone = (value: string) => {
  const digits = phoneDigits(value);
  return digits.length >= 10 && digits.length <= 15;
};
const hasInvalidInviteEmail = (value: string) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .some((item) => !EMAIL_PATTERN.test(item));
const getFullPhone = (phoneCode: string, mobileNumber: string) => `${phoneCode} ${mobileNumber}`.trim();
const OTHER_STATE_CODE = '__OTHER_STATE__';
const OTHER_CITY_VALUE = '__OTHER_CITY__';

const getTimeZoneOffset = (timeZone: string) => {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'shortOffset',
      hour: '2-digit',
    }).formatToParts(new Date());
    return parts.find((part) => part.type === 'timeZoneName')?.value || 'GMT';
  } catch {
    return 'GMT';
  }
};

const getTimeZoneOptions = () => {
  const supportedValuesOf = (Intl as any).supportedValuesOf;
  const zones: string[] = typeof supportedValuesOf === 'function'
    ? supportedValuesOf.call(Intl, 'timeZone')
    : ['Asia/Kolkata', 'Australia/Sydney', 'America/New_York', 'Europe/London', 'Asia/Singapore'];

  return zones.map((zone) => ({
    value: zone,
    label: `(${getTimeZoneOffset(zone)}) ${zone.replace(/_/g, ' ')}`,
  }));
};

export default function OnboardingTrialPage() {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [signedInUser, setSignedInUser] = useState<any | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedUser = window.localStorage.getItem('buildflow_user');
      if (storedUser) {
        try {
          const user = JSON.parse(storedUser);
          setSignedInUser(user);
          if (user.fullName) {
            const nameParts = user.fullName.trim().split(' ');
            setFirstName(nameParts[0] || '');
            setLastName(nameParts.slice(1).join(' ') || '');
          }
          if (user.email) setWorkEmail(user.email);
          if (user.phone) {
            const matchedCountry = COUNTRY_CALLING_CODES.find((item) => user.phone.trim().startsWith(item.phoneCode));
            if (matchedCountry) {
              setPhoneCode(matchedCountry.phoneCode);
              setMobileNumber(user.phone.replace(matchedCountry.phoneCode, '').trim());
            } else {
              setMobileNumber(user.phone.replace(/[^\d\s-]/g, '').trim());
            }
          }
          if (user.companyName) setCompanyName(user.companyName);
        } catch (e) {
          // ignore
        }
      }
    }
  }, []);

  const handleGoToDashboard = () => {
    if (typeof window !== 'undefined') {
      window.location.href = getErpRedirectUrl('/buildco');
    }
  };

  // STEP 1: Personal Info states
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [phoneCode, setPhoneCode] = useState('+91');
  const [mobileNumber, setMobileNumber] = useState('');

  // STEP 2: Company Info states
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('Commercial Contracting');
  const [constructionType, setConstructionType] = useState('Commercial');
  const [companySize, setCompanySize] = useState('11-50 employees');
  const [countryCode, setCountryCode] = useState('IN');
  const [stateCode, setStateCode] = useState('');
  const [country, setCountry] = useState('India');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [manualCity, setManualCity] = useState(false);
  const [address, setAddress] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [website, setWebsite] = useState('');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [currency, setCurrency] = useState('INR (₹)');

  // STEP 3: Business Setup states
  const [activeProjects, setActiveProjects] = useState('3-5 active');
  const [departments, setDepartments] = useState<string[]>(['Projects', 'Procurement', 'Finance Ledger', 'Site Execution']);
  const [inviteEmails, setInviteEmails] = useState('');
  const [language, setLanguage] = useState('English');
  const [workingDays, setWorkingDays] = useState('6 Days (Mon-Sat)');
  const [financialYear, setFinancialYear] = useState('April - March');

  const countryOptions = useMemo(() => Country.getAllCountries(), []);
  const stateOptions = useMemo(() => State.getStatesOfCountry(countryCode), [countryCode]);
  const cityOptions = useMemo(() => {
    if (!countryCode) return [];
    if (stateCode) return City.getCitiesOfState(countryCode, stateCode);
    return City.getCitiesOfCountry(countryCode) || [];
  }, [countryCode, stateCode]);
  const timeZoneOptions = useMemo(() => getTimeZoneOptions(), []);

  const toggleDepartment = (dept: string) => {
    if (departments.includes(dept)) {
      setDepartments(departments.filter(d => d !== dept));
    } else {
      setDepartments([...departments, dept]);
    }
  };

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (currentStep === 1) {
      if (firstName.trim().length < 2 || lastName.trim().length < 2) {
        setSubmitError('Enter a valid first and last name.');
        return;
      }
      if (!EMAIL_PATTERN.test(workEmail.trim().toLowerCase())) {
        setSubmitError('Enter a valid work email address.');
        return;
      }
      if (!isValidPhone(getFullPhone(phoneCode, mobileNumber))) {
        setSubmitError('Enter a valid mobile number with 10 to 15 digits.');
        return;
      }
    }

    if (currentStep === 2) {
      if (companyName.trim().length < 2) {
        setSubmitError('Enter your registered company name.');
        return;
      }
      if (country.trim().length < 2 || state.trim().length < 2 || city.trim().length < 2) {
        setSubmitError('Enter a valid country, state, and city.');
        return;
      }
    }

    if (currentStep === 3) {
      if (departments.length === 0) {
        setSubmitError('Select at least one ERP department.');
        return;
      }
      if (hasInvalidInviteEmail(inviteEmails)) {
        setSubmitError('Enter valid comma separated invite email addresses.');
        return;
      }
    }

    if (currentStep < 4) {
      setCurrentStep((currentStep + 1) as any);
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep((currentStep - 1) as any);
    }
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleLaunchWorkspace = async () => {
    setSubmitError(null);
    const normalizedEmail = workEmail.trim().toLowerCase();
    const normalizedCompany = companyName.trim().replace(/\s+/g, ' ');
    const contactPerson = `${firstName} ${lastName}`.trim().replace(/\s+/g, ' ');
    const phone = getFullPhone(phoneCode, mobileNumber);

    if (!EMAIL_PATTERN.test(normalizedEmail) || !isValidPhone(phone) || normalizedCompany.length < 2 || contactPerson.length < 2) {
      setSubmitError('Complete all account, company, email, and mobile details before launching.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        companyName: normalizedCompany,
        contactPerson,
        email: normalizedEmail,
        phone,
        city: city.trim(),
        state: state.trim(),
        country: country.trim(),
        industry: industry.trim(),
        companySize: companySize.trim(),
        message: `Construction type: ${constructionType}, Active projects: ${activeProjects}, Financial year: ${financialYear}, Working days: ${workingDays}, Timezone: ${timezone}, Currency: ${currency}`,
        interestedModules: departments,
        source: 'Landing Page Onboarding Wizard',
      };

      const res = await fetch(`${API_BASE_URL}/public/enquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok || json.success === false) {
        const duplicateDetails = json.error?.details;
        if (res.status === 409 && duplicateDetails?.redirectTo) {
          const loginUrl = `${duplicateDetails.redirectTo}?email=${encodeURIComponent(duplicateDetails.loginEmail || normalizedEmail)}`;
          setSubmitError(`${json.error?.message || 'This account already exists.'} Redirecting to login...`);
          setTimeout(() => {
            window.location.href = loginUrl;
          }, 1800);
          return;
        }
        throw new Error(json.error?.message || 'Failed to persist enquiry in database');
      }

      setCurrentStep(5);
    } catch (err: any) {
      setSubmitError(err.message || 'Server error while persisting enquiry');
    } finally {
      setIsSubmitting(false);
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
              <Terminal className="h-3 w-3 text-blue-500" /> ENTERPRISE SETUP WIZARD ACTIVE
            </div>
            <h1 className="text-3xl md:text-4xl font-black leading-tight tracking-tight">
              Start Your 14-Day Free Trial
            </h1>
            <p className="text-xs text-slate-400 font-light leading-relaxed">
              Create your company workspace and explore every BuildFlow feature. Configured to setup quantity baseline locks and field compliance checklists automatically.
            </p>
          </div>

          {/* Testimonial Widget */}
          <div className="bg-slate-850 border border-slate-800/85 p-5 rounded-2xl space-y-3 shadow-lg">
            <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <span>SLA UPTIME: 99.9% ASSURED</span>
            </div>
            <p className="text-[11px] text-slate-300 italic font-light">
              "BuildFlow acts as a digital coprocessor for our Sydney high-rise builds, auditing BOQ drifts and materials logs in real time."
            </p>
            <span className="text-[9px] font-bold text-blue-400 uppercase tracking-widest block">
              — Sydney Tower PM Team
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

      {/* RIGHT SIDE PANEL (60% width) */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12 relative overflow-hidden bg-dot-pattern bg-slate-50/50">
        <div className="absolute inset-0 bg-gradient-to-tr from-white/90 via-transparent to-slate-100 pointer-events-none" />
        
        {/* Stepper Wizard Container */}
        {currentStep <= 4 ? (
          <div className="w-full max-w-[620px] bg-white border border-slate-200/80 rounded-3xl p-8 shadow-xl shadow-slate-200/40 relative z-10 space-y-6">
            
            {/* Header */}
            <div className="space-y-1 text-left">
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                Start Your 14-Day Free Trial
              </h2>
              <p className="text-xs text-slate-500 font-light leading-normal">
                Create your company workspace and explore every BuildFlow feature.
              </p>
            </div>

            {/* Stepper Progress Indicator */}
            <div className="flex justify-between items-center py-2.5 border-y border-slate-100">
              {[
                { step: 1, label: 'Account' },
                { step: 2, label: 'Company' },
                { step: 3, label: 'Business' },
                { step: 4, label: 'Finish' }
              ].map((s) => (
                <div key={s.step} className="flex items-center gap-2">
                  <div className={`h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ${
                    currentStep === s.step
                      ? 'bg-blue-600 text-white shadow shadow-blue-500/10'
                      : currentStep > s.step
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-100 text-slate-400'
                  }`}>
                    {currentStep > s.step ? <Check className="h-3 w-3 stroke-[2.5]" /> : s.step}
                  </div>
                  <span className={`text-[10.5px] font-bold hidden sm:inline ${
                    currentStep === s.step ? 'text-slate-800' : 'text-slate-400 font-medium'
                  }`}>
                    {s.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Step Content */}
            <AnimatePresence mode="wait">
              <form onSubmit={handleNextStep} className="space-y-5 text-left">
                {submitError && currentStep < 4 && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-medium">
                    {submitError}
                  </div>
                )}
                
                {/* STEP 1: Account Details */}
                {currentStep === 1 && (
                  <motion.div
                    key="step-1"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="space-y-4"
                  >
                    {signedInUser && (
                      <div className="flex items-center gap-2 p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium">
                        <CheckCircle2 className="h-4 w-4 text-blue-600 shrink-0" />
                        <span>Recognized signed-in profile for <strong>{signedInUser.fullName || signedInUser.email}</strong>. Details pre-filled below.</span>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">First Name</label>
                        <input
                          type="text"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="John"
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 text-xs outline-none bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono"
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Last Name</label>
                        <input
                          type="text"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder="Doe"
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 text-xs outline-none bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Work Email Address</label>
                      <input
                          type="email"
                          value={workEmail}
                          onChange={(e) => setWorkEmail(e.target.value.trimStart())}
                        placeholder="name@company.com"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 text-xs outline-none bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Phone Number</label>
                      <div className="flex gap-2">
                        <select
                          value={phoneCode}
                          onChange={(e) => setPhoneCode(e.target.value)}
                          className="w-[132px] shrink-0 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none font-mono focus:bg-white focus:border-blue-500"
                        >
                          {COUNTRY_CALLING_CODES.map((countryOption) => (
                            <option key={countryOption.code} value={countryOption.phoneCode}>
                              {countryOption.name} ({countryOption.phoneCode})
                            </option>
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
                  </motion.div>
                )}

                {/* STEP 2: Company Information */}
                {currentStep === 2 && (
                  <motion.div
                    key="step-2"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Company Legal Name</label>
                        <input
                          type="text"
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          placeholder="Apex Developers Ltd"
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 text-xs outline-none bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono"
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Industry Segment</label>
                        <select
                          value={industry}
                          onChange={(e) => setIndustry(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:bg-white focus:border-blue-500 transition-all font-mono"
                        >
                          <option>Commercial Contracting</option>
                          <option>Residential Building</option>
                          <option>Civil Infrastructure</option>
                          <option>Subcontracting Specialty</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Construction Type</label>
                        <select
                          value={constructionType}
                          onChange={(e) => setConstructionType(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:bg-white focus:border-blue-500 transition-all font-mono"
                        >
                          <option>Commercial</option>
                          <option>Civil / Heavy Highway</option>
                          <option>Residential / Multi-family</option>
                          <option>Industrial / Mining</option>
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Company Size</label>
                        <select
                          value={companySize}
                          onChange={(e) => setCompanySize(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:bg-white focus:border-blue-500 transition-all font-mono"
                        >
                          <option>1-10 employees</option>
                          <option>11-50 employees</option>
                          <option>51-200 employees</option>
                          <option>200+ employees</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Country</label>
                        <select
                          value={countryCode}
                          onChange={(e) => {
                            const nextCountryCode = e.target.value;
                            const selectedCountry = countryOptions.find((item) => item.isoCode === nextCountryCode);
                            const selectedCallingCode = COUNTRY_CALLING_CODES.find((item) => item.code === nextCountryCode);
                            setCountryCode(nextCountryCode);
                            setCountry(selectedCountry?.name || '');
                            if (selectedCallingCode) setPhoneCode(selectedCallingCode.phoneCode);
                            setStateCode('');
                            setState('');
                            setCity('');
                            setManualCity(false);
                          }}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:bg-white focus:border-blue-500 transition-all font-mono"
                          required
                        >
                          {countryOptions.map((countryOption) => (
                            <option key={countryOption.isoCode} value={countryOption.isoCode}>
                              {countryOption.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">State / Region</label>
                        {stateOptions.length > 0 ? (
                          <select
                            value={stateCode}
                            onChange={(e) => {
                              const nextStateCode = e.target.value;
                              if (nextStateCode === OTHER_STATE_CODE) {
                                setStateCode(OTHER_STATE_CODE);
                                setState('');
                                setCity('');
                                setManualCity(false);
                                return;
                              }
                              const selectedState = stateOptions.find((item) => item.isoCode === nextStateCode);
                              setStateCode(nextStateCode);
                              setState(selectedState?.name || '');
                              setCity('');
                              setManualCity(false);
                            }}
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:bg-white focus:border-blue-500 transition-all font-mono"
                            required
                          >
                            <option value="">Select state</option>
                            {stateOptions.map((stateOption) => (
                              <option key={stateOption.isoCode} value={stateOption.isoCode}>
                                {stateOption.name}
                              </option>
                            ))}
                            <option value={OTHER_STATE_CODE}>Other / Not listed</option>
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={state}
                            onChange={(e) => setState(e.target.value)}
                            placeholder="State / Region"
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 text-xs outline-none bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono"
                            required
                          />
                        )}
                        {stateCode === OTHER_STATE_CODE && (
                          <input
                            type="text"
                            value={state}
                            onChange={(e) => setState(e.target.value)}
                            placeholder="Enter state / region"
                            className="w-full mt-2 px-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 text-xs outline-none bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono"
                            required
                          />
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">City</label>
                        {cityOptions.length > 0 && !manualCity ? (
                          <select
                            value={city}
                            onChange={(e) => {
                              const selectedCityName = e.target.value;
                              if (selectedCityName === OTHER_CITY_VALUE) {
                                setManualCity(true);
                                setCity('');
                                return;
                              }
                              const selectedCity = cityOptions.find((item) => item.name === selectedCityName);
                              setCity(selectedCityName);
                              if (selectedCity?.stateCode && !stateCode) {
                                const selectedState = stateOptions.find((item) => item.isoCode === selectedCity.stateCode);
                                setStateCode(selectedCity.stateCode);
                                setState(selectedState?.name || selectedCity.stateCode);
                              }
                            }}
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:bg-white focus:border-blue-500 transition-all font-mono"
                            required
                          >
                            <option value="">Select city</option>
                            {cityOptions.map((cityOption) => (
                              <option key={`${cityOption.name}-${cityOption.latitude}-${cityOption.longitude}`} value={cityOption.name}>
                                {cityOption.name}
                              </option>
                            ))}
                            <option value={OTHER_CITY_VALUE}>Other / Not listed</option>
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            placeholder="City"
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 text-xs outline-none bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono"
                            required
                          />
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">GST / Tax Number (Optional)</label>
                        <input
                          type="text"
                          value={gstNumber}
                          onChange={(e) => setGstNumber(e.target.value)}
                          placeholder="ABN 42 189..."
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 text-xs outline-none bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Website (Optional)</label>
                        <input
                          type="url"
                          value={website}
                          onChange={(e) => setWebsite(e.target.value)}
                          placeholder="https://company.com"
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 text-xs outline-none bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono"
                        />
                      </div>
                    </div>

                    {/* Timezone & Currency */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Timezone</label>
                        <select
                          value={timezone}
                          onChange={(e) => setTimezone(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:bg-white focus:border-blue-500 transition-all font-mono"
                        >
                          {timeZoneOptions.map((timeZoneOption) => (
                            <option key={timeZoneOption.value} value={timeZoneOption.value}>
                              {timeZoneOption.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Workspace Currency</label>
                        <select
                          value={currency}
                          onChange={(e) => setCurrency(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:bg-white focus:border-blue-500 transition-all font-mono"
                        >
                          <option>INR (₹)</option>
                          <option>AUD ($)</option>
                          <option>USD ($)</option>
                          <option>GBP (£)</option>
                        </select>
                      </div>
                    </div>

                    {/* Drag and Drop Mock Upload */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Upload Company Logo</label>
                      <div className="border border-dashed border-slate-250 hover:border-blue-400 bg-slate-50/50 p-4 rounded-xl text-center space-y-1.5 transition-colors cursor-pointer">
                        <UploadCloud className="h-6 w-6 text-slate-400 mx-auto" />
                        <span className="text-[10px] font-bold text-slate-600 block">Drag your logo here, or select a file</span>
                        <span className="text-[9px] text-slate-400 block font-mono">PNG, JPG up to 2MB</span>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* STEP 3: Business Setup details */}
                {currentStep === 3 && (
                  <motion.div
                    key="step-3"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Expected Active Projects</label>
                        <select
                          value={activeProjects}
                          onChange={(e) => setActiveProjects(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:bg-white focus:border-blue-500 transition-all font-mono"
                        >
                          <option>1-2 active projects</option>
                          <option>3-5 active projects</option>
                          <option>6-15 active projects</option>
                          <option>15+ active projects</option>
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Financial Year Calendar</label>
                        <select
                          value={financialYear}
                          onChange={(e) => setFinancialYear(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:bg-white focus:border-blue-500 transition-all font-mono"
                        >
                          <option>April - March</option>
                          <option>January - December</option>
                          <option>July - June</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Default Language</label>
                        <select
                          value={language}
                          onChange={(e) => setLanguage(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:bg-white focus:border-blue-500 transition-all font-mono"
                        >
                          <option>English</option>
                          <option>Spanish</option>
                          <option>German</option>
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Working Days / Week</label>
                        <select
                          value={workingDays}
                          onChange={(e) => setWorkingDays(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:bg-white focus:border-blue-500 transition-all font-mono"
                        >
                          <option>5 Days (Mon-Fri)</option>
                          <option>6 Days (Mon-Sat)</option>
                          <option>7 Days (Full Roster)</option>
                        </select>
                      </div>
                    </div>

                    {/* Departments checklist tags */}
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Active ERP Departments</label>
                      <div className="flex flex-wrap gap-2">
                        {ERP_MODULE_OPTIONS.map((d) => {
                          const hasDept = departments.includes(d);
                          return (
                            <button
                              type="button"
                              key={d}
                              onClick={() => toggleDepartment(d)}
                              className={`px-3 py-1.5 text-xs font-medium rounded-xl border transition-all cursor-pointer ${
                                hasDept 
                                  ? 'bg-blue-50 border-blue-300 text-blue-700 font-bold' 
                                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100/50'
                              }`}
                            >
                              {d}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Team invites */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">Invite Team Members (Optional)</label>
                      <textarea
                        value={inviteEmails}
                        onChange={(e) => setInviteEmails(e.target.value)}
                        placeholder="pm-leads@company.com, head-finance@company.com (comma separated)"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 text-xs outline-none bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono h-16 resize-none"
                      />
                    </div>
                  </motion.div>
                )}

                {/* STEP 4: Subscription Preview */}
                {currentStep === 4 && (
                  <motion.div
                    key="step-4"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="space-y-4 text-left"
                  >
                    <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl space-y-4">
                      
                      <div className="flex justify-between items-center border-b border-slate-200 pb-3">
                        <div>
                          <span className="text-[9px] font-bold text-blue-600 uppercase tracking-widest block">Selected Plan</span>
                          <h4 className="font-bold text-slate-900">BuildFlow Free Trial</h4>
                        </div>
                        <div className="text-right">
                          <span className="text-[9px] font-bold text-slate-450 uppercase tracking-widest block">Duration</span>
                          <h4 className="font-bold font-mono text-slate-900">14 Days</h4>
                        </div>
                      </div>

                      <div className="space-y-1 text-xs">
                        <span className="text-[9px] font-bold text-slate-450 uppercase tracking-widest block mb-2">Included Modules</span>
                        <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-650 font-medium">
                          <div className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                            <span>Unlimited Active Projects</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                            <span>Procurement & RFQs Ledger</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                            <span>Inventory & Warehouse logs</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                            <span>Daily Site execution diary</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                            <span>GPS geofence labor Roster</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                            <span>Finance Ledger & Profit margins</span>
                          </div>
                        </div>
                      </div>

                    </div>
                  </motion.div>
                )}

                {/* Back / Next buttons */}
                <div className="flex gap-4 pt-4 border-t border-slate-100">
                  {currentStep > 1 && (
                    <button
                      type="button"
                      onClick={handlePrevStep}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" /> Back
                    </button>
                  )}

                  {currentStep < 4 ? (
                    <button
                      type="submit"
                      className="flex-1 btn-premium py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md shadow-blue-500/10 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      Continue Setup <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <>
                      {submitError && (
                        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-medium w-full">
                          {submitError}
                        </div>
                      )}
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={handleLaunchWorkspace}
                        className="flex-1 btn-premium py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-emerald-500/10 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        {isSubmitting ? (
                          <span>Saving to Database...</span>
                        ) : (
                          <>
                            <span>Launch My Workspace</span>
                            <Sparkles className="h-4 w-4 text-white/90 animate-pulse" />
                          </>
                        )}
                      </button>
                    </>
                  )}
                </div>

              </form>
            </AnimatePresence>
          </div>
        ) : (
          
          /* STEP 5: Account Under Review / Waiting for Approval screen */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-[620px] bg-slate-950 border border-slate-850 rounded-3xl p-8 shadow-2xl shadow-black/50 relative z-10 text-center text-white space-y-6"
          >
            {/* Header Icon */}
            <div className="w-16 h-16 rounded-2xl bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center mx-auto shadow-lg shadow-blue-500/5">
              <Clock className="h-8 w-8 text-blue-400 animate-pulse" />
            </div>

            {/* Main Message */}
            <div className="space-y-3">
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                Enquiry Submitted Successfully!
              </h2>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold">
                <span className="h-2 w-2 rounded-full bg-amber-400 animate-ping" />
                <span>Account Under Review</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 font-normal leading-relaxed max-w-md mx-auto">
                Your enquiry for <span className="text-blue-400 font-bold">{companyName || 'your company'}</span> has been saved in our system. Your account is currently under review by our Super Admin team.
              </p>
              <p className="text-xs text-slate-400 max-w-md mx-auto bg-slate-900 border border-slate-800 p-3.5 rounded-xl text-left space-y-1">
                <span className="font-semibold text-slate-200 block mb-1">What happens next?</span>
                • You will receive an email after approval with your ERP login credentials.<br />
                • Once approved, you can log in to your provisioned ERP workspace.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto">
              <Link
                href="/"
                className="w-full sm:w-1/2 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer border border-slate-700"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to Home</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setIsSubmitted(false);
                  setCurrentStep(1);
                  setCompanyName('');
                  setFirstName('');
                  setLastName('');
                  setWorkEmail('');
                  setPhoneCode('+91');
                  setMobileNumber('');
                  setCountryCode('IN');
                  setStateCode('');
                  setCountry('India');
                  setState('');
                  setCity('');
                  setManualCity(false);
                  setTimezone('Asia/Kolkata');
                  setSubmitError(null);
                }}
                className="w-full sm:w-1/2 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-md shadow-blue-500/20"
              >
                <span>Submit Another</span>
                <Sparkles className="h-4 w-4" />
              </button>
            </div>

          </motion.div>
        )}

      </div>

    </div>
  );
}
