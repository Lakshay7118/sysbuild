'use client';

import React, { useState } from 'react';
import {
  Building2,
  User,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Users,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  ShieldCheck,
  Zap,
  Sparkles,
  Clock,
  ArrowLeft,
} from 'lucide-react';
import Link from 'next/link';

const AVAILABLE_MODULES = [
  { id: 'crm', label: 'CRM & Lead Management' },
  { id: 'sales', label: 'Sales Orders & Billing' },
  { id: 'projects', label: 'Project Management & BOQ' },
  { id: 'hr', label: 'HR, Attendance & Payroll' },
  { id: 'finance', label: 'Finance & Accounts' },
  { id: 'inventory', label: 'Inventory & Warehousing' },
  { id: 'procurement', label: 'Procurement & Vendor POs' },
  { id: 'site_ops', label: 'Site Operations & Field Logs' },
  { id: 'planning', label: 'Gantt Chart & Project Schedules' },
  { id: 'documents', label: 'Document Vault & Approvals' },
];

import { API_BASE_URL } from '@/config/api';

export default function FreeTrialPage() {
  const [formData, setFormData] = useState({
    companyName: '',
    contactPerson: '',
    email: '',
    phone: '',
    city: '',
    state: '',
    country: 'India',
    industry: 'Commercial Construction',
    companySize: '11-50',
    message: '',
    interestedModules: ['projects', 'site_ops', 'procurement'] as string[],
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const toggleModule = (id: string) => {
    setFormData((prev) => {
      const exists = prev.interestedModules.includes(id);
      return {
        ...prev,
        interestedModules: exists
          ? prev.interestedModules.filter((m) => m !== id)
          : [...prev.interestedModules, id],
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.companyName.trim()) {
      setError('Company Name is required.');
      return;
    }
    if (!formData.contactPerson.trim()) {
      setError('Contact Person is required.');
      return;
    }
    if (!formData.email.trim() || !formData.email.includes('@')) {
      setError('A valid email address is required.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/public/enquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          source: 'Landing Page Free Trial Form',
        }),
      });

      const json = await res.json();

      if (!res.ok || json.success === false) {
        throw new Error(json.error?.message || 'Failed to submit enquiry');
      }

      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || 'Something went wrong while submitting. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-blue-500 selection:text-white">
      {/* Header / Navbar */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-white shadow-lg shadow-blue-500/20">
              BF
            </div>
            <span className="font-extrabold text-lg tracking-tight text-white">
              BuildFlow <span className="text-blue-500 font-medium text-xs ml-1 uppercase">ERP</span>
            </span>
          </Link>

          <div className="flex items-center gap-4">
            <Link
              href="/admin"
              className="text-xs font-semibold text-slate-300 hover:text-white transition-colors"
            >
              Super Admin Portal
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left Column: Value Prop */}
        <div className="lg:col-span-5 space-y-8 pt-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5" />
            <span>14-Day Free Enterprise Trial</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-black text-white leading-tight">
            Transform Your Construction Operations with <span className="text-blue-500">BuildFlow ERP</span>
          </h1>

          <p className="text-slate-400 text-sm leading-relaxed">
            Get instant access to a multi-tenant, production-ready construction ERP. Track BOQ items, site logs, procurement POs, inventory, attendance, and project finances in real-time.
          </p>

          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-200">100% Persistent Data Guarantee</h4>
                <p className="text-xs text-slate-400">All submissions are directly saved into PostgreSQL database. Data is never lost.</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-200">Instant Tenant Provisioning</h4>
                <p className="text-xs text-slate-400">Super Admin reviews your enquiry and provisions your isolated company workspace.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Free Trial Form */}
        <div className="lg:col-span-7 bg-slate-900/80 border border-slate-800 rounded-2xl p-8 shadow-2xl backdrop-blur-xl relative">
          {submitted ? (
            <div className="py-12 text-center space-y-6">
              <div className="h-16 w-16 bg-blue-500/15 border border-blue-500/30 text-blue-400 rounded-full flex items-center justify-center mx-auto animate-pulse">
                <Clock className="h-8 w-8 text-blue-400" />
              </div>
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold">
                  <span className="h-2 w-2 rounded-full bg-amber-400 animate-ping" />
                  <span>Account Under Review</span>
                </div>
                <h2 className="text-2xl font-bold text-white">Your Enquiry Has Been Submitted Successfully!</h2>
                <p className="text-sm text-slate-400 max-w-md mx-auto">
                  Thank you, <span className="text-slate-200 font-semibold">{formData.contactPerson}</span>. Your registration for <span className="text-blue-400 font-semibold">{formData.companyName}</span> is currently being reviewed by our Super Admin onboarding team.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 max-w-md mx-auto text-left space-y-2">
                <div className="font-semibold text-slate-200 border-b border-slate-800 pb-1.5 mb-1.5">What happens next?</div>
                <div>• Super Admin verifies company registration & provisioning details.</div>
                <div>• You will receive an official approval email with your ERP credentials.</div>
                <div>• Login access to ERP will be activated upon approval.</div>
              </div>

              <div className="pt-2 flex items-center justify-center gap-3">
                <Link
                  href="/"
                  className="px-5 py-2.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition-colors border border-slate-700 flex items-center gap-1.5"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to Home</span>
                </Link>

                <button
                  onClick={() => {
                    setSubmitted(false);
                    setFormData({
                      companyName: '',
                      contactPerson: '',
                      email: '',
                      phone: '',
                      city: '',
                      state: '',
                      country: 'India',
                      industry: 'Commercial Construction',
                      companySize: '11-50',
                      message: '',
                      interestedModules: ['projects', 'site_ops', 'procurement'],
                    });
                  }}
                  className="px-5 py-2.5 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-colors inline-flex items-center gap-1.5 shadow-md shadow-blue-500/20"
                >
                  <span>Submit Another Enquiry</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <h3 className="text-xl font-bold text-white">Request Free Enterprise Access</h3>
                <p className="text-xs text-slate-400 mt-1">Fill out company details to submit enquiry directly to database.</p>
              </div>

              {error && (
                <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-xs flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Form Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Company Name <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <Building2 className="h-4 w-4 absolute left-3 top-3 text-slate-500" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Skyline Builders Pvt Ltd"
                      value={formData.companyName}
                      onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Contact Person <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <User className="h-4 w-4 absolute left-3 top-3 text-slate-500" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Vikram Sharma"
                      value={formData.contactPerson}
                      onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Business Email <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 absolute left-3 top-3 text-slate-500" />
                    <input
                      type="email"
                      required
                      placeholder="vikram@skylinebuilders.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Phone Number</label>
                  <div className="relative">
                    <Phone className="h-4 w-4 absolute left-3 top-3 text-slate-500" />
                    <input
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">City</label>
                  <div className="relative">
                    <MapPin className="h-4 w-4 absolute left-3 top-3 text-slate-500" />
                    <input
                      type="text"
                      placeholder="e.g. Mumbai"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">State</label>
                  <input
                    type="text"
                    placeholder="e.g. Maharashtra"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Industry Segment</label>
                  <div className="relative">
                    <Briefcase className="h-4 w-4 absolute left-3 top-3 text-slate-500" />
                    <select
                      value={formData.industry}
                      onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
                    >
                      <option value="Commercial Construction">Commercial Construction</option>
                      <option value="Residential Infra">Residential Infra</option>
                      <option value="Roads & Bridges">Roads & Bridges</option>
                      <option value="Industrial Contracting">Industrial Contracting</option>
                      <option value="Subcontractor / MEP">Subcontractor / MEP</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Company Size</label>
                  <div className="relative">
                    <Users className="h-4 w-4 absolute left-3 top-3 text-slate-500" />
                    <select
                      value={formData.companySize}
                      onChange={(e) => setFormData({ ...formData, companySize: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
                    >
                      <option value="1-10">1-10 employees</option>
                      <option value="11-50">11-50 employees</option>
                      <option value="51-200">51-200 employees</option>
                      <option value="201-500">201-500 employees</option>
                      <option value="500+">500+ employees</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Interested Modules */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Interested Modules
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {AVAILABLE_MODULES.map((mod) => {
                    const active = formData.interestedModules.includes(mod.id);
                    return (
                      <button
                        type="button"
                        key={mod.id}
                        onClick={() => toggleModule(mod.id)}
                        className={`px-3 py-2 rounded-lg text-left text-xs transition-all border ${
                          active
                            ? 'bg-blue-600/15 border-blue-500/40 text-blue-400 font-semibold'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        {mod.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Message */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Project Remarks / Message
                </label>
                <div className="relative">
                  <MessageSquare className="h-4 w-4 absolute left-3 top-3 text-slate-500" />
                  <textarea
                    rows={3}
                    placeholder="Describe your current construction projects or custom requirements..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-extrabold rounded-xl transition-all shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving to PostgreSQL...</span>
                  </>
                ) : (
                  <>
                    <span>Submit Free Trial Request</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-6 text-center text-xs text-slate-500">
        BuildFlow ERP &copy; {new Date().getFullYear()} — Production Multi-Tenant Construction Platform.
      </footer>
    </div>
  );
}
