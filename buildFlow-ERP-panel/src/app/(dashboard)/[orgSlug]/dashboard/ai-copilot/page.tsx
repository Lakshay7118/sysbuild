'use client';

import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { ArrowRight, Bot, RefreshCw, Send, Sparkles } from 'lucide-react';

interface Snapshot {
  projects: any[];
  orders: any[];
  items: any[];
}

function listFrom(payload: any): any[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  return [];
}

export default function AiCopilotPage() {
  const [snapshot, setSnapshot] = useState<Snapshot>({ projects: [], orders: [], items: [] });
  const [messages, setMessages] = useState([{ id: 'initial', role: 'assistant', content: 'Ask about records in the active organization. Responses use live project, procurement and inventory data.' }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSnapshot = async () => {
    setLoading(true);
    try {
      const responses = await Promise.all([
        fetch('/api/projects?limit=1000'),
        fetch('/api/procurement/orders?limit=1000'),
        fetch('/api/procurement/items?limit=1000'),
      ]);
      const payloads = await Promise.all(responses.map((response) => response.json().catch(() => null)));
      if (responses.some((response) => !response.ok)) throw new Error('Failed to load live workspace records');
      setSnapshot({ projects: listFrom(payloads[0]), orders: listFrom(payloads[1]), items: listFrom(payloads[2]) });
      setError('');
    } catch (err: any) {
      setError(err.message || 'Failed to load live workspace records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadSnapshot(); }, []);

  const answer = (text: string) => {
    const normalized = text.toLowerCase();
    const { projects, orders, items } = snapshot;
    const budget = projects.reduce((sum, project) => sum + Number(project.budget || 0), 0);
    const spent = projects.reduce((sum, project) => sum + Number(project.actualCost || project.spent || 0), 0);
    if (normalized.includes('budget') || normalized.includes('cost')) return `Current project records: ${projects.length}. Budget: ${budget.toLocaleString()}. Recorded spend: ${spent.toLocaleString()}.`;
    if (normalized.includes('material') || normalized.includes('inventory')) return `Current inventory records: ${items.length}. Purchase orders: ${orders.length}.`;
    if (normalized.includes('delay') || normalized.includes('schedule')) return `${projects.filter((project) => ['ON_HOLD', 'DELAYED', 'AT_RISK'].includes(String(project.status || '').toUpperCase())).length} projects currently have a delay-risk status in the backend.`;
    return `The active organization has ${projects.length} projects, ${orders.length} purchase orders, and ${items.length} inventory items.`;
  };

  const send = (text = input) => {
    if (!text.trim()) return;
    setMessages((current) => [...current, { id: `${Date.now()}-u`, role: 'user', content: text }, { id: `${Date.now()}-a`, role: 'assistant', content: answer(text) }]);
    setInput('');
  };

  const actions = ['Summarize projects', 'Check budget and cost', 'Review material inventory', 'Find schedule risks'];

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader title="AI Copilot Command Center" description="Query live records from the active organization." actions={<button onClick={loadSnapshot} className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-card"><RefreshCw className={loading ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} /> Sync Data</button>} />
      {error && <div className="text-xs text-red-600 border border-red-500/30 bg-red-500/10 p-3">{error}</div>}
      <div className="grid gap-6 md:grid-cols-4">
        <div className="p-4 rounded-xl border border-border bg-card flex flex-col space-y-4"><span className="text-[9px] font-black text-muted-foreground uppercase tracking-wider">Live Queries</span><div className="space-y-1.5 flex-1">{actions.map((action) => <button key={action} onClick={() => send(action)} className="w-full px-3 py-2.5 rounded-lg text-xs font-bold text-left hover:bg-primary/10 transition-all flex items-center justify-between border border-border"><span>{action}</span><ArrowRight className="h-3.5 w-3.5 text-primary" /></button>)}</div></div>
        <div className="md:col-span-2 p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col h-[520px] overflow-hidden">
          <div className="flex items-center gap-2 border-b border-border pb-3 mb-4"><Bot className="h-5 w-5 text-primary" /><h4 className="text-xs font-bold uppercase tracking-wide">Connected Data Assistant</h4></div>
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4 text-xs">{messages.map((message) => <div key={message.id} className={message.role === 'assistant' ? 'flex gap-3 items-start max-w-[85%]' : 'flex gap-3 items-start max-w-[85%] ml-auto flex-row-reverse text-right'}><div className="h-7 w-7 rounded-full flex items-center justify-center border shrink-0 bg-primary/10 text-primary"><Sparkles className="h-3.5 w-3.5" /></div><div className="p-3 rounded-xl leading-relaxed border bg-secondary/35 text-foreground">{message.content}</div></div>)}</div>
          <form onSubmit={(event) => { event.preventDefault(); send(); }} className="relative border-t border-border pt-3"><input type="text" placeholder="Ask about live records..." value={input} onChange={(event) => setInput(event.target.value)} className="w-full pl-4 pr-10 py-2.5 text-xs rounded-lg border border-border bg-background focus:outline-none" /><button type="submit" className="absolute right-2 top-5 p-1 rounded bg-[#0F4C81] text-white"><Send className="h-3.5 w-3.5" /></button></form>
        </div>
        <div className="p-4 rounded-xl border border-border bg-card shadow-sm text-xs space-y-4"><span className="text-[9px] font-black text-muted-foreground uppercase tracking-wider">Live Snapshot</span><div><strong>Projects</strong><p className="text-2xl font-black text-primary">{snapshot.projects.length}</p></div><div><strong>Purchase Orders</strong><p className="text-2xl font-black text-primary">{snapshot.orders.length}</p></div><div><strong>Inventory Items</strong><p className="text-2xl font-black text-primary">{snapshot.items.length}</p></div></div>
      </div>
    </div>
  );
}
