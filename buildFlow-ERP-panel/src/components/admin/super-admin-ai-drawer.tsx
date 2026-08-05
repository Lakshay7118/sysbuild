'use client';

import React, { useState, useRef, useEffect } from 'react';
import { 
  Sparkles, Send, RefreshCw, Cpu, User, ArrowRight, Paperclip, FileText, X, Download, ChevronDown, Check, History, Plus, Mic, MicOff
} from 'lucide-react';
import { cn } from '@/lib/utils';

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

interface SuperAdminAiDrawerProps {
  isOpen: boolean;
  onClose: () => void;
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

const ADMIN_TOOLKIT_ACTIONS = [
  {
    name: 'Revenue Audit',
    prompt: 'Analyze all active subscriptions and transaction records in the database. Calculate Platform Monthly Recurring Revenue (MRR), total transaction counts, and subscription plan distribution. Convert this audit into a PDF document using the generate_pdf_document tool.'
  },
  {
    name: 'Signups & Growth',
    prompt: 'Audit tenant registration statistics. Summarize company signups grouped by registration date, plan tier, and subscription status (active vs suspended). Convert this trend report into a PDF document using the generate_pdf_document tool.'
  },
  {
    name: 'DB Health Check',
    prompt: 'Perform a system-wide database inspection. Get schemas and record counts for all registered tables. Identify the largest tables in the schema and check relationships. Convert this schema health summary into a PDF document using the generate_pdf_document tool.'
  },
  {
    name: 'Workspace Audit',
    prompt: 'Evaluate activity metrics across all tenant workspaces. Summarize total projects, tasks, site logs, and issue tickets registered per company. Convert this activity audit into a PDF document using the generate_pdf_document tool.'
  }
];

export function SuperAdminAiDrawer({ isOpen, onClose }: SuperAdminAiDrawerProps) {
  const [selectedModel, setSelectedModel] = useState('groq/llama-3.3-70b-versatile');
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<Array<{ file: File; base64: string }>>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const modelDropdownRef = useRef<HTMLDivElement | null>(null);
  const historyDropdownRef = useRef<HTMLDivElement | null>(null);

  // Persistent session states scoped to is_admin_portal = true
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [activeSessionTitle, setActiveSessionTitle] = useState<string>("New Session");
  const [sessionsList, setSessionsList] = useState<Array<{ id: string; title: string; created_at: string; updated_at: string }>>([]);
  const [isHistoryDropdownOpen, setIsHistoryDropdownOpen] = useState(false);

  // Toolkit modal option state
  const [pendingAction, setPendingAction] = useState<{ name: string; prompt: string; requiresFile?: boolean } | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: '1', role: 'assistant', content: 'Hello! Welcome to the Super Admin AI Command Console. Choose one of the SaaS audits below to run database health checks, evaluate plans distribution, or monitor signups.' }
  ]);

  const [inputVal, setInputVal] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modelDropdownRef.current && !modelDropdownRef.current.contains(event.target as Node)) {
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
      if (typeof window !== 'undefined') {
        const storedUserStr = localStorage.getItem('buildflow_user');
        if (storedUserStr) {
          try {
            const parsedUser = JSON.parse(storedUserStr);
            if (parsedUser?.id) storedUserId = parsedUser.id;
          } catch (e) {}
        }
      }
      
      const queryParams = new URLSearchParams();
      queryParams.append('is_admin_portal', 'true');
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
    if (isOpen) {
      fetchSessions();
    }
  }, [isOpen]);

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
            { id: '1', role: 'assistant', content: 'Hello! Welcome to the Super Admin AI Command Console. Choose one of the SaaS audits below to run database health checks, evaluate plans distribution, or monitor signups.' }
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
      if (typeof window !== 'undefined') {
        const storedUserStr = localStorage.getItem('buildflow_user');
        if (storedUserStr) {
          try {
            const parsedUser = JSON.parse(storedUserStr);
            if (parsedUser?.id) storedUserId = parsedUser.id;
          } catch (e) {}
        }
      }

      const res = await fetch('http://localhost:8000/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenant_id: '', // Super admin queries globally cross-tenant
          user_id: storedUserId,
          user_role: 'SUPER_ADMIN',
          is_admin_portal: true
        })
      });
      
      if (res.ok) {
        const data = await res.json();
        setActiveSessionId(data.id);
        setActiveSessionTitle(data.title);
        setMessages([
          { id: '1', role: 'assistant', content: 'Hello! Welcome to the Super Admin AI Command Console. Choose one of the SaaS audits below to run database health checks, evaluate plans distribution, or monitor signups.' }
        ]);
        fetchSessions();
      }
    } catch (e) {
      console.error('Failed to create new session:', e);
    } finally {
      setIsLoading(false);
    }
  };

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
      let storedUserId = '';
      if (typeof window !== 'undefined') {
        const storedUserStr = localStorage.getItem('buildflow_user');
        if (storedUserStr) {
          try {
            const parsedUser = JSON.parse(storedUserStr);
            if (parsedUser?.id) storedUserId = parsedUser.id;
          } catch (e) {}
        }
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
          user_role: 'SUPER_ADMIN',
          tenant_id: '', // Global scope
          user_id: storedUserId,
          model: selectedModel,
          history: historyPayload,
          files: filesPayload,
          session_id: activeSessionId,
          is_admin_portal: true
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
        content: `Error contacting AI Admin Copilot: ${err.message || 'Server unreachable'}`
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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-40 w-[420px] bg-card border-l border-border shadow-2xl flex flex-col justify-between overflow-hidden animate-in slide-in-from-right duration-300">
      
      {/* Toolkit Document Option Modal (Internal to Drawer) */}
      {pendingAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm p-6 rounded-xl border border-border bg-card shadow-2xl space-y-5 text-left">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary animate-pulse" />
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
              Would you like to attach extra context document(s) (PDF, Word, Text, Image) to include in this Platform Report?
            </p>

            <div className="space-y-3">
              <label className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg border border-dashed border-primary/40 bg-primary/5 hover:bg-primary/10 text-primary font-bold text-xs cursor-pointer transition-all">
                <Paperclip className="h-4 w-4" />
                <span>Upload Documents & Generate</span>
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
                className="w-full py-2.5 px-4 rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] font-bold text-xs transition-all shadow-xs cursor-pointer"
              >
                Generate Without File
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

      {/* Drawer Header */}
      <div className="p-4 border-b border-border flex items-center justify-between bg-card">
        <div className="flex items-center gap-2">
          <Cpu className="h-5 w-5 text-primary animate-pulse shrink-0" />
          <div className="text-left">
            <h4 className="text-xs font-black text-foreground uppercase tracking-wider">Super Admin AI Drawer</h4>
            <span className="text-[9px] text-muted-foreground block leading-none mt-0.5">SaaS Platform Heuristics active</span>
          </div>
        </div>
        <button 
          onClick={onClose}
          className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-all cursor-pointer"
          title="Close AI Drawer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Drawer Configuration Controls */}
      <div className="px-4 py-2 border-b border-border bg-secondary/25 flex items-center justify-between gap-2">
        {/* Model Selector */}
        <div className="relative" ref={modelDropdownRef}>
          <button
            type="button"
            onClick={() => setIsModelDropdownOpen(!isModelDropdownOpen)}
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg border border-border bg-background hover:bg-secondary/70 text-foreground text-[10px] font-semibold transition-all shadow-xs cursor-pointer shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5 text-primary shrink-0" />
            <span className="max-w-[70px] truncate">
              {AVAILABLE_MODELS.find(m => m.id === selectedModel)?.name || 'Llama 3.3'}
            </span>
            <span className={cn(
              "px-1 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider shrink-0",
              (AVAILABLE_MODELS.find(m => m.id === selectedModel)?.tier === 'Free') 
                ? "bg-emerald-500/15 text-emerald-500 border border-emerald-500/10" 
                : "bg-purple-500/15 text-purple-500 border border-purple-500/10"
            )}>
              {AVAILABLE_MODELS.find(m => m.id === selectedModel)?.provider || 'Groq'}
            </span>
            <ChevronDown className={cn("h-3 w-3 text-muted-foreground transition-transform duration-200 shrink-0", isModelDropdownOpen && "rotate-180")} />
          </button>

          {isModelDropdownOpen && (
            <div className="absolute left-0 top-full mt-1.5 w-72 max-h-80 overflow-y-auto rounded-xl border border-border bg-card shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150 text-left">
              <div className="px-2.5 py-1.5 border-b border-border mb-1 flex items-center justify-between">
                <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Select AI Model Provider</span>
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
                        "w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer text-left border",
                        isSelected 
                          ? "bg-primary/10 text-primary border-primary/20" 
                          : "hover:bg-secondary text-foreground border-transparent"
                      )}
                    >
                      <div className="flex flex-col truncate pr-2">
                        <span className="font-bold truncate text-[11px]">{m.name}</span>
                        <span className="text-[9px] text-muted-foreground">{m.provider}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className={cn(
                          "px-1.5 py-0.5 rounded text-[9px] font-bold",
                          m.tier === 'Free' ? "bg-emerald-500/15 text-emerald-500" : "bg-purple-500/15 text-purple-500"
                        )}>
                          {m.tier}
                        </span>
                        {isSelected && <Check className="h-3 w-3 text-primary shrink-0" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* History Dropdown */}
        <div className="relative" ref={historyDropdownRef}>
          <button
            type="button"
            onClick={() => setIsHistoryDropdownOpen(!isHistoryDropdownOpen)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border bg-background hover:bg-secondary/70 text-foreground text-[10px] font-semibold transition-all shadow-xs cursor-pointer"
          >
            <History className="h-3.5 w-3.5 text-primary shrink-0" />
            <span className="max-w-[70px] truncate">{activeSessionTitle}</span>
            <ChevronDown className={cn("h-3 w-3 text-muted-foreground transition-transform duration-200 shrink-0", isHistoryDropdownOpen && "rotate-180")} />
          </button>

          {isHistoryDropdownOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-64 max-h-80 overflow-y-auto rounded-xl border border-border bg-card shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150 text-left">
              <div className="px-2.5 py-1.5 border-b border-border mb-1 flex items-center justify-between">
                <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Chat Sessions</span>
                <button
                  type="button"
                  onClick={handleStartNewSession}
                  className="px-1.5 py-0.5 rounded bg-primary/10 text-primary hover:bg-primary/20 text-[9px] font-bold flex items-center gap-0.5 cursor-pointer"
                >
                  <Plus className="h-2.5 w-2.5" /> New
                </button>
              </div>

              <div className="space-y-1">
                {sessionsList.length === 0 ? (
                  <p className="p-3 text-[10px] text-muted-foreground text-center">No admin sessions.</p>
                ) : (
                  sessionsList.map((s) => {
                    const isActive = s.id === activeSessionId;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSelectSession(s.id, s.title)}
                        className={cn(
                          "w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer text-left border",
                          isActive 
                            ? "bg-primary/10 text-primary border-primary/20" 
                            : "hover:bg-secondary text-foreground border-transparent"
                        )}
                      >
                        <span className="font-bold truncate pr-1">{s.title}</span>
                        {isActive && <Check className="h-3 w-3 text-primary shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Clear/Reset Button */}
        <button 
          onClick={handleStartNewSession}
          className="p-1 rounded-lg border border-border hover:bg-secondary text-muted-foreground hover:text-foreground transition-all cursor-pointer"
          title="New Chat Session"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Drawer Chat Body & Message Logs */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs bg-background/50">
        {messages.map(msg => (
          <div key={msg.id} className={cn("flex gap-2 items-start max-w-[90%]", msg.role === 'assistant' ? "mr-auto text-left" : "ml-auto flex-row-reverse text-right")}>
            <div className={cn("h-6.5 w-6.5 rounded-full flex items-center justify-center border shrink-0 text-[9px] font-bold", msg.role === 'assistant' ? 'bg-primary/10 text-primary border-primary/20':'bg-secondary text-muted-foreground border-border')}>
              {msg.role === 'assistant' ? <Sparkles className="h-3 w-3" /> : <User className="h-3 w-3" />}
            </div>
            <div className={cn("p-2.5 rounded-xl leading-relaxed border shadow-xs whitespace-pre-line text-[11px]", msg.role === 'assistant' ? 'bg-card text-foreground border-border rounded-tl-none':'bg-[#0F4C81] text-white border-[#0F4C81] rounded-tr-none')}>
              {msg.content}

              {/* Render Download PDF Card inside Chat Bubble */}
              {msg.hasDocument && msg.document && (
                <div className="mt-2.5 p-2 rounded-lg border border-primary/30 bg-primary/5 flex items-center justify-between gap-2 text-[10px]">
                  <div className="flex items-center gap-1.5 truncate">
                    <FileText className="h-4 w-4 text-primary shrink-0" />
                    <span className="font-bold text-foreground truncate">{msg.document.filename}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadPDF(msg.document!.filename, msg.document!.data, msg.document!.mimeType)}
                    className="px-2.5 py-1 rounded bg-[#0F4C81] text-white hover:bg-[#0C3B65] font-bold text-[9px] flex items-center gap-1 shrink-0 shadow-xs cursor-pointer animate-pulse"
                  >
                    <Download className="h-3 w-3" /> Download
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex gap-2 items-start max-w-[90%] mr-auto text-left animate-pulse">
            <div className="h-6.5 w-6.5 rounded-full flex items-center justify-center border shrink-0 bg-primary/10 text-primary border-primary/20">
              <Sparkles className="h-3 w-3 animate-spin" />
            </div>
            <div className="p-2.5 rounded-xl leading-relaxed border shadow-xs bg-card text-muted-foreground border-border rounded-tl-none text-[11px] italic">
              Compiling database telemetry and generating admin report...
            </div>
          </div>
        )}
        <div ref={chatBottomRef} />
      </div>

      {/* Drawer Action Panel & Input Box */}
      <div className="p-3 border-t border-border bg-card">
        
        {/* Quick Admin Actions Pills */}
        <div className="grid grid-cols-2 gap-1.5 mb-3">
          {ADMIN_TOOLKIT_ACTIONS.map(act => (
            <button
              key={act.name}
              onClick={() => setPendingAction(act)}
              className="py-1.5 px-2 rounded-lg border border-border bg-background hover:bg-primary/5 hover:text-primary text-[10px] font-bold text-left flex items-center justify-between gap-1 transition-all cursor-pointer truncate"
            >
              <span className="truncate">{act.name}</span>
              <ArrowRight className="h-3 w-3 text-primary shrink-0" />
            </button>
          ))}
        </div>

        {/* Attachment badge list */}
        {attachedFiles.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
            {attachedFiles.map((f, idx) => (
              <div key={idx} className="flex items-center gap-1 px-2 py-0.5 rounded-md border border-primary/20 bg-primary/5 text-[10px] font-semibold text-primary">
                <FileText className="h-3 w-3 text-primary shrink-0" />
                <span className="truncate max-w-[110px]">{f.file.name}</span>
                <button 
                  type="button" 
                  onClick={() => removeAttachedFile(idx)}
                  className="text-muted-foreground hover:text-foreground p-0.5 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={e => { e.preventDefault(); handleSend(inputVal); }} className="relative flex items-center">
          <input 
            type="file" 
            multiple
            ref={fileInputRef} 
            onChange={(e) => handleFileChange(e)} 
            className="hidden" 
            accept=".pdf,.docx,.doc,.txt,.md,.json,.csv,.png,.jpg,.jpeg,.webp"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="absolute left-2.5 p-1 rounded text-muted-foreground hover:text-primary hover:bg-secondary transition-all cursor-pointer"
            title="Attach administrative file"
          >
            <Paperclip className="h-3.5 w-3.5" />
          </button>

          <input 
            type="text" 
            placeholder={attachedFiles.length > 0 ? "Ask a question..." : "Enter admin query..."}
            value={inputVal}
            onChange={e => setInputVal(e.target.value)}
            className="w-full pl-9 pr-16 py-2 rounded-lg border border-border bg-background focus:outline-none text-xs"
          />

          <button
            type="button"
            onClick={handleVoiceInput}
            className={cn(
              'absolute right-8 p-1 rounded border transition-all cursor-pointer',
              isListening
                ? 'bg-red-500 text-white border-red-500'
                : 'bg-secondary text-muted-foreground border-border hover:text-foreground'
            )}
            title={isListening ? 'Stop voice capture' : 'Capture voice'}
          >
            {isListening ? <MicOff className="h-3 w-3" /> : <Mic className="h-3 w-3" />}
          </button>

          <button 
            type="submit" 
            className="absolute right-1.5 p-1 rounded bg-[#0F4C81] text-white hover:bg-[#0C3B65] cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
        {voiceError && (
          <p className="mt-1.5 text-[9px] font-semibold text-red-500 text-left">{voiceError}</p>
        )}
      </div>
    </div>
  );
}
