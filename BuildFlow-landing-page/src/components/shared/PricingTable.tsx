'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Shield, Award, Zap, Sparkles, CreditCard, Lock, CheckCircle2, X, ArrowRight, FileText } from 'lucide-react';
import Link from 'next/link';

interface FeatureGroup {
  name: string;
  trial: boolean | string;
  starter: boolean | string;
  professional: boolean | string;
  enterprise: boolean | string;
}

const COMPARISON_ROWS: FeatureGroup[] = [
  { name: 'CRM & Leads', trial: true, starter: true, professional: true, enterprise: true },
  { name: 'Projects & Tasks', trial: 'Sample Only', starter: 'Unlimited', professional: 'Unlimited', enterprise: 'Unlimited' },
  { name: 'Procurement & RFQs', trial: true, starter: true, professional: true, enterprise: true },
  { name: 'Inventory & Warehouse', trial: true, starter: true, professional: true, enterprise: true },
  { name: 'HR & Workforce', trial: false, starter: true, professional: true, enterprise: true },
  { name: 'Finance & Invoices', trial: true, starter: true, professional: true, enterprise: true },
  { name: 'Reports & Analytics', trial: 'Basic', starter: 'Basic', professional: 'Advanced', enterprise: 'Custom' },
  { name: 'Approval Workflows', trial: false, starter: false, professional: true, enterprise: true },
  { name: 'Audit Logs', trial: false, starter: false, professional: true, enterprise: true },
  { name: 'Vendor Portal', trial: false, starter: false, professional: true, enterprise: true },
  { name: 'Customer Portal', trial: false, starter: false, professional: true, enterprise: true },
  { name: 'API Access', trial: false, starter: false, professional: false, enterprise: true },
  { name: 'SSO (SAML)', trial: false, starter: false, professional: false, enterprise: true },
  { name: 'White Label', trial: false, starter: false, professional: false, enterprise: true },
  { name: 'AI Coprocessor', trial: false, starter: false, professional: 'Add-on', enterprise: true }
];

export default function PricingTable() {
  const [selectedPlan, setSelectedPlan] = useState<{ id: 'starter' | 'professional' | 'enterprise'; name: string; amount: number } | null>(null);
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentSuccessData, setPaymentSuccessData] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleOpenSubscribe = (planId: 'starter' | 'professional', planName: string, amount: number) => {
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
    setIsProcessing(true);

    try {
      const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';

      // 1. Create real Razorpay Order via backend
      const orderRes = await fetch(`${BACKEND_URL}/api/v1/public/subscriptions/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          companyName,
          email,
          phone,
          planId: selectedPlan.id,
          planName: selectedPlan.name,
          amount: selectedPlan.amount,
        }),
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok || !orderData.success) {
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
            name: fullName,
            email: email,
            contact: phone,
          },
          notes: {
            companyName,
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
              const verifyRes = await fetch(`${BACKEND_URL}/api/v1/public/subscriptions/verify-payment`, {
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
          setError(`Payment failed: ${resp.error?.description || 'Unknown error'}. Please try again.`);
          reject(new Error(resp.error?.description));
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
    <section id="pricing" className="bg-slate-50/50 py-24 border-b border-slate-200 relative overflow-hidden bg-dot-pattern">
      <div className="absolute inset-0 bg-gradient-to-b from-white/80 via-transparent to-slate-50/80 pointer-events-none" />
      
      <div className="relative z-10 mx-auto max-w-7xl px-6 md:px-12 space-y-24">
        
        {/* Header Section */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-tight">
            Simple Pricing for Every Construction Business
          </h2>
          <p className="text-sm sm:text-base text-slate-500 font-light leading-relaxed">
            Start free, scale with your projects, and upgrade only when your business grows.
          </p>
        </div>

        {/* 4 Premium Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch pt-8">
          
          {/* Card 1: FREE TRIAL */}
          <motion.div 
            whileHover={{ y: -5 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="bg-white border border-slate-200/80 rounded-[22px] p-6 shadow-sm shadow-slate-100 flex flex-col justify-between"
          >
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Free Trial</span>
                <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100/50 uppercase tracking-wide">
                  14 Days
                </span>
              </div>
              <div className="space-y-1 text-left">
                <h4 className="text-3xl font-black text-slate-900 font-mono">Free</h4>
                <p className="text-xs text-slate-500 font-light leading-normal">
                  Perfect for exploring BuildFlow before choosing a subscription.
                </p>
              </div>
              <hr className="border-slate-100" />
              <ul className="space-y-2.5 text-xs text-left text-slate-600">
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Full ERP access
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Up to 5 users
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Sample project
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Dashboard access
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> CRM & Procurement
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Inventory & Finance
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Reports & Email Support
                </li>
              </ul>
            </div>
            <div className="pt-8 space-y-3">
              <Link href="/signup?plan=free-trial" className="w-full text-center block py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors">
                Start Free Trial
              </Link>
              <p className="text-[10px] text-slate-400 text-center font-medium">No Credit Card Required</p>
            </div>
          </motion.div>

          {/* Card 2: STARTER */}
          <motion.div 
            whileHover={{ y: -5 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="bg-white border border-slate-200/80 rounded-[22px] p-6 shadow-sm shadow-slate-100 flex flex-col justify-between"
          >
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Starter</span>
              </div>
              <div className="space-y-1 text-left">
                <h4 className="text-xl sm:text-2xl font-black text-slate-900">Starting from</h4>
                <p className="text-xl font-bold text-blue-600 font-mono">₹9,999<span className="text-xs text-slate-500 font-light">/month</span></p>
                <p className="text-xs text-slate-500 font-light leading-normal">
                  Perfect for small contractors and startups.
                </p>
              </div>
              <hr className="border-slate-100" />
              <ul className="space-y-2.5 text-xs text-left text-slate-600">
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Everything in Trial
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Unlimited Projects
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> 20 Users Included
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Procurement & Inventory
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Finance & Roster HR
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Reports & Mobile Ready
                </li>
              </ul>
            </div>
            <div className="pt-8">
              <button 
                onClick={() => handleOpenSubscribe('starter', 'BuildFlow Starter Plan', 9999)}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
              >
                Choose Starter
              </button>
            </div>
          </motion.div>

          {/* Card 3: PROFESSIONAL (Most Popular) */}
          <motion.div 
            whileHover={{ y: -5 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="bg-white border-2 border-blue-500 rounded-[22px] p-6 shadow-lg shadow-blue-500/5 relative flex flex-col justify-between"
          >
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-blue-600 text-white font-bold text-[10px] tracking-wider uppercase px-4 py-1 rounded-full shadow-md">
              Most Popular
            </div>
            
            <div className="space-y-6 pt-2">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Professional</span>
              </div>
              <div className="space-y-1 text-left">
                <h4 className="text-xl sm:text-2xl font-black text-slate-900">Starting from</h4>
                <p className="text-xl font-bold text-blue-600 font-mono">₹24,999<span className="text-xs text-slate-500 font-light">/month</span></p>
                <p className="text-xs text-slate-500 font-light leading-normal">
                  Our signature tier for mid-size building firms.
                </p>
              </div>
              <hr className="border-slate-100" />
              <ul className="space-y-2.5 text-xs text-left text-slate-600">
                <li className="flex items-center gap-2 font-semibold">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Everything in Starter
                </li>
                <li className="flex items-center gap-2 font-semibold">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Unlimited User Licenses
                </li>
                <li className="flex items-center gap-2 font-semibold">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Multiple Branches Support
                </li>
                <li className="flex items-center gap-2 font-semibold">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Advanced Reports & BI
                </li>
                <li className="flex items-center gap-2 font-semibold">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Approval Workflows & Audits
                </li>
                <li className="flex items-center gap-2 font-semibold">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Vendor & Customer Portals
                </li>
                <li className="flex items-center gap-2 font-semibold">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Priority 24/7 SLA Support
                </li>
              </ul>
            </div>
            <div className="pt-8">
              <button 
                onClick={() => handleOpenSubscribe('professional', 'BuildFlow Professional Plan', 24999)}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md shadow-blue-500/10 transition-colors cursor-pointer"
              >
                Get Professional
              </button>
            </div>
          </motion.div>

          {/* Card 4: ENTERPRISE */}
          <motion.div 
            whileHover={{ y: -5 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="bg-white border border-slate-200/80 rounded-[22px] p-6 shadow-sm shadow-slate-100 flex flex-col justify-between"
          >
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Enterprise</span>
              </div>
              <div className="space-y-1 text-left">
                <h4 className="text-xl sm:text-2xl font-black text-slate-900">Custom</h4>
                <p className="text-xl font-bold text-blue-600 font-mono">Contact Sales</p>
                <p className="text-xs text-slate-500 font-light leading-normal">
                  For large construction companies and organizations.
                </p>
              </div>
              <hr className="border-slate-100" />
              <ul className="space-y-2.5 text-xs text-left text-slate-600">
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Everything in Professional
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Unlimited Companies & entities
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Dedicated Account Manager
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Custom Integrations & APIs
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> SSO (SAML) & Enterprise Security
                </li>
                <li className="flex items-center gap-2 font-medium">
                  <Check className="h-4.5 w-4.5 text-blue-600 flex-shrink-0" /> Custom SLAs & White-Labeling
                </li>
                <li className="flex items-center gap-2 font-medium text-blue-600">
                  <Sparkles className="h-4 w-4 flex-shrink-0 animate-pulse text-blue-500" /> Future AI Integration
                </li>
              </ul>
            </div>
            <div className="pt-8">
              <Link href="/contact" className="w-full text-center block py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors">
                Contact Sales
              </Link>
            </div>
          </motion.div>

        </div>

        {/* Clean Enterprise Comparison Table */}
        <div className="pt-16 text-left space-y-6">
          <h3 className="text-xl font-bold text-slate-900 tracking-tight">Compare Plans & Modules</h3>
          <div className="overflow-x-auto border border-slate-200/60 rounded-2xl bg-white shadow-sm shadow-slate-100/50">
            <table className="w-full text-left border-collapse text-xs font-medium">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/60 text-slate-500 font-bold font-mono text-[10px] tracking-wider">
                  <th className="p-4 sm:p-5 w-[40%]">Modules & Parameters</th>
                  <th className="p-4 sm:p-5 text-center">Trial</th>
                  <th className="p-4 sm:p-5 text-center">Starter</th>
                  <th className="p-4 sm:p-5 text-center">Professional</th>
                  <th className="p-4 sm:p-5 text-center">Enterprise</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.name} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 font-semibold text-slate-800">{row.name}</td>
                    <td className="p-4 text-center">
                      {typeof row.trial === 'boolean' ? (
                        row.trial ? <Check className="h-4.5 w-4.5 text-blue-500 mx-auto" /> : <span className="text-slate-300">—</span>
                      ) : (
                        <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px]">{row.trial}</span>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      {typeof row.starter === 'boolean' ? (
                        row.starter ? <Check className="h-4.5 w-4.5 text-blue-500 mx-auto" /> : <span className="text-slate-300">—</span>
                      ) : (
                        <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px]">{row.starter}</span>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      {typeof row.professional === 'boolean' ? (
                        row.professional ? <Check className="h-4.5 w-4.5 text-blue-500 mx-auto" /> : <span className="text-slate-300">—</span>
                      ) : (
                        <span className="bg-blue-50 text-blue-600 border border-blue-100 px-2 py-0.5 rounded text-[10px] font-bold">{row.professional}</span>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      {typeof row.enterprise === 'boolean' ? (
                        row.enterprise ? <Check className="h-4.5 w-4.5 text-blue-500 mx-auto" /> : <span className="text-slate-300">—</span>
                      ) : (
                        <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded text-[10px] font-bold">{row.enterprise}</span>
                      )}
                    </td>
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

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block mb-1">Work Email</label>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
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
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+91 9876543210"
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
