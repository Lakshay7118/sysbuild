'use client';

import React, { useState, useRef, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  Sparkles, Send, RefreshCw, Cpu, User, ArrowRight, Clock, Calculator, ShieldCheck, Mic, MicOff, Paperclip, FileText, X, Download, ChevronDown, Check, History, Plus
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSaaS } from '@/lib/rbac/permissions';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  hasDocument?: boolean;
  document?: {
    filename: string;
    mimeType: string;
    data: string;
  };
}

const AVAILABLE_MODELS = [
  { id: 'groq/llama-3.3-70b-versatile', name: 'Llama 3.3 70B', provider: 'Groq', tier: 'Free' },
  { id: 'groq/llama-3.1-8b-instant', name: 'Llama 3.1 8B Instant', provider: 'Groq', tier: 'Free' },
  { id: 'groq/mixtral-8x7b-32768', name: 'Mixtral 8x7B', provider: 'Groq', tier: 'Free' },
  { id: 'groq/compound', name: 'Compound', provider: 'Groq', tier: 'Free' },
  { id: 'groq/compound-mini', name: 'Compound Mini', provider: 'Groq', tier: 'Free' },
  { id: 'groq/qwen/qwen3.6-27b', name: 'Qwen 3.6 27B', provider: 'Groq', tier: 'Free' },
  { id: 'groq/openai/gpt-oss-20b', name: 'GPT OSS 20B', provider: 'Groq', tier: 'Free' },
  { id: 'openrouter/meta-llama/llama-3.3-70b-instruct', name: 'Llama 3.3 70B Instruct', provider: 'OpenRouter', tier: 'Free' },
  { id: 'openrouter/google/gemini-2.0-flash-lite-001', name: 'Gemini 2.0 Flash Lite', provider: 'OpenRouter', tier: 'Free' },
  { id: 'openrouter/deepseek/deepseek-r1', name: 'DeepSeek R1', provider: 'OpenRouter', tier: 'Free' },
  { id: 'openrouter/mistralai/mistral-7b-instruct', name: 'Mistral 7B Instruct', provider: 'OpenRouter', tier: 'Free' },
  { id: 'openrouter/google/gemma-4-31b-it:free', name: 'Gemma 4 31B IT', provider: 'OpenRouter', tier: 'Free' },
  { id: 'openrouter/google/gemma-4-26b-a4b-it:free', name: 'Gemma 4 26B A4B IT', provider: 'OpenRouter', tier: 'Free' },
  { id: 'openrouter/openai/gpt-oss-20b:free', name: 'GPT OSS 20B', provider: 'OpenRouter', tier: 'Free' },
  { id: 'openrouter/nvidia/nemotron-3-ultra-550b-a55b:free', name: 'Nemotron 3 Ultra 550B', provider: 'OpenRouter', tier: 'Free' },
  { id: 'openrouter/nvidia/nemotron-3-super-120b-a12b:free', name: 'Nemotron 3 Super 120B', provider: 'OpenRouter', tier: 'Free' },
  { id: 'openai/gpt-4o', name: 'GPT-4o', provider: 'OpenAI', tier: 'Paid' },
  { id: 'openai/gpt-4o-mini', name: 'GPT-4o Mini', provider: 'OpenAI', tier: 'Paid' },
  { id: 'anthropic/claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet', provider: 'Anthropic', tier: 'Paid' },
  { id: 'gemini/gemini-1.5-pro', name: 'Gemini 1.5 Pro', provider: 'Google Gemini', tier: 'Paid' },
  { id: 'gemini/gemini-1.5-flash', name: 'Gemini 1.5 Flash', provider: 'Google Gemini', tier: 'Paid' }
];

const COPILOT_TOOLKIT_ACTIONS = [
  {
    name: 'Generate DPR',
    prompt: 'Generate a comprehensive Daily Progress Report for today. Include work completed, site logs, task progress, and material usage. Convert the final report into a PDF document using the generate_pdf_document tool.'
  },
  {
    name: 'Generate BOQ',
    prompt: 'Generate a detailed Bill of Quantities (BOQ) statement. Group items by category with quantities, unit rates, and total amounts. Convert the final document into a PDF document using the generate_pdf_document tool.'
  },
  {
    name: 'Generate Meeting Notes',
    prompt: 'Draft formal Site Meeting Notes & Minutes. Include attendees, key discussion topics, action items, and assigned deadlines. Convert into a PDF document using the generate_pdf_document tool.'
  },
  {
    name: 'Summarize Documents',
    prompt: 'Summarize the attached document file(s) in detail. Highlight key objectives, critical milestones, contractual obligations, and potential site risks. Convert the summary into a PDF document using the generate_pdf_document tool.',
    requiresFile: true
  },
  {
    name: 'Forecast Delay',
    prompt: 'Analyze current task milestones, site logs, and issue tickets to generate a Schedule Delay Risk Forecast. Identify critical path risks. Convert into a PDF document using the generate_pdf_document tool.'
  },
  {
    name: 'Budget Analysis',
    prompt: 'Generate a Project Financial & Budget Audit report. Compare actual expenses against estimated BOQ budgets per cost code. Convert into a PDF document using the generate_pdf_document tool.'
  },
  {
    name: 'Material Forecast',
    prompt: 'Generate a Material Requirement & Inventory Forecast report for upcoming tasks over the next 30 days. Convert into a PDF document using the generate_pdf_document tool.'
  }
];

export default function AiCopilotPage() {
  const { role: saasRole } = useSaaS();
  const [selectedModel, setSelectedModel] = useState('groq/llama-3.3-70b-versatile');
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<Array<{ file: File; base64: string }>>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const historyDropdownRef = useRef<HTMLDivElement | null>(null);

  // Persistent session states
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [activeSessionTitle, setActiveSessionTitle] = useState<string>("New Session");
  const [sessionsList, setSessionsList] = useState<Array<{ id: string; title: string; created_at: string; updated_at: string }>>([]);
  const [isHistoryDropdownOpen, setIsHistoryDropdownOpen] = useState(false);

  // Toolkit modal state
  const [pendingAction, setPendingAction] = useState<{ name: string; prompt: string; requiresFile?: boolean } | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = sessionStorage.getItem('buildflow_ai_session_chat');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {}
      }
    }
    return [
      { id: '1', role: 'assistant', content: 'Hello! I am your BuildFlow AI Copilot. Choose one of the quick actions below to generate reports, audit budgets, or forecast delay risks.' }
    ];
  });

  const [inputVal, setInputVal] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('buildflow_ai_session_chat', JSON.stringify(messages));
    }
  }, [messages]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsModelDropdownOpen(false);
      }
      if (historyDropdownRef.current && !historyDropdownRef.current.contains(event.target as Node)) {
        setIsHistoryDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchSessions = async () => {
    try {
      let storedUserId = '';
      let storedTenantId = '';
      if (typeof window !== 'undefined') {
        const storedUserStr = localStorage.getItem('buildflow_user');
        if (storedUserStr) {
          try {
            const parsedUser = JSON.parse(storedUserStr);
            if (parsedUser?.id) storedUserId = parsedUser.id;
          } catch (e) {}
        }
        storedTenantId = localStorage.getItem('active_tenant_id') || '';
      }
      
      const queryParams = new URLSearchParams();
      if (storedTenantId) queryParams.append('tenant_id', storedTenantId);
      if (storedUserId) queryParams.append('user_id', storedUserId);

      const res = await fetch(`http://localhost:8000/sessions?${queryParams.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setSessionsList(data.sessions || []);
      }
    } catch (e) {
      console.error('Failed to load chat sessions:', e);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const handleSelectSession = async (sessionId: string, sessionTitle: string) => {
    setIsHistoryDropdownOpen(false);
    setIsLoading(true);
    try {
      const res = await fetch(`http://localhost:8000/sessions/${sessionId}/messages`);
      if (res.ok) {
        const data = await res.json();
        const loadedMsgs = (data.messages || []).map((m: any) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          hasDocument: m.has_document || false,
          document: m.document ? {
            filename: m.document.filename,
            mimeType: m.document.mime_type,
            data: m.document.data
          } : undefined
        }));
        
        if (loadedMsgs.length === 0) {
          setMessages([
            { id: '1', role: 'assistant', content: 'Hello! I am your BuildFlow AI Copilot. Choose one of the quick actions below to generate reports, audit budgets, or forecast delay risks.' }
          ]);
        } else {
          setMessages(loadedMsgs);
        }
        
        setActiveSessionId(sessionId);
        setActiveSessionTitle(sessionTitle);
      }
    } catch (e) {
      console.error('Failed to fetch session messages:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartNewSession = async () => {
    setIsHistoryDropdownOpen(false);
    setIsLoading(true);
    try {
      let storedUserId = '';
      let storedTenantId = '';
      let storedUserRole = 'COMPANY_ADMIN';
      
      if (typeof window !== 'undefined') {
        const storedUserStr = localStorage.getItem('buildflow_user');
        if (storedUserStr) {
          try {
            const parsedUser = JSON.parse(storedUserStr);
            if (parsedUser?.id) storedUserId = parsedUser.id;
          } catch (e) {}
        }
        storedTenantId = localStorage.getItem('active_tenant_id') || '';
      }

      const res = await fetch('http://localhost:8000/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenant_id: storedTenantId,
          user_id: storedUserId,
          user_role: saasRole || storedUserRole
        })
      });
      
      if (res.ok) {
        const data = await res.json();
        setActiveSessionId(data.id);
        setActiveSessionTitle(data.title);
        setMessages([
          { id: '1', role: 'assistant', content: 'Hello! I am your BuildFlow AI Copilot. Choose one of the quick actions below to generate reports, audit budgets, or forecast delay risks.' }
        ]);
        fetchSessions();
      }
    } catch (e) {
      console.error('Failed to create new session:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const [isLoading, setIsLoading] = useState(false);

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    customCallback?: (loaded: Array<{ file: File; base64: string }>) => void
  ) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const fileArray = Array.from(fileList);
    const loaded: Array<{ file: File; base64: string }> = [];

    let readCount = 0;
    fileArray.forEach(file => {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const b64 = evt.target?.result as string;
        loaded.push({ file, base64: b64 });
        readCount++;
        if (readCount === fileArray.length) {
          if (customCallback) {
            customCallback(loaded);
          } else {
            setAttachedFiles(prev => [...prev, ...loaded]);
          }
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removeAttachedFile = (index: number) => {
    setAttachedFiles(prev => prev.filter((_, i) => i !== index));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSend = async (text: string, filesOverride?: Array<{ file: File; base64: string }> | null) => {
    const filesToUse = filesOverride !== undefined ? (filesOverride || []) : attachedFiles;
    if ((!text.trim() && filesToUse.length === 0) || isLoading) return;
    
    let userPromptText = text.trim();
    if (!userPromptText && filesToUse.length > 0) {
      userPromptText = `Attached files: ${filesToUse.map(f => f.file.name).join(', ')}`;
    }

    const userMsg: ChatMessage = { id: 'u_' + Date.now(), role: 'user', content: userPromptText };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInputVal('');
    setIsLoading(true);

    if (filesOverride === undefined) {
      setAttachedFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }

    try {
      let storedUserRole = 'COMPANY_ADMIN';
      let storedTenantId = '';
      let storedUserId = '';

      if (typeof window !== 'undefined') {
        const storedUserStr = localStorage.getItem('buildflow_user');
        if (storedUserStr) {
          try {
            const parsedUser = JSON.parse(storedUserStr);
            if (parsedUser?.role) storedUserRole = parsedUser.role;
            if (parsedUser?.id) storedUserId = parsedUser.id;
          } catch (e) {}
        }
        storedTenantId = localStorage.getItem('active_tenant_id') || '';
      }

      const historyPayload = messages
        .filter(m => m.id !== '1')
        .map(m => ({ role: m.role, content: m.content }));

      const filesPayload = filesToUse.map(f => ({
        name: f.file.name,
        type: f.file.type,
        data: f.base64
      }));

      const res = await fetch('http://localhost:8000/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          user_role: saasRole || storedUserRole,
          tenant_id: storedTenantId,
          user_id: storedUserId,
          model: selectedModel,
          history: historyPayload,
          files: filesPayload,
          session_id: activeSessionId
        })
      });

      if (!res.ok) {
        throw new Error(`API Error: ${res.statusText}`);
      }

      const data = await res.json();
      const replyText = data.response || "No response received from AI Agent.";

      if (data.model && data.model !== selectedModel) {
        setSelectedModel(data.model);
      }

      if (data.session_id) {
        setActiveSessionId(data.session_id);
      }
      if (data.session_title) {
        setActiveSessionTitle(data.session_title);
      }
      fetchSessions();

      const aiMsg: ChatMessage = { 
        id: 'a_' + Date.now(), 
        role: 'assistant', 
        content: replyText,
        hasDocument: data.has_document || false,
        document: data.document ? {
          filename: data.document.filename,
          mimeType: data.document.mime_type,
          data: data.document.data
        } : undefined
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: 'a_' + Date.now(),
        role: 'assistant',
        content: `Error contacting AI Copilot Agent: ${err.message || 'Server unreachable'}`
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadPDF = (filename: string, base64Data: string, mimeType: string) => {
    try {
      const link = document.createElement('a');
      const dataUri = base64Data.startsWith('data:') ? base64Data : `data:${mimeType};base64,${base64Data}`;
      link.href = dataUri;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      console.error("PDF download failed:", e);
    }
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

  const executeToolkitActionWithModalFiles = (filesObj: Array<{ file: File; base64: string }> | null) => {
    if (!pendingAction) return;
    const actionToRun = pendingAction;

    if (actionToRun.requiresFile && (!filesObj || filesObj.length === 0)) {
      setPendingAction(null);
      const warningMsg: ChatMessage = {
        id: 'a_' + Date.now(),
        role: 'assistant',
        content: 'Document selection is required for summarization. Please click the paperclip button or select document file(s) (PDF, Word, Text, Image) to summarize.'
      };
      setMessages(prev => [...prev, warningMsg]);
      return;
    }

    setPendingAction(null);
    handleSend(actionToRun.prompt, filesObj);
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300 relative">
      <PageHeader
        title="AI Copilot Command Center"
        description="Run AI text queries, compile daily reports, audit cost variances, and forecast schedule risks."
      />

      {/* Toolkit Document Option Modal */}
      {pendingAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md p-6 rounded-xl border border-border bg-card shadow-2xl space-y-5 text-left">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                <h3 className="text-sm font-bold text-foreground">{pendingAction.name}</h3>
              </div>
              <button 
                onClick={() => setPendingAction(null)}
                className="p-1 rounded text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              {pendingAction.requiresFile 
                ? "Document selection is required to generate a document summary. Please select PDF, Word, Text, or Image files."
                : "Would you like to attach extra context document(s) (PDF, Word, Text, Image) to include in this report generation?"
              }
            </p>

            <div className="space-y-3">
              <label className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg border border-dashed border-primary/40 bg-primary/5 hover:bg-primary/10 text-primary font-bold text-xs cursor-pointer transition-all">
                <Paperclip className="h-4 w-4" />
                <span>Upload Documents & {pendingAction.requiresFile ? 'Summarize' : 'Generate'}</span>
                <input 
                  type="file" 
                  multiple
                  className="hidden" 
                  accept=".pdf,.docx,.doc,.txt,.md,.json,.csv,.png,.jpg,.jpeg,.webp"
                  onChange={(e) => {
                    handleFileChange(e, (filesLoaded) => {
                      executeToolkitActionWithModalFiles(filesLoaded);
                    });
                  }}
                />
              </label>

              <button
                type="button"
                onClick={() => executeToolkitActionWithModalFiles(null)}
                className={cn(
                  "w-full py-2.5 px-4 rounded-lg font-bold text-xs transition-all shadow-xs cursor-pointer",
                  pendingAction.requiresFile 
                    ? "bg-secondary text-muted-foreground border border-border hover:bg-secondary/80" 
                    : "bg-[#0F4C81] text-white hover:bg-[#0C3B65]"
                )}
              >
                {pendingAction.requiresFile ? 'Proceed Without File (Show Notice)' : 'Generate Without File'}
              </button>

              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="w-full py-2 px-4 rounded-lg border border-border text-muted-foreground hover:text-foreground font-semibold text-xs transition-all cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-4">
        {/* Actions panel */}
        <div className="p-4 rounded-xl border border-border bg-card/65 flex flex-col space-y-4">
          <span className="text-[9px] font-black text-muted-foreground uppercase tracking-wider block">Copilot Toolkit</span>
          <div className="space-y-1.5 flex-1">
            {COPILOT_TOOLKIT_ACTIONS.map(action => (
              <button 
                key={action.name}
                onClick={() => setPendingAction(action)}
                className="w-full px-3 py-2.5 rounded-lg text-xs font-bold text-left hover:bg-[#0F4C81]/10 hover:text-primary transition-all flex items-center justify-between border border-border bg-card cursor-pointer"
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
            <div className="flex items-center gap-2">
              {/* Custom Model Selector Dropdown */}
              {(() => {
                const activeModelObj = AVAILABLE_MODELS.find(m => m.id === selectedModel) || AVAILABLE_MODELS[0];
                return (
                  <div className="relative" ref={dropdownRef}>
                    <button
                      type="button"
                      onClick={() => setIsModelDropdownOpen(!isModelDropdownOpen)}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border bg-background hover:bg-secondary/70 text-foreground text-[11px] font-semibold transition-all shadow-xs cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span className="max-w-[110px] truncate">{activeModelObj.name}</span>
                      <span className={cn(
                        "px-1.5 py-0.5 rounded text-[8.5px] font-bold uppercase tracking-wider shrink-0",
                        activeModelObj.tier === 'Free' ? "bg-emerald-500/15 text-emerald-500" : "bg-purple-500/15 text-purple-500"
                      )}>
                        {activeModelObj.provider}
                      </span>
                      <ChevronDown className={cn("h-3 w-3 text-muted-foreground transition-transform duration-200 shrink-0", isModelDropdownOpen && "rotate-180")} />
                    </button>

                    {isModelDropdownOpen && (
                      <div className="absolute right-0 top-full mt-1.5 w-72 max-h-80 overflow-y-auto rounded-xl border border-border bg-card shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150 text-left">
                        <div className="px-2.5 py-1.5 border-b border-border mb-1 flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Select AI Provider Model</span>
                          <span className="text-[9px] text-muted-foreground">{AVAILABLE_MODELS.length} Models</span>
                        </div>

                        <div className="space-y-1">
                          {AVAILABLE_MODELS.map((m) => {
                            const isSelected = m.id === selectedModel;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  setSelectedModel(m.id);
                                  setIsModelDropdownOpen(false);
                                }}
                                className={cn(
                                  "w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer text-left",
                                  isSelected 
                                    ? "bg-primary/10 text-primary border border-primary/20" 
                                    : "hover:bg-secondary text-foreground border border-transparent"
                                )}
                              >
                                <div className="flex flex-col truncate pr-2">
                                  <span className="font-bold truncate">{m.name}</span>
                                  <span className="text-[10px] text-muted-foreground">{m.provider}</span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className={cn(
                                    "px-1.5 py-0.5 rounded text-[9px] font-bold",
                                    m.tier === 'Free' ? "bg-emerald-500/15 text-emerald-500" : "bg-purple-500/15 text-purple-500"
                                  )}>
                                    {m.tier}
                                  </span>
                                  {isSelected && <Check className="h-3.5 w-3.5 text-primary" />}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Custom History Dropdown */}
              <div className="relative" ref={historyDropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsHistoryDropdownOpen(!isHistoryDropdownOpen)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border bg-background hover:bg-secondary/70 text-foreground text-[11px] font-semibold transition-all shadow-xs cursor-pointer"
                >
                  <History className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span className="max-w-[90px] truncate">{activeSessionTitle}</span>
                  <ChevronDown className={cn("h-3 w-3 text-muted-foreground transition-transform duration-200 shrink-0", isHistoryDropdownOpen && "rotate-180")} />
                </button>

                {isHistoryDropdownOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-72 max-h-80 overflow-y-auto rounded-xl border border-border bg-card shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150 text-left">
                    <div className="px-2.5 py-1.5 border-b border-border mb-1 flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Chat History</span>
                      <button
                        type="button"
                        onClick={handleStartNewSession}
                        className="px-2 py-0.5 rounded bg-primary/10 text-primary hover:bg-primary/20 text-[9px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="h-2.5 w-2.5" /> New Chat
                      </button>
                    </div>

                    <div className="space-y-1">
                      {sessionsList.length === 0 ? (
                        <p className="p-3 text-[10px] text-muted-foreground text-center">No past chat sessions found.</p>
                      ) : (
                        sessionsList.map((s) => {
                          const isActive = s.id === activeSessionId;
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => handleSelectSession(s.id, s.title)}
                              className={cn(
                                "w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer text-left border",
                                isActive 
                                  ? "bg-primary/10 text-primary border-primary/20" 
                                  : "hover:bg-secondary text-foreground border-transparent"
                              )}
                            >
                              <div className="flex flex-col truncate pr-2">
                                <span className="font-bold truncate">{s.title}</span>
                                <span className="text-[9px] text-muted-foreground">
                                  {new Date(s.updated_at).toLocaleDateString()} at {new Date(s.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                              {isActive && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button 
                onClick={handleStartNewSession}
                className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-all cursor-pointer"
                title="Start new chat session"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4 text-xs">
            {messages.map(msg => (
              <div key={msg.id} className={cn("flex gap-3 items-start max-w-[85%]", msg.role === 'assistant' ? "mr-auto text-left" : "ml-auto flex-row-reverse text-right")}>
                <div className={cn("h-7 w-7 rounded-full flex items-center justify-center border shrink-0 text-[10px] font-bold", msg.role === 'assistant' ? 'bg-primary/10 text-primary border-primary/20':'bg-secondary text-muted-foreground border-border')}>
                  {msg.role === 'assistant' ? <Sparkles className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />}
                </div>
                <div className={cn("p-3 rounded-xl leading-relaxed border shadow-sm whitespace-pre-line", msg.role === 'assistant' ? 'bg-secondary/35 text-foreground border-border/80 rounded-tl-none':'bg-[#0F4C81] text-white border-[#0F4C81] rounded-tr-none')}>
                  {msg.content}

                  {/* Render Download PDF Card if message has document */}
                  {msg.hasDocument && msg.document && (
                    <div className="mt-3 p-3 rounded-lg border border-primary/30 bg-primary/10 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2 truncate">
                        <FileText className="h-5 w-5 text-primary shrink-0" />
                        <div className="truncate text-left">
                          <p className="font-bold text-foreground truncate">{msg.document.filename}</p>
                          <p className="text-[10px] text-muted-foreground">PDF Document Ready</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDownloadPDF(msg.document!.filename, msg.document!.data, msg.document!.mimeType)}
                        className="px-3 py-1.5 rounded-md bg-[#0F4C81] text-white hover:bg-[#0C3B65] font-semibold text-[11px] flex items-center gap-1.5 shrink-0 shadow-xs cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download PDF
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex gap-3 items-start max-w-[85%] mr-auto text-left animate-pulse">
                <div className="h-7 w-7 rounded-full flex items-center justify-center border shrink-0 text-[10px] font-bold bg-primary/10 text-primary border-primary/20">
                  <Sparkles className="h-3.5 w-3.5 animate-spin" />
                </div>
                <div className="p-3 rounded-xl leading-relaxed border shadow-sm bg-secondary/35 text-muted-foreground border-border/80 rounded-tl-none italic">
                  Agent querying database, synthesizing report, and generating PDF document...
                </div>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          <form onSubmit={e => { e.preventDefault(); handleSend(inputVal); }} className="relative border-t border-border pt-3">
            {/* Multi-file attachment preview badges */}
            {attachedFiles.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2 max-h-24 overflow-y-auto">
                {attachedFiles.map((f, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-primary/20 bg-primary/5 text-[11px] font-semibold text-primary shadow-xs">
                    <FileText className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span className="truncate max-w-[130px]">{f.file.name}</span>
                    <span className="text-[9px] opacity-70">({(f.file.size / 1024).toFixed(0)} KB)</span>
                    <button 
                      type="button"
                      onClick={() => removeAttachedFile(idx)}
                      className="text-muted-foreground hover:text-foreground p-0.5 ml-0.5 cursor-pointer"
                      title="Remove file"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <input 
              type="file" 
              multiple
              ref={fileInputRef} 
              onChange={(e) => handleFileChange(e)} 
              className="hidden" 
              accept=".pdf,.docx,.doc,.txt,.md,.json,.csv,.png,.jpg,.jpeg,.webp"
            />

            <div className="relative flex items-center">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute left-3.5 p-1 rounded text-muted-foreground hover:text-primary hover:bg-secondary transition-all cursor-pointer"
                title="Attach files (PDF, DOCX, TXT, Images)"
              >
                <Paperclip className="h-4 w-4" />
              </button>

              <input 
                type="text" 
                placeholder={attachedFiles.length > 0 ? `Ask a question about ${attachedFiles.length} attached file(s)...` : "Ask Copilot or type action..."} 
                value={inputVal}
                onChange={e => setInputVal(e.target.value)}
                className="w-full pl-11 pr-20 py-2.5 text-xs rounded-lg border border-border bg-background focus:outline-none"
              />
              <button
                type="button"
                onClick={handleVoiceInput}
                className={cn(
                  'absolute right-10 p-1 rounded border transition-all cursor-pointer',
                  isListening
                    ? 'bg-red-500 text-white border-red-500'
                    : 'bg-secondary text-muted-foreground border-border hover:text-foreground'
                )}
                title={isListening ? 'Stop voice capture' : 'Capture voice'}
              >
                {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              </button>
              <button type="submit" className="absolute right-2 p-1 rounded bg-[#0F4C81] text-white hover:bg-[#0C3B65] cursor-pointer">
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
            {voiceError && (
              <p className="mt-2 text-[10px] font-semibold text-red-500">{voiceError}</p>
            )}
          </form>
        </div>

        {/* Status panel */}
        <div className="p-4 rounded-xl border border-border bg-card/65 flex flex-col space-y-4">
          <span className="text-[9px] font-black text-muted-foreground uppercase tracking-wider block">Copilot Telemetry</span>
          <div className="space-y-3 flex-1 text-xs">
            <div className="p-3 rounded-lg border border-border bg-background/50 space-y-1">
              <div className="flex items-center justify-between text-[10px] text-muted-foreground font-semibold">
                <span>Database Sync Status</span>
                <span className="text-emerald-500 font-bold">Reflected</span>
              </div>
              <p className="text-[11px] font-bold text-foreground">PostgreSQL 16 Schema</p>
            </div>

            <div className="p-3 rounded-lg border border-border bg-background/50 space-y-1">
              <div className="flex items-center justify-between text-[10px] text-muted-foreground font-semibold">
                <span>Active Safety Rules</span>
                <span className="text-primary font-bold">RBAC Strict</span>
              </div>
              <p className="text-[11px] font-bold text-foreground">SELECT Read-Only</p>
            </div>

            <div className="p-3 rounded-lg border border-border bg-background/50 space-y-1">
              <div className="flex items-center justify-between text-[10px] text-muted-foreground font-semibold">
                <span>Multi-File Engine</span>
                <span className="text-blue-500 font-bold">PDF, DOCX, TXT</span>
              </div>
              <p className="text-[11px] font-bold text-foreground">PyMuPDF & Docx</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
