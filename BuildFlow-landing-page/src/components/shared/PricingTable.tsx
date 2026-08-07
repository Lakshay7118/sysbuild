'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Shield, Award, Zap, Sparkles, CreditCard, Lock, CheckCircle2, X, ArrowRight, FileText } from 'lucide-react';
import Link from 'next/link';
import { API_BASE_URL } from '@/config/api';

const DYNAMIC_COMPARISON_ROWS = [
  { key: 'CRM', name: 'CRM & Leads' },
  { key: 'Projects', name: 'Projects & Tasks' },
  { key: 'Procurement', name: 'Procurement & RFQs' },
  { key: 'Inventory', name: 'Inventory & Warehouse' },
  { key: 'HR', name: 'HR & Workforce' },
  { key: 'Finance', name: 'Finance & Invoices' },
  { key: 'Site Operations', name: 'Site Operations' },
  { key: 'Planning', name: 'Planning & Scheduling' },
  { key: 'Documents', name: 'Documents & Storage' },
  { key: 'AI Assistant', name: 'AI Coprocessor & Assistant' },
  { key: '_maxUsers', name: 'User Accounts' },
  { key: '_maxStorageGb', name: 'Storage Capacity' },
  { key: '_trialDays', name: 'Trial Period' },
  { key: '_supportLevel', name: 'Support Tier' },
];

function getRazorpayFailureMessage(description?: string) {
  const message = description || 'Unknown error';
  if (message.toLowerCase().includes('international cards are not supported')) {
    return `${message} Use Razorpay Indian test card 4100 2800 0000 1007, any future expiry, and any CVV.`;
  }
  return message;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneDigits = (value: string) => value.replace(/\D/g, '');
const isValidPhone = (value: string) => {
  const digits = phoneDigits(value);
  return digits.length >= 10 && digits.length <= 15;
};

export default function PricingTable() {
  const [dbPlans, setDbPlans] = useState<any[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<{ id: string; name: string; amount: number } | null>(null);
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentSuccessData, setPaymentSuccessData] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    fetch(`${API_BASE_URL}/public/subscriptions/plans`)
      .then(res => res.json())
      .then(json => {
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          setDbPlans(json.data);
        }
      })
      .catch(() => {});
  }, []);

  const handleOpenSubscribe = (planId: string, planName: string, amount: number) => {
    setSelectedPlan({ id: planId, name: planName, amount });
    setError(null);
    setPaymentSuccessData(null);
  };

  const loadRazorpayScript = (): Promise<boolean> =>
    new Promise((resolve) => {
      if (document.getElementById('razorpay-checkout-js')) return resolve(true);
      const script = document.createElement('script');
      script.id = 'razorpay-checkout-js';
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handleStartPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;
    setError(null);

    const normalizedFullName = fullName.trim().replace(/\s+/g, ' ');
    const normalizedCompanyName = companyName.trim().replace(/\s+/g, ' ');
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = phone.trim();

    if (normalizedFullName.length < 2) {
      setError('Enter a valid full name.');
      return;
    }
    if (normalizedCompanyName.length < 2) {
      setError('Enter your registered company name.');
      return;
    }
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setError('Enter a valid work email address.');
      return;
    }
    if (!isValidPhone(normalizedPhone)) {
      setError('Enter a valid mobile number with 10 to 15 digits.');
      return;
    }

    setIsProcessing(true);

    try {
      // 1. Create real Razorpay Order via backend
      const orderRes = await fetch(`${API_BASE_URL}/public/subscriptions/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: normalizedFullName,
          companyName: normalizedCompanyName,
          email: normalizedEmail,
          phone: normalizedPhone,
          planId: selectedPlan.id,
          planName: selectedPlan.name,
          amount: selectedPlan.amount,
        }),
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok || !orderData.success) {
        const duplicateDetails = orderData.error?.details;
        if (orderRes.status === 409 && duplicateDetails?.redirectTo) {
          const loginUrl = `${duplicateDetails.redirectTo}?email=${encodeURIComponent(duplicateDetails.loginEmail || normalizedEmail)}`;
          setError(`${orderData.error?.message || 'This account already exists.'} Redirecting to login...`);
          setIsProcessing(false);
          setTimeout(() => {
            window.location.href = loginUrl;
          }, 1800);
          return;
        }
        throw new Error(orderData.error?.message || 'Failed to initialize payment order');
      }

      const { orderId, keyId, idempotencyKey, amount: orderAmount, currency } = orderData.data;

      // 2. Load Razorpay checkout.js script
      const loaded = await loadRazorpayScript();
      if (!loaded) throw new Error('Razorpay checkout script failed to load. Check your internet connection.');

      setIsProcessing(false);

      // 3. Open real Razorpay checkout popup
      await new Promise<void>((resolve, reject) => {
        const options = {
          key: keyId,
          amount: orderAmount * 100, // paise
          currency: currency || 'INR',
          name: 'BuildFlow ERP',
          description: selectedPlan.name,
          order_id: orderId,
          prefill: {
            name: normalizedFullName,
            email: normalizedEmail,
            contact: normalizedPhone,
          },
          notes: {
            companyName: normalizedCompanyName,
            planId: selectedPlan.id,
          },
          theme: { color: '#2563eb' },
          modal: {
            ondismiss: () => reject(new Error('Payment cancelled by user.')),
          },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            try {
              setIsProcessing(true);
              // 4. Verify real payment signature & auto-provision ERP on backend
              const verifyRes = await fetch(`${API_BASE_URL}/public/subscriptions/verify-payment`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                  idempotencyKey,
                }),
              });

              const verifyData = await verifyRes.json();
              if (!verifyRes.ok || !verifyData.success) {
                throw new Error(verifyData.error?.message || 'Payment verification failed');
              }

              setIsProcessing(false);
              setPaymentSuccessData(verifyData.data);
              resolve();
            } catch (err: any) {
              setIsProcessing(false);
              setError(err.message || 'Payment verification failed. Please contact support.');
              reject(err);
            }
          },
        };

        const rzp = new (window as any).Razorpay(options);
        rzp.on('payment.failed', (resp: any) => {
          const failureMessage = getRazorpayFailureMessage(resp.error?.description);
          setError(`Payment failed: ${failureMessage} Please try again.`);
          reject(new Error(failureMessage));
        });
        rzp.open();
      });
    } catch (err: any) {
      setIsProcessing(false);
      if (err.message !== 'Payment cancelled by user.') {
        setError(err.message || 'Payment processing failed. Please try again.');
      }
    }
  };


  return (
    <section id="pricing" className="relative overflow-hidden border-b border-slate-200 bg-slate-50/50 py-16 bg-dot-pattern sm:py-24">
      <div className="absolute inset-0 bg-gradient-to-b from-white/80 via-transparent to-slate-50/80 pointer-events-none" />
      
      <div className="relative z-10 mx-auto max-w-7xl space-y-16 px-4 sm:px-6 sm:space-y-24 md:px-12">
        
        {/* Header Section */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-tight">
            Simple Pricing for Every Construction Business
          </h2>
          <p className="text-sm sm:text-base text-slate-500 font-light leading-relaxed">
            Start free, scale with your projects, and upgrade only when your business grows.
          </p>
        </div>

        {/* 4 Premium Cards Grid (Dynamic from Database) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch pt-8">
          {(dbPlans.length > 0 ? dbPlans : [
            {
              id: 'free',
              name: 'Free Trial',
              slug: 'free',
              description: 'Perfect for exploring BuildFlow before choosing a subscription.',
              monthlyPrice: 0,
              trialDays: 14,
              includedModules: ['Full ERP access', 'Up to 5 users', 'Sample project', 'Dashboard access', 'CRM & Procurement', 'Inventory & Finance', 'Reports & Email Support'],
            },
            {
              id: 'starter',
              name: 'Starter',
              slug: 'starter',
              description: 'Perfect for small contractors and startups.',
              monthlyPrice: 9999,
              includedModules: ['Everything in Trial', 'Unlimited Projects', '20 Users Included', 'Procurement & Inventory', 'Finance & Roster HR', 'Reports & Mobile Ready'],
            },
            {
              id: 'professional',
              name: 'Professional',
              slug: 'professional',
              description: 'Our signature tier for mid-size building firms.',
              monthlyPrice: 24999,
              isPopular: true,
              includedModules: ['Everything in Starter', 'Unlimited User Licenses', 'Multiple Branches Support', 'Advanced Reports & BI', 'Approval Workflows & Audits', 'Vendor & Customer Portals', 'Priority 24/7 SLA Support'],
            },
            {
              id: 'enterprise',
              name: 'Enterprise',
              slug: 'enterprise',
              description: 'For large construction companies and organizations.',
              monthlyPrice: 49999,
              includedModules: ['Everything in Professional', 'Unlimited Companies & entities', 'Dedicated Account Manager', 'Custom Integrations & APIs', 'SSO (SAML) & Enterprise Security', 'Custom SLAs & White-Labeling', 'Future AI Integration'],
            },
          ]).map((plan: any) => {
            const isPopular = !!plan.isPopular;
            const isFree = plan.monthlyPrice === 0 || plan.slug === 'free';
            const isEnterprise = plan.slug === 'enterprise';
            const modules: string[] = Array.isArray(plan.includedModules)
              ? plan.includedModules
              : typeof plan.includedModules === 'string'
              ? JSON.parse(plan.includedModules || '[]')
              : [];

            return (
              <motion.div
                key={plan.id || plan.slug}
                whileHover={{ y: -5 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                className={`bg-white rounded-[22px] p-6 flex flex-col justify-between relative ${
                  isPopular
                    ? 'border-2 border-blue-500 shadow-lg shadow-blue-500/5'
                    : 'border border-slate-200/80 shadow-sm shadow-slate-100'
                }`}
              >
                {isPopular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-blue-600 text-white font-bold text-[10px] tracking-wider uppercase px-4 py-1 rounded-full shadow-md">
                    Most Popular
                  </div>
                )}

                <div className="space-y-6 pt-1">
                  <div className="flex justify-between items-center">
                    <span className={`text-[10px] font-bold uppercase tracking-widest ${isPopular ? 'text-blue-600' : 'text-slate-400'}`}>
                      {plan.name}
                    </span>
                    {plan.trialDays > 0 && (
                      <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100/50 uppercase tracking-wide">
                        {plan.trialDays} Days
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 text-left">
                    {isFree ? (
                      <h4 className="text-3xl font-black text-slate-900 font-mono">Free</h4>
                    ) : isEnterprise ? (
                      <>
                        <h4 className="text-xl sm:text-2xl font-black text-slate-900">Custom</h4>
                        <p className="text-xl font-bold text-blue-600 font-mono">Contact Sales</p>
                      </>
                    ) : (
                      <>
                        <h4 className="text-xl sm:text-2xl font-black text-slate-900">Starting from</h4>
                        <p className="text-xl font-bold text-blue-600 font-mono">
                          ₹{Number(plan.monthlyPrice).toLocaleString('en-IN')}<span className="text-xs text-slate-500 font-light">/month</span>
                        </p>
                      </>
                    )}
                    <p className="text-xs text-slate-500 font-light leading-normal">
                      {plan.description}
                    </p>
                  </div>

                  <hr className="border-slate-100" />

                  <ul className="space-y-2.5 text-xs text-left text-slate-600">
                    {modules.map((mod: string, idx: number) => (
                      <li key={idx} className="flex items-center gap-2 font-medium">
                        <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" />
                        <span>{mod}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-8">
                  {isFree ? (
                    <div className="space-y-3">
                      <Link href="/signup?plan=free-trial" className="w-full text-center block py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors">
                        Start Free Trial
                      </Link>
                      <p className="text-[10px] text-slate-400 text-center font-medium">No Credit Card Required</p>
                    </div>
                  ) : isEnterprise ? (
                    <Link href="/contact" className="w-full text-center block py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors">
                      Contact Sales
                    </Link>
                  ) : (
                    <button
                      onClick={() => handleOpenSubscribe(plan.slug || plan.id, plan.name, Number(plan.monthlyPrice))}
                      className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs transition-colors cursor-pointer ${
                        isPopular
                          ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/10'
                          : 'border border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      Choose {plan.name}
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Dynamic Enterprise Comparison Table */}
        <div className="pt-16 text-left space-y-6">
          <h3 className="text-xl font-bold text-slate-900 tracking-tight">Compare Plans & Modules</h3>
          <div className="overflow-x-auto border border-slate-200/60 rounded-2xl bg-white shadow-sm shadow-slate-100/50">
            <table className="w-full text-left border-collapse text-xs font-medium">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/60 text-slate-500 font-bold font-mono text-[10px] tracking-wider">
                  <th className="p-4 sm:p-5 w-[30%]">Modules & Parameters</th>
                  {(dbPlans.length > 0 ? dbPlans : [
                    { name: 'Trial', slug: 'free', maxUsers: 5, maxStorageGb: 10, trialDays: 14, supportLevel: 'EMAIL', includedModules: ['CRM', 'Projects', 'Finance', 'Procurement', 'Inventory'] },
                    { name: 'Starter', slug: 'starter', maxUsers: 20, maxStorageGb: 50, trialDays: 0, supportLevel: 'EMAIL', includedModules: ['CRM', 'Projects', 'Finance', 'HR', 'Inventory', 'Procurement', 'Site Operations'] },
                    { name: 'Professional', slug: 'professional', maxUsers: 100, maxStorageGb: 200, trialDays: 0, supportLevel: 'PRIORITY', includedModules: ['CRM', 'Projects', 'Finance', 'HR', 'Inventory', 'Procurement', 'Site Operations', 'Planning', 'Documents'] },
                    { name: 'Enterprise', slug: 'enterprise', maxUsers: 999, maxStorageGb: 1000, trialDays: 0, supportLevel: 'DEDICATED', includedModules: ['CRM', 'Projects', 'Finance', 'HR', 'Inventory', 'Procurement', 'Site Operations', 'Planning', 'Documents', 'AI Assistant'] },
                  ]).map((plan: any) => (
                    <th key={plan.id || plan.slug} className="p-4 sm:p-5 text-center">
                      {plan.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {DYNAMIC_COMPARISON_ROWS.map((row) => (
                  <tr key={row.key} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 font-semibold text-slate-800">{row.name}</td>
                    {(dbPlans.length > 0 ? dbPlans : [
                      { name: 'Trial', slug: 'free', maxUsers: 5, maxStorageGb: 10, trialDays: 14, supportLevel: 'EMAIL', includedModules: ['CRM', 'Projects', 'Finance', 'Procurement', 'Inventory'] },
                      { name: 'Starter', slug: 'starter', maxUsers: 20, maxStorageGb: 50, trialDays: 0, supportLevel: 'EMAIL', includedModules: ['CRM', 'Projects', 'Finance', 'HR', 'Inventory', 'Procurement', 'Site Operations'] },
                      { name: 'Professional', slug: 'professional', maxUsers: 100, maxStorageGb: 200, trialDays: 0, supportLevel: 'PRIORITY', includedModules: ['CRM', 'Projects', 'Finance', 'HR', 'Inventory', 'Procurement', 'Site Operations', 'Planning', 'Documents'] },
                      { name: 'Enterprise', slug: 'enterprise', maxUsers: 999, maxStorageGb: 1000, trialDays: 0, supportLevel: 'DEDICATED', includedModules: ['CRM', 'Projects', 'Finance', 'HR', 'Inventory', 'Procurement', 'Site Operations', 'Planning', 'Documents', 'AI Assistant'] },
                    ]).map((plan: any) => {
                      let content: React.ReactNode = null;

                      if (row.key === '_maxUsers') {
                        const u = Number(plan.maxUsers || 0);
                        content = <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-bold">{u >= 999 ? 'Unlimited' : `${u} Users`}</span>;
                      } else if (row.key === '_maxStorageGb') {
                        const s = Number(plan.maxStorageGb || 0);
                        content = <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-bold">{s >= 1000 ? '1 TB' : `${s} GB`}</span>;
                      } else if (row.key === '_trialDays') {
                        const t = Number(plan.trialDays || 0);
                        content = t > 0 ? (
                          <span className="bg-blue-50 text-blue-600 border border-blue-100 px-2 py-0.5 rounded text-[10px] font-bold">{t} Days</span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        );
                      } else if (row.key === '_supportLevel') {
                        const level = (plan.supportLevel || 'EMAIL').toUpperCase();
                        content = <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px] uppercase font-semibold">{level}</span>;
                      } else {
                        const mods: string[] = Array.isArray(plan.includedModules)
                          ? plan.includedModules
                          : typeof plan.includedModules === 'string'
                          ? JSON.parse(plan.includedModules || '[]')
                          : [];

                        const hasModule = mods.some((m: string) => {
                          const mLower = m.toLowerCase();
                          const kLower = row.key.toLowerCase();
                          return mLower === kLower || mLower.includes(kLower) || (row.key === 'CRM' && mLower.includes('crm')) || (row.key === 'HR' && mLower.includes('hr'));
                        }) || plan.slug === 'enterprise' || mods.includes('Full ERP access');

                        content = hasModule ? (
                          <Check className="h-4.5 w-4.5 text-blue-600 mx-auto" />
                        ) : (
                          <span className="text-slate-300">—</span>
                        );
                      }

                      return (
                        <td key={plan.id || plan.slug} className="p-4 text-center">
                          {content}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* RAZORPAY SUBSCRIPTION CHECKOUT MODAL */}
      <AnimatePresence>
        {selectedPlan && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg p-6 sm:p-8 shadow-2xl space-y-6 text-left relative overflow-hidden"
            >
              <button
                onClick={() => { setSelectedPlan(null); setPaymentSuccessData(null); }}
                className="absolute right-5 top-5 text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>

              {paymentSuccessData ? (
                /* SUCCESS ACTIVATED SCREEN */
                <div className="space-y-6 py-2 text-center">
                  <div className="h-16 w-16 bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-2xl flex items-center justify-center mx-auto shadow-md shadow-emerald-500/10">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-2xl font-black text-slate-900 tracking-tight">Payment Verified & ERP Activated!</h3>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      Thank you! Your direct paid subscription for <strong>{paymentSuccessData.companyName}</strong> is active. We emailed your Tax Invoice and ERP login credentials.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-left space-y-2 text-xs">
                    <div className="flex justify-between border-b border-slate-200/60 pb-2">
                      <span className="text-slate-500">Tax Invoice Number</span>
                      <span className="font-mono font-bold text-slate-800">#{paymentSuccessData.invoiceNumber}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200/60 pb-2">
                      <span className="text-slate-500">Admin Email</span>
                      <span className="font-mono font-bold text-slate-800">{paymentSuccessData.adminEmail}</span>
                    </div>
                    <div className="flex justify-between pb-1">
                      <span className="text-slate-500">Auto Password</span>
                      <span className="font-mono font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">{paymentSuccessData.adminPassword}</span>
                    </div>
                  </div>

                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 text-left flex items-center gap-2.5">
                    <FileText className="h-5 w-5 text-blue-600 shrink-0" />
                    <span>Official PDF Tax Invoice attached to email <strong className="font-mono">{paymentSuccessData.adminEmail}</strong>.</span>
                  </div>

                  <a
                    href={paymentSuccessData.workspaceUrl}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <span>Launch ERP Admin Workspace</span>
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </div>
              ) : (
                /* CHECKOUT FORM */
                <form onSubmit={handleStartPayment} className="space-y-5">
                  <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                    <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center">
                      <CreditCard className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-900">Subscribe to {selectedPlan.name}</h3>
                      <p className="text-xs text-slate-500">Direct ERP Tenant Auto-Provisioning via Razorpay</p>
                    </div>
                  </div>

                  {error && (
                    <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-medium">
                      {error}
                    </div>
                  )}

                  {/* Summary Banner */}
                  <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl flex justify-between items-center text-xs">
                    <div>
                      <span className="font-bold text-slate-800 block">{selectedPlan.name}</span>
                      <span className="text-[10px] text-slate-400">Includes Tax Invoice & Instant Workspace</span>
                    </div>
                    <span className="text-base font-black text-blue-600 font-mono">₹{selectedPlan.amount.toLocaleString('en-IN')}</span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Ananya Sharma"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 outline-none text-xs bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block mb-1">Company Name</label>
                      <input
                        type="text"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="e.g. Apex Infra Tech"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 outline-none text-xs bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block mb-1">Work Email</label>
                        <input
                          type="email"
                          required
                        value={email}
                        onChange={(e) => setEmail(e.target.value.trimStart())}
                          placeholder="name@company.com"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 outline-none text-xs bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block mb-1">Mobile Phone</label>
                        <input
                          type="text"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value.replace(/[^\d\s()+-]/g, ''))}
                          placeholder="+91 9876543210"
                          minLength={10}
                          maxLength={20}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 outline-none text-xs bg-slate-50 focus:bg-white text-slate-800 transition-all font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 space-y-3">
                    <button
                      type="submit"
                      disabled={isProcessing}
                      className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                    >
                      {isProcessing ? (
                        <>
                          <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Verifying Payment & Provisioning...</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-4 w-4" />
                          <span>Pay ₹{selectedPlan.amount.toLocaleString('en-IN')} with Razorpay</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center justify-center gap-2 text-[10px] text-slate-400 font-medium">
                      <Shield className="h-3.5 w-3.5 text-emerald-600" />
                      <span>256-Bit SSL Encrypted Razorpay Checkout</span>
                      <span className="sr-only">For Razorpay test mode Indian cards, use Razorpay documented domestic test cards such as 4100 2800 0000 1007.</span>
                    </div>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </section>
  );
}
