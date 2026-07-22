'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useErpStore } from '@/store/useErpStore';
import { useParams } from 'next/navigation';
import { PageHeader } from '@/components/layout/page-header';
import {
  Sparkles,
  Send,
  Trash2,
  AlertOctagon,
  TrendingDown,
  Clock,
  ArrowRight,
  User,
  Cpu,
  RefreshCcw
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function AiCopilotPage() {
  const params = useParams();
  const {
    projects,
    boqItems,
    issueTickets,
    activeProjectId,
    aiMessages,
    sendAiMessage,
    clearAiChat
  } = useErpStore();

  const [inputVal, setInputVal] = useState('');
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  const currentProject = projects.find((p) => p.id === activeProjectId);
  const activeIssues = issueTickets.filter((i) => i.projectId === activeProjectId && i.status === 'OPEN');
  const projectBoqs = boqItems.filter((b) => b.projectId === activeProjectId);

  // Auto scroll chat
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [aiMessages]);

  const handleSend = (text: string) => {
    if (!text.trim()) return;
    sendAiMessage(text);
    setInputVal('');
  };

  const prompts = [
    { title: 'Project Budget Audit', query: 'Audit financial budget for active project' },
    { title: 'Timeline & Delay Forecast', query: 'Analyze scheduling delays and timelines' },
    { title: 'Site Risk & Safety Check', query: 'Check site risk and active issues logged' },
    { title: 'BOQ Estimates Review', query: 'Review active BOQ line items' }
  ];

  return (
    <div className="space-y-6 text-left">
      <PageHeader
        title="BuildFlow AI Copilot Workspace"
        description={`Enterprise-grade Construction AI assistant. Mapped to active workspace: [${currentProject?.name || 'Project'}].`}
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Chat Console Panel */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-md flex flex-col h-[520px] md:col-span-2 text-left relative">
          <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
            <div className="flex items-center gap-2">
              <Cpu className="h-5 w-5 text-primary animate-pulse" />
              <div>
                <h4 className="text-xs font-bold text-foreground">AI Copilot Chat Console</h4>
                <span className="text-[9px] text-muted-foreground">Running baseline heuristics</span>
              </div>
            </div>
            <button
              onClick={clearAiChat}
              className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
              title="Clear Thread"
            >
              <RefreshCcw className="h-4 w-4" />
            </button>
          </div>

          {/* Chat bubbles list */}
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4 text-xs">
            {aiMessages.map((msg) => {
              const isAi = msg.role === 'assistant';
              return (
                <div key={msg.id} className={cn("flex gap-3 items-start max-w-[85%]", isAi ? "mr-auto text-left" : "ml-auto flex-row-reverse text-right")}>
                  <div className={cn(
                    "h-7 w-7 rounded-full flex items-center justify-center border shrink-0 text-[10px] font-bold",
                    isAi ? "bg-primary/10 text-primary border-primary/20" : "bg-secondary text-muted-foreground border-border"
                  )}>
                    {isAi ? <Sparkles className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />}
                  </div>
                  <div className={cn("p-3 rounded-xl leading-relaxed border shadow-sm", isAi ? "bg-secondary/35 text-foreground border-border/80 rounded-tl-none" : "bg-primary text-primary-foreground border-primary/20 rounded-tr-none")}>
                    {msg.content}
                  </div>
                </div>
              );
            })}
            <div ref={chatBottomRef} />
          </div>

          {/* Chat input controls */}
          <div className="pt-2 border-t border-border">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend(inputVal);
              }}
              className="flex items-center gap-2 relative"
            >
              <input
                type="text"
                placeholder="Ask Copilot: 'Audit active project budget' or 'Check safety hazards'..."
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                className="w-full pl-4 pr-12 py-2.5 text-xs rounded-lg border border-border bg-background/50 text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:bg-background"
              />
              <button
                type="submit"
                className="absolute right-2 top-2 p-1 rounded bg-primary text-primary-foreground hover:bg-primary/95 transition-all shadow-md shadow-primary/10"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>

        {/* Suggested actions & insights sidebar */}
        <div className="space-y-6 md:col-span-1 text-left">
          {/* Quick suggestions */}
          <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-3">
            <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Audit Audit Prompts</h4>
            <div className="grid gap-2">
              {prompts.map((p) => (
                <button
                  key={p.title}
                  onClick={() => handleSend(p.query)}
                  className="p-3 text-left rounded-lg bg-secondary/25 border border-border text-[10px] text-muted-foreground hover:text-foreground hover:border-primary/20 transition-all font-semibold"
                >
                  <div className="flex items-center justify-between">
                    <span>{p.title}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-primary" />
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Construction insights alerts */}
          <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
            <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Construction Insights</h4>
            
            <div className="space-y-3.5 text-[11px] leading-relaxed">
              {/* Alert 1: Safety */}
              <div className="flex items-start gap-2.5">
                <AlertOctagon className="h-4.5 w-4.5 text-red-500 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-foreground">Critical Safety Risk</div>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Found {activeIssues.length} open safety issues. Pit water-logging requires immediate pump operation.</p>
                </div>
              </div>

              {/* Alert 2: Budget */}
              <div className="flex items-start gap-2.5">
                <TrendingDown className="h-4.5 w-4.5 text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-foreground">Budget Estimate Check</div>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Metropolitan Tower is currently utilizing 71% of total baseline budgets. Financial margins are within normal variance ranges.</p>
                </div>
              </div>

              {/* Alert 3: Timeline */}
              <div className="flex items-start gap-2.5">
                <Clock className="h-4.5 w-4.5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-foreground">Timeline Delay Predictor</div>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Steel reinforcement delays reported in site logs. Estimated foundation milestone casting delayed by 3 days.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
