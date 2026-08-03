'use client';

import React, { useState, useRef, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  Sparkles, Send, RefreshCw, Cpu, User, ArrowRight, Clock, Calculator, ShieldCheck, Mic, MicOff
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export default function AiCopilotPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: '1', role: 'assistant', content: 'Hello! I am your BuildFlow AI Copilot. Choose one of the quick actions below to generate reports, audit budgets, or forecast delay risks.' }
  ]);
  const [inputVal, setInputVal] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (text: string) => {
    if (!text.trim()) return;
    const userMsg: ChatMessage = { id: 'u_' + Date.now(), role: 'user', content: text };
    setMessages(prev => [...prev, userMsg]);
    setInputVal('');

    setTimeout(() => {
      let replyText = "I have received your instruction and am parsing the active workspace metrics...";
      if (text.includes('Generate DPR')) {
        replyText = "AI Copilot: Compiled daily progress snapshot. Weather: Sunny, Workforce: 38 onsite, Concrete column 3 slab casting layout completed. Output dispatched to Daily Site Diary logs.";
      } else if (text.includes('Generate BOQ')) {
        replyText = "AI Copilot: Drafted new Concrete reinforcement BOQ line item: Code SEC-C3-REBAR, Quantity: 24 Tons, Rate: $1,250/Ton, Tax: 10% GST. Added to pending approvals list.";
      } else if (text.includes('Generate Meeting Notes')) {
        replyText = "AI Copilot: Sourced proposer notes. Drafted MOM (Minutes of Meeting) for 'Proposal Review with NSW Metals': 1. Verified structural framing specs. 2. Confirmed delivery deadline for W4. 3. Finalized invoice clearance.";
      } else if (text.includes('Summarize Documents')) {
        replyText = "AI Copilot: Document Summary: 'Tower_Core_Slab_Architectural_v2.pdf' describes the reinforced framing concrete core column structures of Block B. Version logs indicate v2.1 approved by Lead Engineer.";
      } else if (text.includes('Forecast Delay')) {
        replyText = "AI Copilot: Scheduler Delay Forecast: Heavy rainfall expected in W3 shows a 14% risk of foundation pouring blockages. Structural steel alignment milestones show 2 days variance threat.";
      } else if (text.includes('Budget Analysis')) {
        replyText = "AI Copilot: Budget Margin Audit: Active project utilizes 71% of budgeted allocations ($395K of $380K structural steel). Anomaly warning flagged for framing steel over-budget variance of $15,000.";
      } else if (text.includes('Material Forecast')) {
        replyText = "AI Copilot: Material depletion tracking: Steel rebar inventory level is safe. Reorder is recommended in 8 days to avoid transport supply deficits.";
      }

      const aiMsg: ChatMessage = { id: 'a_' + Date.now(), role: 'assistant', content: replyText };
      setMessages(prev => [...prev, aiMsg]);
    }, 1000);
  };

  const handleVoiceInput = () => {
    if (typeof window === 'undefined') return;

    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceError('Voice input is not supported in this browser.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onstart = () => {
      setIsListening(true);
      setVoiceError(null);
    };

    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((result: any) => result[0]?.transcript || '')
        .join(' ')
        .trim();

      setInputVal(transcript);
    };

    recognition.onerror = () => {
      setVoiceError('Could not capture voice. Please try again.');
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const copilotActions = [
    { name: 'Generate DPR', prompt: 'Generate DPR for today' },
    { name: 'Generate BOQ', prompt: 'Generate BOQ line item' },
    { name: 'Generate Meeting Notes', prompt: 'Generate Meeting Notes for NSW review' },
    { name: 'Summarize Documents', prompt: 'Summarize Documents in drawings folder' },
    { name: 'Forecast Delay', prompt: 'Forecast Delay risk for next week' },
    { name: 'Budget Analysis', prompt: 'Run project Budget Analysis' },
    { name: 'Material Forecast', prompt: 'Run Material Forecast check' }
  ];

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="AI Copilot Command Center"
        description="Run AI text queries, compile daily reports, audit cost variances, and forecast schedule risks."
      />

      <div className="grid gap-6 md:grid-cols-4">
        {/* Actions panel */}
        <div className="p-4 rounded-xl border border-border bg-card/65 flex flex-col space-y-4">
          <span className="text-[9px] font-black text-muted-foreground uppercase tracking-wider block">Copilot Toolkit</span>
          <div className="space-y-1.5 flex-1">
            {copilotActions.map(action => (
              <button 
                key={action.name}
                onClick={() => handleSend(action.prompt)}
                className="w-full px-3 py-2.5 rounded-lg text-xs font-bold text-left hover:bg-[#0F4C81]/10 hover:text-primary transition-all flex items-center justify-between border border-border bg-card"
              >
                <span>{action.name}</span>
                <ArrowRight className="h-3.5 w-3.5 text-primary" />
              </button>
            ))}
          </div>
        </div>

        {/* Chat Console */}
        <div className="md:col-span-2 p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col h-[520px] justify-between overflow-hidden relative">
          <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
            <div className="flex items-center gap-2">
              <Cpu className="h-5 w-5 text-primary animate-pulse" />
              <div>
                <h4 className="text-xs font-bold text-foreground uppercase tracking-wide">AI Copilot Chat Console</h4>
                <span className="text-[9px] text-muted-foreground">Sydney site heuristics synchronized</span>
              </div>
            </div>
            <button 
              onClick={() => setMessages([{ id: '1', role: 'assistant', content: 'Hello! I am your BuildFlow AI Copilot. Choose one of the quick actions below to generate reports, audit budgets, or forecast delay risks.' }])}
              className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4 text-xs">
            {messages.map(msg => (
              <div key={msg.id} className={cn("flex gap-3 items-start max-w-[85%]", msg.role === 'assistant' ? "mr-auto text-left" : "ml-auto flex-row-reverse text-right")}>
                <div className={cn("h-7 w-7 rounded-full flex items-center justify-center border shrink-0 text-[10px] font-bold", msg.role === 'assistant' ? 'bg-primary/10 text-primary border-primary/20':'bg-secondary text-muted-foreground border-border')}>
                  {msg.role === 'assistant' ? <Sparkles className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />}
                </div>
                <div className={cn("p-3 rounded-xl leading-relaxed border shadow-sm", msg.role === 'assistant' ? 'bg-secondary/35 text-foreground border-border/80 rounded-tl-none':'bg-[#0F4C81] text-white border-[#0F4C81] rounded-tr-none')}>
                  {msg.content}
                </div>
              </div>
            ))}
            <div ref={chatBottomRef} />
          </div>

          <form onSubmit={e => { e.preventDefault(); handleSend(inputVal); }} className="relative border-t border-border pt-3">
            <input 
              type="text" 
              placeholder="Ask Copilot or type action..." 
              value={inputVal}
              onChange={e => setInputVal(e.target.value)}
              className="w-full pl-4 pr-20 py-2.5 text-xs rounded-lg border border-border bg-background focus:outline-none"
            />
            <button
              type="button"
              onClick={handleVoiceInput}
              className={cn(
                'absolute right-10 top-5 p-1 rounded border transition-all',
                isListening
                  ? 'bg-red-500 text-white border-red-500'
                  : 'bg-secondary text-muted-foreground border-border hover:text-foreground'
              )}
              title={isListening ? 'Stop voice capture' : 'Capture voice'}
            >
              {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            </button>
            <button type="submit" className="absolute right-2 top-5 p-1 rounded bg-[#0F4C81] text-white hover:bg-[#0C3B65]">
              <Send className="h-3.5 w-3.5" />
            </button>
            {voiceError && (
              <p className="mt-2 text-[10px] font-semibold text-red-500">{voiceError}</p>
            )}
          </form>
        </div>

        {/* AI Details Info side-panel */}
        <div className="p-4 rounded-xl border border-border bg-card shadow-sm flex flex-col h-[520px] justify-between text-left text-xs">
          <div className="space-y-4 overflow-y-auto">
            <span className="text-[9px] font-black text-muted-foreground uppercase tracking-wider block">Agent Telemetry</span>
            <div className="space-y-3.5 text-muted-foreground">
              <div className="p-3 border border-border rounded-lg bg-secondary/15 space-y-1.5">
                <span className="font-bold text-foreground flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-amber-500" /> Delay Risk Indicator</span>
                <p className="text-[10px] leading-snug">Rain forecast modeling indicates a 14% delay threat to site slab pouring operations.</p>
              </div>
              <div className="p-3 border border-border rounded-lg bg-secondary/15 space-y-1.5">
                <span className="font-bold text-foreground flex items-center gap-1"><Calculator className="h-3.5 w-3.5 text-primary" /> Budget Variance Flag</span>
                <p className="text-[10px] leading-snug">Structural steel framing expense exceeds baseline allocation by $15,000.</p>
              </div>
            </div>
          </div>
          <div className="p-3 bg-primary/5 rounded-lg border border-primary/20 text-[10px] text-muted-foreground flex items-center gap-1.5">
            <ShieldCheck className="h-4.5 w-4.5 text-primary shrink-0" />
            <span>AI responses are compiled from local ERP database parameters.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
