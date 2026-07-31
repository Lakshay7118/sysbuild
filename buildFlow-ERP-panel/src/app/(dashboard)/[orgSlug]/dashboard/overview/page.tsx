'use client';

import React, { useEffect, useState } from 'react';
import { useErpStore } from '@/store/useErpStore';
import { useParams } from 'next/navigation';
import {
  TrendingUp,
  Plus,
  Users,
  Target,
  BarChart3,
  Calendar,
  Briefcase,
  FileCheck,
  CheckCircle,
  HelpCircle,
  PlusCircle,
  Check,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Laptop,
  Phone,
  HardHat,
  ShoppingCart,
  Wrench,
  Receipt,
  Layers,
  AlertTriangle,
  FolderArchive,
  UserCheck,
  FileSpreadsheet,
  CheckCircle2,
  CalendarDays,
  XCircle,
  AlertCircle,
  Activity,
  FileText,
  Sparkles,
  Send
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  Legend
} from 'recharts';
import { cn, formatCurrency } from '@/lib/utils';

const getProjectDisplayName = (name: string) => name.replace(/^Opportunity:\s*/i, '').trim() || name;

export default function ErpDashboard() {
  const params = useParams();
  const [mounted, setMounted] = useState(false);
  const slug = params.orgSlug as string || 'buildco';
  const companyId = slug === 'apex' ? 'comp_apex' : 'comp_buildco';

  useEffect(() => {
    setMounted(true);
  }, []);

  // Zustand Store states
  const {
    projects,
    activeProjectId,
    boqItems,
    planningTasks,
    procurementRequests,
    inventory,
    siteLogs,
    issueTickets,
    invoices,
    expenses,
    employees,
    approveProcurementRequest,
    rejectProcurementRequest
  } = useErpStore();

  // Filter projects for this company
  const companyProjects = projects.filter((p) => p.companyId === companyId);
  
  // Find current project based on activeProjectId selected context in topbar
  const project = projects.find((p) => p.id === activeProjectId && p.companyId === companyId) || companyProjects[0];

  // AI Chat states
  const [chatMessages, setChatMessages] = useState<Array<{ id: string; role: 'user' | 'assistant'; content: string; date: string }>>([]);
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // Initialize chat logs when active project changes
  useEffect(() => {
    if (project) {
      setChatMessages([
        {
          id: 'welcome',
          role: 'assistant',
          content: `Hello! I am your BuildFlow AI Copilot. I've analyzed the real-time ERP data for **${getProjectDisplayName(project.name)}**. Ask me anything about budget spend, planning schedules, site labor logs, or logistics!`,
          date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
  }, [project?.id]);

  if (!project) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center bg-card rounded-xl border border-border">
        <AlertTriangle className="h-10 w-10 text-amber-500 mb-3" />
        <h3 className="text-base font-bold text-foreground">No active project found</h3>
        <p className="text-xs text-muted-foreground mt-1">Please select or create a project to load the ERP system dashboard.</p>
      </div>
    );
  }

  // 1. Dynamic Calculations: Financials
  const displayProjectName = getProjectDisplayName(project.name);
  const projectBudget = project.budget;
  const projectEstCost = project.estimatedCost;
  const projectActualCost = project.actualCost;
  const spendPercentage = projectBudget > 0 ? Math.round((projectActualCost / projectBudget) * 100) : 0;

  // 2. Dynamic Calculations: BOQ (Bill of Quantities)
  const projectBoqs = boqItems.filter((item) => item.projectId === project.id);
  const totalBoqValue = projectBoqs.reduce((sum, item) => sum + item.total, 0);
  const approvedBoqCount = projectBoqs.filter((item) => item.status === 'APPROVED').length;

  // 3. Dynamic Calculations: Tasks & Milestones
  const projectTasks = planningTasks.filter((t) => t.projectId === project.id);
  const totalTasksCount = projectTasks.length;
  const completedTasksCount = projectTasks.filter((t) => t.status === 'DONE').length;
  const taskProgressPercent = totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 0;
  
  // 4. Dynamic Calculations: Procurement & Material tracking
  const projectProcurements = procurementRequests.filter((pr) => pr.projectId === project.id);
  const totalApprovedPOValue = projectProcurements
    .filter((pr) => pr.status === 'APPROVED' || pr.status === 'ORDERED' || pr.status === 'DELIVERED')
    .reduce((sum, pr) => sum + pr.cost, 0);
  const pendingProcurementRequests = projectProcurements.filter((pr) => pr.status === 'PENDING_APPROVAL');
  const pendingProcurementCount = pendingProcurementRequests.length;

  // 5. Dynamic Calculations: Site Logs & Labor headcount
  const projectLogs = siteLogs.filter((sl) => sl.projectId === project.id);
  const sortedLogs = [...projectLogs].sort((a, b) => b.date.localeCompare(a.date));
  const latestSiteLog = sortedLogs[0];
  const activeLaborHeadcount = latestSiteLog ? latestSiteLog.laborCount : 0;
  const currentSafetyScore = latestSiteLog ? latestSiteLog.safetyScore : 95;

  // 6. Dynamic Calculations: Site Issues
  const projectIssues = issueTickets.filter((ticket) => ticket.projectId === project.id);
  const openIssues = projectIssues.filter((ticket) => ticket.status === 'OPEN');
  const criticalIssuesCount = openIssues.filter((t) => t.severity === 'CRITICAL').length;

  // Recharts Chart Data 1: Budget vs Estimate vs Actual Cost
  const financialComparisonData = [
    { name: 'Total Budget', Amount: projectBudget },
    { name: 'Estimated Cost', Amount: projectEstCost },
    { name: 'Actual Cost spend', Amount: projectActualCost }
  ];

  // Recharts Chart Data 2: Site Labor Attendance trend (last few logs)
  const laborAttendanceTrend = [...projectLogs]
    .reverse() // show oldest to newest
    .slice(-7) // show last 7 logs
    .map((log) => ({
      date: new Date(log.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      'Labor Headcount': log.laborCount,
      'Safety Score': log.safetyScore
    }));

  // Handle Interactive Chat Message Submission
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg = chatInput.trim();
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    setChatMessages((prev) => [
      ...prev,
      { id: `user_${Date.now()}`, role: 'user', content: userMsg, date: time }
    ]);
    setChatInput('');
    setIsTyping(true);

    setTimeout(() => {
      let reply = '';
      const query = userMsg.toLowerCase();

      if (query.includes('budget') || query.includes('cost') || query.includes('spend') || query.includes('finance')) {
        reply = `Budget breakdown for **${displayProjectName}**:\n\n` +
          `• **Total Allocated Budget**: ${formatCurrency(projectBudget)}\n` +
          `• **Estimated Cost at Completion**: ${formatCurrency(projectEstCost)}\n` +
          `• **Actual Spending to Date**: ${formatCurrency(projectActualCost)} (${spendPercentage}% utilized)\n` +
          `• **Remaining Balance**: ${formatCurrency(projectBudget - projectActualCost)}\n\n` +
          `${spendPercentage > 90 ? '⚠️ High expenditure alert! We are nearing budget capacity.' : '✅ Financial allocations are currently within safe thresholds.'}`;
      } else if (query.includes('task') || query.includes('schedule') || query.includes('progress') || query.includes('milestone')) {
        const criticalTasks = projectTasks.filter((t) => t.isCriticalPath && t.status !== 'DONE');
        reply = `Schedule status for **${displayProjectName}**:\n\n` +
          `• **Task Progress**: ${completedTasksCount} of ${totalTasksCount} tasks complete (${taskProgressPercent}% completion rate).\n` +
          `• **Status Class**: Project is currently categorized as **${project.status}**.\n` +
          `• **Pending Critical Path items**: ${criticalTasks.length > 0 ? criticalTasks.map(t => `"${t.title}"`).join(', ') : 'None.'}\n\n` +
          `Next milestone target is **"${project.milestones.find(m => !m.completed)?.title || 'All Complete'}"** set for **${project.milestones.find(m => !m.completed)?.dueDate || 'N/A'}**.`;
      } else if (query.includes('procurement') || query.includes('material') || query.includes('inventory') || query.includes('order')) {
        reply = `Logistics & Material summary for **${displayProjectName}**:\n\n` +
          `• **Signed-off Purchase Value**: ${formatCurrency(totalApprovedPOValue)}\n` +
          `• **POs Awaiting Authorization**: ${pendingProcurementCount} pending sign-off(s).\n\n` +
          `${pendingProcurementCount > 0 ? `⚠️ Attention: Material orders for **${pendingProcurementRequests.map(r => r.itemName).join(', ')}** need approval in the procurement desk to prevent work stoppage.` : '✅ All requested materials are approved or delivered.'}`;
      } else if (query.includes('labor') || query.includes('headcount') || query.includes('worker') || query.includes('safety') || query.includes('weather')) {
        reply = `Site Operations status for **${displayProjectName}**:\n\n` +
          `• **Personnel On Site**: ${activeLaborHeadcount} workers active today.\n` +
          `• **Safety Index**: ${currentSafetyScore}/100 rating.\n` +
          `• **Reported Weather**: Logged as ${latestSiteLog?.weather || 'Sunny'}.\n` +
          `• **DPR Summary**: *"${latestSiteLog?.progressDescription || 'No description logged.'}"*`;
      } else if (query.includes('issue') || query.includes('ticket') || query.includes('risk')) {
        reply = `Site issue logs for **${displayProjectName}**:\n\n` +
          `• **Unresolved site issues**: ${openIssues.length} active.\n` +
          `• **Critical blockers**: ${criticalIssuesCount} severe tickets.\n` +
          `• **Current Project Risk**: classified as **${project.risk}**.\n\n` +
          `${openIssues.length > 0 ? `⚠️ Top Blocker: "${openIssues[0].title}" (${openIssues[0].severity} severity) is logged open.` : '✅ Clean report. No active blocks recorded.'}`;
      } else {
        reply = `I've compiled a brief analysis for **${displayProjectName}**:\n\n` +
          `• **Overall Completion**: ${project.progress}% &bull; **Status**: ${project.status} &bull; **Risk**: ${project.risk}\n` +
          `• **Financials**: Spent ${formatCurrency(projectActualCost)} of ${formatCurrency(projectBudget)} (${spendPercentage}%).\n` +
          `• **Site Health**: ${openIssues.length} unresolved issue ticket(s).\n\n` +
          `You can type specific queries regarding "budget", "schedule", "procurement", or "labor" to inspect further metrics.`;
      }

      setChatMessages((prev) => [
        ...prev,
        {
          id: `assistant_${Date.now()}`,
          role: 'assistant',
          content: reply,
          date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      setIsTyping(false);
    }, 750);
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in-50 duration-300">
      
      {/* 1. PROJECT HEADER DETAILS */}
      <div className="p-6 rounded-2xl border border-border bg-card shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
        {/* Decorative background grid pattern */}
        <div className="absolute inset-0 bg-grid-pattern opacity-5 pointer-events-none" />
        
        <div className="space-y-3 relative z-10 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-black px-2 py-0.5 rounded bg-primary/10 text-primary uppercase tracking-wider border border-primary/20">
              {project.code}
            </span>
            <span className={cn(
              "text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider border",
              project.status === 'RUNNING' ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" :
              project.status === 'DELAYED' ? "bg-red-500/10 text-red-600 border-red-500/20" :
              project.status === 'PLANNING' ? "bg-amber-500/10 text-amber-600 border-amber-500/20" :
              "bg-secondary text-muted-foreground border-border"
            )}>
              Project: {project.status}
            </span>
            {project.risk === 'HIGH' && (
              <span className="text-[10px] font-black px-2 py-0.5 rounded bg-red-500/20 text-red-600 border border-red-500/30 animate-pulse flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" /> High Risk
              </span>
            )}
          </div>
          <div>
            <h1 className="text-2xl font-black text-foreground tracking-tight flex items-center gap-2">
              <Briefcase className="h-6 w-6 text-primary" /> {displayProjectName}
            </h1>
            <p className="text-xs text-muted-foreground mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-medium">
              <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-muted-foreground" /> {project.location}</span>
              <span className="flex items-center gap-1"><UserCheck className="h-3.5 w-3.5 text-muted-foreground" /> Client: <strong>{project.client}</strong></span>
              <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-muted-foreground" /> PM: <strong>{project.manager}</strong></span>
            </p>
          </div>
        </div>

        {/* Project progress summary card */}
        <div className="flex items-center gap-4 bg-secondary/10 dark:bg-card border border-border/80 rounded-xl p-4.5 min-w-[240px] md:self-stretch justify-between relative z-10">
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Project Completion</span>
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-black text-foreground tracking-tight">{project.progress}%</span>
              <span className="text-[10px] font-semibold text-muted-foreground">overall</span>
            </div>
            <div className="w-36 bg-secondary dark:bg-muted rounded-full h-2 overflow-hidden border border-border">
              <div 
                className="bg-gradient-to-r from-primary to-emerald-500 h-full rounded-full transition-all duration-500" 
                style={{ width: `${project.progress}%` }} 
              />
            </div>
          </div>
          
          <div className="relative flex items-center justify-center">
            {/* Visual Mini Radial */}
            <svg className="w-14 h-14 transform -rotate-90">
              <circle cx="28" cy="28" r="22" className="stroke-secondary dark:stroke-muted fill-none" strokeWidth="4" />
              <circle 
                cx="28" 
                cy="28" 
                r="22" 
                className="stroke-primary fill-none transition-all duration-500" 
                strokeWidth="4" 
                strokeDasharray={138} 
                strokeDashoffset={138 - (138 * project.progress) / 100}
                strokeLinecap="round"
              />
            </svg>
            <span className="absolute text-[10px] font-black text-foreground">{project.progress}%</span>
          </div>
        </div>
      </div>

      {/* 2. ERP KPI WIDGETS GRID */}
      <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
        
        {/* KPI 1: Budget Utilization */}
        <div className="p-4 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between hover:border-primary/30 transition-all">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[9px] font-bold uppercase tracking-wider">Financial Spend</span>
            <Receipt className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-3 space-y-1">
            <h3 className="text-base font-black text-foreground tracking-tight">{formatCurrency(projectActualCost)}</h3>
            <div className="flex items-center justify-between text-[9px]">
              <span className="text-muted-foreground">Budget: {formatCurrency(projectBudget)}</span>
              <span className={cn(
                "font-bold px-1 py-0.5 rounded",
                spendPercentage > 90 ? "bg-red-500/10 text-red-600 border border-red-500/20" : "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
              )}>
                {spendPercentage}% Used
              </span>
            </div>
          </div>
        </div>

        {/* KPI 2: BOQ Value */}
        <div className="p-4 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between hover:border-primary/30 transition-all">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[9px] font-bold uppercase tracking-wider">BOQ Valuation</span>
            <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-3 space-y-1">
            <h3 className="text-base font-black text-foreground tracking-tight">{formatCurrency(totalBoqValue)}</h3>
            <div className="flex items-center justify-between text-[9px]">
              <span className="text-muted-foreground">Items: {projectBoqs.length}</span>
              <span className="bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 font-bold px-1 py-0.5 rounded">
                {approvedBoqCount} Appr.
              </span>
            </div>
          </div>
        </div>

        {/* KPI 3: Task Delivery */}
        <div className="p-4 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between hover:border-primary/30 transition-all">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[9px] font-bold uppercase tracking-wider">Task Delivery</span>
            <CheckCircle className="h-4 w-4 text-blue-500" />
          </div>
          <div className="mt-3 space-y-1">
            <h3 className="text-base font-black text-foreground tracking-tight">
              {completedTasksCount} / {totalTasksCount}
            </h3>
            <div className="flex items-center justify-between text-[9px]">
              <span className="text-muted-foreground">Completion Rate</span>
              <span className="bg-blue-500/10 text-blue-600 border border-blue-500/20 font-bold px-1 py-0.5 rounded">
                {taskProgressPercent}% Done
              </span>
            </div>
          </div>
        </div>

        {/* KPI 4: Material Procurement */}
        <div className="p-4 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between hover:border-primary/30 transition-all">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[9px] font-bold uppercase tracking-wider">Procured PO Value</span>
            <ShoppingCart className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-3 space-y-1">
            <h3 className="text-base font-black text-foreground tracking-tight">{formatCurrency(totalApprovedPOValue)}</h3>
            <div className="flex items-center justify-between text-[9px]">
              <span className="text-muted-foreground">Requests: {projectProcurements.length}</span>
              {pendingProcurementCount > 0 ? (
                <span className="bg-red-500/10 text-red-600 border border-red-500/20 font-bold px-1 py-0.5 rounded animate-pulse">
                  {pendingProcurementCount} Pending
                </span>
              ) : (
                <span className="bg-secondary text-muted-foreground border border-border font-bold px-1 py-0.5 rounded">
                  0 Pending
                </span>
              )}
            </div>
          </div>
        </div>

        {/* KPI 5: On-Site Labor */}
        <div className="p-4 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between hover:border-primary/30 transition-all">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[9px] font-bold uppercase tracking-wider">On-Site Labor</span>
            <HardHat className="h-4 w-4 text-purple-500" />
          </div>
          <div className="mt-3 space-y-1">
            <h3 className="text-base font-black text-foreground tracking-tight">{activeLaborHeadcount} Personnel</h3>
            <div className="flex items-center justify-between text-[9px]">
              <span className="text-muted-foreground">Safety Score</span>
              <span className="bg-purple-500/10 text-purple-600 border border-purple-500/20 font-bold px-1 py-0.5 rounded">
                {currentSafetyScore}/100
              </span>
            </div>
          </div>
        </div>

        {/* KPI 6: Open Site Issues */}
        <div className="p-4 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between hover:border-primary/30 transition-all">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[9px] font-bold uppercase tracking-wider">Site Issues</span>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </div>
          <div className="mt-3 space-y-1">
            <h3 className="text-base font-black text-foreground tracking-tight">{openIssues.length} Active</h3>
            <div className="flex items-center justify-between text-[9px]">
              <span className="text-muted-foreground">Resolved: {projectIssues.length - openIssues.length}</span>
              {criticalIssuesCount > 0 ? (
                <span className="bg-red-500/10 text-red-600 border border-red-500/20 font-bold px-1 py-0.5 rounded animate-pulse">
                  {criticalIssuesCount} CRITICAL
                </span>
              ) : (
                <span className="bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 font-bold px-1 py-0.5 rounded">
                  0 Critical
                </span>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* 3. CHARTS AND MILESTONES ROW */}
      <div className="grid gap-6 lg:grid-cols-3">
        
        {/* Chart A: Budget vs Estimated vs Actual cost */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
            <div>
              <h4 className="text-xs font-bold text-foreground">Project Financial Comparison</h4>
              <p className="text-[10px] text-muted-foreground mt-0.5">Budget allocation compared to estimated and actual expenses</p>
            </div>
            <BarChart3 className="h-4.5 w-4.5 text-muted-foreground" />
          </div>
          
          <div className="h-64 w-full text-xs">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={financialComparisonData} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={10} tickLine={false} />
                  <YAxis 
                    stroke="#94A3B8" 
                    fontSize={10} 
                    tickLine={false} 
                    axisLine={false}
                    tickFormatter={(val) => `$${(val / 1000).toFixed(0)}k`} 
                  />
                  <Tooltip 
                    cursor={{ fill: 'rgba(241, 245, 249, 0.4)' }}
                    formatter={(value: any) => [formatCurrency(Number(value || 0)), 'Amount']}
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                  />
                  <Bar dataKey="Amount" radius={[6, 6, 0, 0]} maxBarSize={50}>
                    {financialComparisonData.map((entry, index) => {
                      const colors = ['#0F4C81', '#E5A93E', '#2FBF71'];
                      return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full bg-secondary/10 animate-pulse rounded-md" />
            )}
          </div>
        </div>

        {/* Milestone Timeline Panel */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
            <div>
              <h4 className="text-xs font-bold text-foreground">Project Milestones</h4>
              <p className="text-[10px] text-muted-foreground mt-0.5">Key targets & execution status</p>
            </div>
            <CalendarDays className="h-4.5 w-4.5 text-muted-foreground" />
          </div>

          <div className="space-y-4 flex-1 overflow-y-auto max-h-[250px] pr-2 text-xs">
            {project.milestones && project.milestones.length > 0 ? (
              project.milestones.map((ms, index) => (
                <div key={ms.id} className="relative pl-6 pb-2 last:pb-0">
                  {/* Timeline connector line */}
                  {index < project.milestones.length - 1 && (
                    <span className="absolute left-[9px] top-[18px] bottom-0 w-0.5 bg-border" />
                  )}
                  
                  {/* Timeline bullet status icon */}
                  <span className={cn(
                    "absolute left-0 top-1 h-5 w-5 rounded-full flex items-center justify-center border",
                    ms.completed 
                      ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" 
                      : "bg-secondary text-muted-foreground border-border"
                  )}>
                    {ms.completed ? <Check className="h-3 w-3" /> : <Clock className="h-2.5 w-2.5" />}
                  </span>

                  <div className="space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <h5 className={cn("font-bold text-foreground", ms.completed && "line-through text-muted-foreground")}>
                        {ms.title}
                      </h5>
                      <span className="text-[9px] font-medium text-muted-foreground block whitespace-nowrap">
                        Due: {new Date(ms.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}
                      </span>
                    </div>
                    {ms.dependencies && ms.dependencies.length > 0 && (
                      <span className="text-[9px] text-muted-foreground flex items-center gap-1">
                        Depends on: {ms.dependencies.join(', ')}
                      </span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No milestones defined for this project.
              </div>
            )}
          </div>
        </div>

      </div>

      {/* 4. WORKFORCE LABOUR ATTENDANCE AND DETAILED ACTIVE TASKS */}
      <div className="grid gap-6 lg:grid-cols-3">
        
        {/* Labor Attendance Trend Chart */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
            <div>
              <h4 className="text-xs font-bold text-foreground">Labor Attendance Trend</h4>
              <p className="text-[10px] text-muted-foreground mt-0.5">Daily site workforce counts (headcount)</p>
            </div>
            <Activity className="h-4.5 w-4.5 text-muted-foreground" />
          </div>

          <div className="h-56 w-full text-xs">
            {mounted && laborAttendanceTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={laborAttendanceTrend} margin={{ top: 10, right: 5, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorLabor" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                  <XAxis dataKey="date" stroke="#94A3B8" fontSize={9} tickLine={false} />
                  <YAxis stroke="#94A3B8" fontSize={9} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                  />
                  <Area type="monotone" dataKey="Labor Headcount" stroke="#8B5CF6" strokeWidth={2} fillOpacity={1} fill="url(#colorLabor)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground text-xs bg-secondary/15 rounded-lg border border-dashed border-border text-center p-4">
                No site log attendance data available.
              </div>
            )}
          </div>
        </div>

        {/* Task Tracker Table list */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
            <div>
              <h4 className="text-xs font-bold text-foreground">Planning Tasks & Timeline</h4>
              <p className="text-[10px] text-muted-foreground mt-0.5">Latest project assignments and status</p>
            </div>
            <Wrench className="h-4.5 w-4.5 text-muted-foreground" />
          </div>

          <div className="flex-1 overflow-x-auto text-xs min-h-[220px]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                  <th className="pb-2 font-bold">Task Name</th>
                  <th className="pb-2 font-bold">Assignee</th>
                  <th className="pb-2 font-bold">Duration</th>
                  <th className="pb-2 font-bold">Path</th>
                  <th className="pb-2 font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {projectTasks.length > 0 ? (
                  projectTasks.map((t) => (
                    <tr key={t.id} className="hover:bg-secondary/20 transition-all">
                      <td className="py-2.5 font-bold text-foreground">
                        <div className="truncate max-w-[200px]" title={t.title}>
                          {t.title}
                        </div>
                      </td>
                      <td className="py-2.5 text-muted-foreground">{t.assignee}</td>
                      <td className="py-2.5 text-[10px] text-muted-foreground">
                        {new Date(t.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(t.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </td>
                      <td className="py-2.5">
                        {t.isCriticalPath ? (
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-red-500/10 text-red-600 border border-red-500/20">
                            Critical
                          </span>
                        ) : (
                          <span className="text-[9px] text-muted-foreground font-medium">-</span>
                        )}
                      </td>
                      <td className="py-2.5">
                        <span className={cn(
                          "text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider border",
                          t.status === 'DONE' ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" :
                          t.status === 'IN_PROGRESS' ? "bg-blue-500/10 text-blue-600 border-blue-500/20" :
                          t.status === 'REVIEW' ? "bg-purple-500/10 text-purple-600 border-purple-500/20" :
                          "bg-secondary text-muted-foreground border-border"
                        )}>
                          {t.status.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="text-center py-10 text-muted-foreground">
                      No tasks assigned for this project.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* 5. INTERACTIVE PROCUREMENT DESK & AI COPILOT INSIGHTS */}
      <div className="grid gap-6 lg:grid-cols-3">
        
        {/* Column 1: Procurement Requests Approvals (Interactive) */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
            <div>
              <h4 className="text-xs font-bold text-foreground">Procurement & Material Approval Desk</h4>
              <p className="text-[10px] text-muted-foreground mt-0.5">Sign off materials, order inventory and track vendor deliveries</p>
            </div>
            <ShoppingCart className="h-4.5 w-4.5 text-muted-foreground" />
          </div>

          <div className="flex-1 space-y-3 max-h-[300px] overflow-y-auto text-xs pr-1">
            {projectProcurements.length > 0 ? (
              projectProcurements.map((req) => (
                <div key={req.id} className="p-3 rounded-lg bg-secondary/20 border border-border/80 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h5 className="font-bold text-foreground">{req.itemName}</h5>
                      <span className="text-[10px] font-semibold text-muted-foreground">
                        ({req.quantity} {req.unit})
                      </span>
                    </div>
                    <div className="text-[10px] text-muted-foreground flex items-center gap-x-3 gap-y-1 flex-wrap">
                      <span>Warehouse: <strong>{inventory.find(inv => inv.itemName.toLowerCase().includes(req.itemName.toLowerCase().split(' ')[0]))?.warehouse || 'Skyline Main Warehouse'}</strong></span>
                      <span>Requested by: <strong>{req.requestedBy}</strong></span>
                      <span>Date: <strong>{req.date}</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5 pt-0.5">
                      <span className="text-[10px] font-black text-primary">{formatCurrency(req.cost)}</span>
                      {req.poNumber && (
                        <span className="text-[9px] text-muted-foreground bg-secondary px-1.5 py-0.5 rounded border border-border">
                          PO: {req.poNumber}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {req.status === 'PENDING_APPROVAL' ? (
                      <>
                        <button
                          onClick={() => {
                            rejectProcurementRequest(req.id);
                            alert('Procurement request rejected!');
                          }}
                          className="px-2.5 py-1 text-[9px] font-bold rounded-md bg-red-500/10 hover:bg-red-500/20 text-red-600 border border-red-500/20 transition-all"
                        >
                          Reject
                        </button>
                        <button
                          onClick={() => {
                            approveProcurementRequest(req.id);
                            alert('Procurement request signed off and order authorized!');
                          }}
                          className="px-2.5 py-1 text-[9px] font-bold rounded-md bg-emerald-500 text-white hover:bg-emerald-600 transition-all shadow-sm"
                        >
                          Approve
                        </button>
                      </>
                    ) : (
                      <span className={cn(
                        "text-[9px] font-black px-2 py-0.5 rounded border uppercase tracking-wider",
                        req.status === 'APPROVED' ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" :
                        req.status === 'REJECTED' ? "bg-red-500/10 text-red-600 border-red-500/20" :
                        "bg-secondary text-muted-foreground border-border"
                      )}>
                        {req.status}
                      </span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                No procurement requests logged for this project.
              </div>
            )}
          </div>
        </div>

        {/* Column 2: AI Copilot Live Insights (REPLACES Document Control Center) */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between relative overflow-hidden">
          {/* Subtle gradient glow */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
            <div>
              <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-primary animate-pulse" /> AI Copilot Insights
              </h4>
              <p className="text-[10px] text-muted-foreground mt-0.5">Real-time analytical reasoning logs</p>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto max-h-[300px] text-xs pr-1">
            
            {/* Insight A: Financial Utilization */}
            <div className="p-3 rounded-lg border border-border bg-secondary/15 flex gap-2.5 items-start">
              <span className="p-1 rounded bg-blue-500/10 text-blue-600 border border-blue-500/20 shrink-0 font-black text-[9px] uppercase">
                FIN
              </span>
              <div className="space-y-0.5">
                <h5 className="font-bold text-foreground">Financial Health & Variance</h5>
                <p className="text-[10px] text-muted-foreground leading-relaxed">
                  {spendPercentage > 85 ? (
                    `⚠️ Budget Alert: Spend utilization is high at ${spendPercentage}% (${formatCurrency(projectActualCost)} / ${formatCurrency(projectBudget)}). Strict cost controls requested for remaining slab pours.`
                  ) : (
                    `✅ Cost Management: Spend level is in healthy range at ${spendPercentage}% (${formatCurrency(projectActualCost)} utilized). Remaining budget headroom is ${formatCurrency(projectBudget - projectActualCost)}.`
                  )}
                </p>
              </div>
            </div>

            {/* Insight B: Schedule & Deliveries */}
            <div className="p-3 rounded-lg border border-border bg-secondary/15 flex gap-2.5 items-start">
              <span className="p-1 rounded bg-amber-500/10 text-amber-600 border border-amber-500/20 shrink-0 font-black text-[9px] uppercase">
                SCH
              </span>
              <div className="space-y-0.5">
                <h5 className="font-bold text-foreground">Timeline & Deliveries</h5>
                <p className="text-[10px] text-muted-foreground leading-relaxed">
                  {project.status === 'DELAYED' ? (
                    `⚠️ Timeline risk detected. The project status is flagged as DELAYED. Piling, foundation columns and steel framing targets must be expedited to recover timeline margin.`
                  ) : criticalIssuesCount > 0 ? (
                    `⚠️ Timeline Alert: There are ${criticalIssuesCount} unresolved critical issue tickets on site that risk delaying concrete structural casting milestones.`
                  ) : (
                    `✅ Milestones On-Track: Project is executing smoothly with ${taskProgressPercent}% task progress. All active critical path items are logged complete.`
                  )}
                </p>
              </div>
            </div>

            {/* Insight C: Logistics & Materials */}
            <div className="p-3 rounded-lg border border-border bg-secondary/15 flex gap-2.5 items-start">
              <span className="p-1 rounded bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 shrink-0 font-black text-[9px] uppercase">
                LOG
              </span>
              <div className="space-y-0.5">
                <h5 className="font-bold text-foreground">Logistical Sign-off</h5>
                <p className="text-[10px] text-muted-foreground leading-relaxed">
                  {pendingProcurementCount > 0 ? (
                    `📋 Materials Alert: ${pendingProcurementCount} procurement requests are currently awaiting your signature. Delaying sign-offs will bottleneck inventory stocks for Concrete/TMT Steel.`
                  ) : (
                    `✅ Logistics Ready: All material orders are authorized. Inventory levels for Cement and Steel are sufficient for the upcoming 14-day schedule.`
                  )}
                </p>
              </div>
            </div>

            {/* Insight D: Operations & Weather */}
            <div className="p-3 rounded-lg border border-border bg-secondary/15 flex gap-2.5 items-start">
              <span className="p-1 rounded bg-purple-500/10 text-purple-600 border border-purple-500/20 shrink-0 font-black text-[9px] uppercase">
                OPS
              </span>
              <div className="space-y-0.5">
                <h5 className="font-bold text-foreground">Workforce Index</h5>
                <p className="text-[10px] text-muted-foreground leading-relaxed">
                  {currentSafetyScore < 95 ? (
                    `⚠️ Inspection Recommendation: Today's safety index fell to ${currentSafetyScore}/100. Concrete mix machinery inspections are advised.`
                  ) : (
                    `✅ Site Operations: Workforce attendance is stable at ${activeLaborHeadcount} workers. Safety rating is at a high of ${currentSafetyScore}/100.`
                  )}
                </p>
              </div>
            </div>

          </div>
        </div>

      </div>

      {/* 6. DAILY PROGRESS REPORTS FEED & INTERACTIVE AI CHAT */}
      <div className="grid gap-6 lg:grid-cols-3">
        
        {/* Column 1: Daily Progress Logs Feed */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
            <div>
              <h4 className="text-xs font-bold text-foreground">Daily Progress Reports (DPR) Feed</h4>
              <p className="text-[10px] text-muted-foreground mt-0.5">Real-time status logs submitted by site engineers</p>
            </div>
            <HardHat className="h-4.5 w-4.5 text-muted-foreground" />
          </div>

          <div className="flex-1 space-y-4 max-h-[300px] overflow-y-auto text-xs pr-1">
            {sortedLogs.length > 0 ? (
              sortedLogs.map((log) => (
                <div key={log.id} className="relative pl-4 border-l-2 border-primary/20 space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10px] font-bold text-foreground flex items-center gap-1.5">
                      <Clock className="h-3 w-3 text-muted-foreground" /> {log.date}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="bg-secondary text-muted-foreground px-1.5 py-0.5 rounded-[4px] text-[9px] font-semibold border border-border">
                        Weather: {log.weather}
                      </span>
                      <span className={cn(
                        "text-[9px] font-black px-1.5 py-0.5 rounded-[4px] uppercase tracking-wider border",
                        log.status === 'NORMAL' ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" :
                        log.status === 'DELAYED' ? "bg-amber-500/10 text-amber-600 border-amber-500/20" :
                        "bg-red-500/10 text-red-600 border-red-500/20 animate-pulse"
                      )}>
                        DPR: {log.status}
                      </span>
                    </div>
                  </div>
                  <p className="text-muted-foreground leading-relaxed text-[11px] font-medium">{log.progressDescription}</p>
                  <div className="text-[9.5px] text-muted-foreground flex items-center gap-x-4 gap-y-1 flex-wrap pt-0.5 font-medium">
                    <span>Labor count: <strong className="text-foreground">{log.laborCount}</strong></span>
                    <span>Machinery: <strong className="text-foreground">{log.machineryStatus}</strong></span>
                    <span>Issues flagged: <strong className={cn(log.issuesCount > 0 ? "text-red-500" : "text-emerald-500")}>{log.issuesCount}</strong></span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                No site logs submitted yet.
              </div>
            )}
          </div>
        </div>

        {/* Column 2: Interactive AI Copilot Chatbox (REPLACES Site Issue Tickets) */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between h-[380px]">
          <div className="flex items-center gap-2 border-b border-border pb-3 mb-3">
            <div className="h-7 w-7 rounded-lg bg-primary/10 flex items-center justify-center border border-primary/20 shrink-0">
              <Sparkles className="h-4.5 w-4.5 text-primary animate-pulse" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-foreground">Interactive AI Copilot</h4>
              <p className="text-[10px] text-muted-foreground">Ask questions about this project</p>
            </div>
          </div>

          {/* Chat Messages Log */}
          <div className="flex-1 space-y-3 overflow-y-auto text-xs pr-1 mb-3 scrollbar-thin">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  "p-2.5 rounded-lg max-w-[85%] text-left space-y-0.5",
                  msg.role === 'user' 
                    ? "ml-auto bg-primary text-white" 
                    : "bg-secondary/60 text-foreground border border-border"
                )}
              >
                <p className="leading-relaxed text-[11px] whitespace-pre-line font-medium">{msg.content}</p>
                <span className={cn(
                  "text-[8px] block text-right mt-1.5",
                  msg.role === 'user' ? "text-white/60" : "text-muted-foreground/60"
                )}>
                  {msg.date}
                </span>
              </div>
            ))}
            
            {isTyping && (
              <div className="bg-secondary/60 border border-border p-2.5 rounded-lg max-w-[50px] text-left">
                <span className="flex gap-1 items-center justify-center py-1">
                  <span className="h-1.5 w-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="h-1.5 w-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="h-1.5 w-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </span>
              </div>
            )}
          </div>

          {/* Chat input form */}
          <form onSubmit={handleSendMessage} className="flex gap-2 items-center">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask about budget, logs, or issues..."
              className="flex-1 bg-secondary/35 border border-border rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary/50 text-foreground"
            />
            <button
              type="submit"
              className="h-8 w-8 rounded-lg bg-primary hover:bg-primary/95 text-white flex items-center justify-center shrink-0 transition-all shadow-sm"
              disabled={isTyping || !chatInput.trim()}
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>

      </div>

    </div>
  );
}
