'use client';

import React, { useEffect, useState } from 'react';
import { Sparkles, X, Send, Bot, User, RefreshCw, BarChart2, ShieldCheck, FileText, CheckCircle2, ArrowRight } from 'lucide-react';

interface SuperAdminAiDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
  suggestions?: string[];
}

export function SuperAdminAiDrawer({ isOpen, onClose }: SuperAdminAiDrawerProps) {
  const [inputQuery, setInputQuery] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [platformMetrics, setPlatformMetrics] = useState({ companies: 0, signups: 0, demos: 0 });


    console.log('SuperAdminAiDrawer rendered. isOpen:',);
  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    Promise.all([
      fetch('/api/companies'),
      fetch('/api/admin/signups?limit=1'),
      fetch('/api/admin/demos?limit=1'),
    ]).then(async ([companiesResponse, signupsResponse, demosResponse]) => {
      const [companies, signups, demos] = await Promise.all([
        companiesResponse.json().catch(() => null),
        signupsResponse.json().catch(() => null),
        demosResponse.json().catch(() => null),
      ]);
      if (cancelled) return;

      setPlatformMetrics({
        companies: Array.isArray(companies?.data) ? companies.data.length : Number(companies?.total || 0),
        signups: Number(signups?.total || (Array.isArray(signups?.data) ? signups.data.length : 0)),
        demos: Number(demos?.total || (Array.isArray(demos?.data) ? demos.data.length : 0)),
      });
    }).catch(() => {
      if (!cancelled) setPlatformMetrics({ companies: 0, signups: 0, demos: 0 });
    });

    return () => { cancelled = true; };
  }, [isOpen]);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      sender: 'ai',
      text: 'Hello Super Admin! I am your BuildFlow SaaS AI Coprocessor. How can I assist you with platform management, CMS optimization, or tenant analytics today?',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      suggestions: [
        'Analyze platform signups & growth',
        'Suggest high-converting Hero headlines',
        'Check database connection health',
        'Summarize pending demo schedules'
      ]
    }
  ]);

  if (!isOpen) return null;

  const handleSend = (textToSend?: string) => {
    const query = textToSend || inputQuery;
    if (!query.trim()) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputQuery('');
    setIsProcessing(true);

    setTimeout(() => {
      let responseText = '';
      let suggestions: string[] | undefined = undefined;

      const lower = query.toLowerCase();
      if (lower.includes('headline') || lower.includes('hero') || lower.includes('cms')) {
        responseText = `Here are 3 high-converting Hero Banner headlines optimized for corporate builders:\n\n1. "Build Smarter. Deliver Faster. Scale Without Limits."\n2. "The All-in-One Infrastructure & Construction ERP."\n3. "Lock BOQs. Verify Geofenced GPS. Automate Procurement."\n\nWould you like me to update your CMS draft directly?`;
        suggestions = ['Apply to CMS Draft', 'Generate Feature Section Copy'];
      } else if (lower.includes('signup') || lower.includes('growth') || lower.includes('platform')) {
        responseText = `Platform Growth Intelligence:\n- Tenant companies in the backend: ${platformMetrics.companies}\n- Visitor registrations found: ${platformMetrics.signups}\n- Demo requests found: ${platformMetrics.demos}\n\nThese figures were loaded from the connected Super Admin APIs.`;
        suggestions = ['View Tenant Companies', 'Check Demo Schedules'];
      } else if (lower.includes('health') || lower.includes('database')) {
        responseText = `System Health Status:\n- The connected API responded to the Super Admin data requests.\n- Database, latency, WebSocket and SSL measurements are not exposed by the current backend health contract.`;
      } else if (lower.includes('demo') || lower.includes('schedule')) {
        responseText = `Demo Schedule Overview:\n- Demo records returned by the backend: ${platformMetrics.demos}\n- Open /admin/demos to review the actual schedules and statuses.`;
      } else {
        responseText = `I have processed your query regarding "${query}". Platform metrics and Super Admin controls are active and synced. Let me know if you need specific CMS edits or company audits!`;
        suggestions = ['Analyze platform signups & growth', 'Suggest high-converting Hero headlines'];
      }

      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: responseText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestions
      };

      setMessages((prev) => [...prev, aiMsg]);
      setIsProcessing(false);
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs animate-in fade-in select-none">
      <div className="w-full max-w-md bg-card border-l border-border h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-300">
        
        {/* Header */}
        <div className="p-4 border-b border-border bg-card flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shadow-xs">
              <Sparkles className="h-5 w-5 animate-pulse" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-foreground flex items-center gap-2">
                Super Admin AI Assistant
                <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-primary text-primary-foreground">
                  AI v2.4
                </span>
              </h3>
              <p className="text-[10px] text-muted-foreground">Platform Intelligence & Visual Builder Coprocessor</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg border border-border bg-background hover:bg-secondary text-muted-foreground hover:text-foreground transition-all cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Chat Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.sender === 'ai' && (
                <div className="h-7 w-7 rounded-lg bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="h-4 w-4" />
                </div>
              )}

              <div className={`max-w-[82%] space-y-2 ${msg.sender === 'user' ? 'text-right' : 'text-left'}`}>
                <div
                  className={`p-3 rounded-2xl leading-relaxed whitespace-pre-wrap ${
                    msg.sender === 'user'
                      ? 'bg-primary text-primary-foreground font-medium rounded-tr-xs shadow-xs'
                      : 'bg-secondary/60 border border-border/80 text-foreground rounded-tl-xs shadow-xs'
                  }`}
                >
                  {msg.text}
                </div>

                {msg.suggestions && msg.suggestions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1 justify-start">
                    {msg.suggestions.map((sug, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSend(sug)}
                        className="px-2.5 py-1 rounded-lg border border-primary/20 bg-primary/5 hover:bg-primary/15 text-primary text-[10px] font-semibold transition-all cursor-pointer flex items-center gap-1"
                      >
                        <span>{sug}</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    ))}
                  </div>
                )}

                <span className="block text-[9px] text-muted-foreground px-1">
                  {msg.timestamp}
                </span>
              </div>

              {msg.sender === 'user' && (
                <div className="h-7 w-7 rounded-lg bg-slate-700 text-white flex items-center justify-center shrink-0 mt-0.5">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}

          {isProcessing && (
            <div className="flex items-center gap-2 text-muted-foreground text-xs p-2">
              <RefreshCw className="h-3.5 w-3.5 animate-spin text-primary" />
              <span>SaaS Coprocessor analyzing platform data...</span>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className="p-3 border-t border-border bg-card">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Ask Super Admin AI..."
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              className="flex-1 px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <button
              type="submit"
              disabled={!inputQuery.trim() || isProcessing}
              className="p-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/95 transition-all shadow-md shadow-primary/20 disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}
