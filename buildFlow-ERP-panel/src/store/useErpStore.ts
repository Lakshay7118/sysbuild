'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  Project,
  BoqItem,
  PlanningTask,
  ProcurementRequest,
  Vendor,
  InventoryItem,
  SiteLog,
  IssueTicket,
  CrmLead,
  Invoice,
  Expense,
  Employee,
  Document
} from '@/types/erp';

interface ErpState {
  // Database tables
  projects: Project[];
  boqItems: BoqItem[];
  planningTasks: PlanningTask[];
  procurementRequests: ProcurementRequest[];
  vendors: Vendor[];
  inventory: InventoryItem[];
  siteLogs: SiteLog[];
  issueTickets: IssueTicket[];
  crmLeads: CrmLead[];
  invoices: Invoice[];
  expenses: Expense[];
  employees: Employee[];
  documents: Document[];
  notifications: Array<{ id: string; title: string; message: string; read: boolean; date: string }>;
  aiMessages: Array<{ id: string; role: 'user' | 'assistant'; content: string; date: string }>;

  // Session/Simulation controls
  activeCompanySlug: string;
  activeProjectId: string;
  simulatedRole: 'SUPER_ADMIN' | 'OWNER' | 'PM' | 'SITE_ENG';

  // State reducers / CRUD actions
  setActiveCompanySlug: (slug: string) => void;
  setActiveProjectId: (id: string) => void;
  setSimulatedRole: (role: 'SUPER_ADMIN' | 'OWNER' | 'PM' | 'SITE_ENG') => void;

  // Project Actions
  addProject: (p: Omit<Project, 'id' | 'companyId'>) => void;
  updateProject: (id: string, p: Partial<Project>) => void;

  // BOQ Actions
  addBoqItem: (item: Omit<BoqItem, 'id' | 'total' | 'status' | 'version'> & { status?: BoqItem['status']; version?: number }) => void;
  updateBoqItem: (id: string, item: Partial<BoqItem>) => void;
  deleteBoqItem: (id: string) => void;
  approveBoqItem: (id: string) => void;

  // Planning/Task Actions
  addTask: (task: Omit<PlanningTask, 'id'>) => void;
  updateTask: (id: string, task: Partial<PlanningTask>) => void;
  deleteTask: (id: string) => void;

  // Procurement Actions
  addProcurementRequest: (req: Omit<ProcurementRequest, 'id' | 'status'>) => void;
  updateProcurementRequest: (id: string, req: Partial<ProcurementRequest>) => void;
  approveProcurementRequest: (id: string) => void;
  rejectProcurementRequest: (id: string) => void;

  // Site Operations Actions
  addSiteLog: (log: Omit<SiteLog, 'id' | 'date'>) => void;
  addIssueTicket: (issue: Omit<IssueTicket, 'id' | 'status' | 'dateLogged'>) => void;
  resolveIssueTicket: (id: string) => void;

  // CRM Actions
  addCrmLead: (lead: Omit<CrmLead, 'id' | 'companyId' | 'date'>) => void;
  updateCrmLead: (id: string, lead: Partial<CrmLead>) => void;

  // Finance Actions
  addInvoice: (inv: Omit<Invoice, 'id' | 'companyId' | 'date'>) => void;
  payInvoice: (id: string) => void;
  addExpense: (exp: Omit<Expense, 'id' | 'date'>) => void;

  // HR Workforce Actions
  addEmployee: (emp: Omit<Employee, 'id' | 'companyId'>) => void;
  updateEmployee: (id: string, emp: Partial<Employee>) => void;

  // Document Actions
  addDocument: (doc: Omit<Document, 'id' | 'date'>) => void;
  approveDocument: (id: string) => void;

  // AI Copilot Chat Actions
  sendAiMessage: (text: string) => void;
  clearAiChat: () => void;
  markNotificationsAsRead: () => void;
}

export function companyIdFromSlug(slug?: string) {
  const normalized = (slug || 'buildco').trim().toLowerCase();

  if (normalized === 'apex') return 'comp_apex';
  if (normalized === 'buildco') return 'comp_buildco';

  return `tenant:${normalized}`;
}

export const useErpStore = create<ErpState>()(
  persist(
    (set, get) => ({
      // Active Session values
      activeCompanySlug: 'buildco',
      activeProjectId: 'proj_buildco_1', // Seed Metropolitan Tower as default
      simulatedRole: 'SUPER_ADMIN',

      setActiveCompanySlug: (slug) => {
        const store = get();
        const companyId = companyIdFromSlug(slug);
        // Automatically switch project when switching company
        const firstProj = store.projects.find((p) => p.companyId === companyId);
        set({
          activeCompanySlug: slug,
          activeProjectId: firstProj ? firstProj.id : '',
        });
      },
      setActiveProjectId: (id) => set({ activeProjectId: id }),
      setSimulatedRole: (role) => set({ simulatedRole: role }),

      // Seed Database Tables
      projects: [
        {
          id: 'proj_buildco_1',
          companyId: 'comp_buildco',
          name: 'Metropolitan Square Tower',
          code: 'MST-2026',
          client: 'City Development Authority',
          location: 'Block C, Sector 12, Skyline City',
          budget: 12000000,
          estimatedCost: 11200000,
          actualCost: 8540000,
          manager: 'Sarah Connor',
          status: 'RUNNING',
          progress: 72,
          priority: 'HIGH',
          risk: 'MEDIUM',
          startDate: '2026-01-10',
          endDate: '2026-12-20',
          members: ['Sarah Connor', 'Dave Miller', 'Sarah PM'],
          milestones: [
            { id: 'ms_1', title: 'Excavation & Foundations', dueDate: '2026-03-15', completed: true, dependencies: [] },
            { id: 'ms_2', title: 'Structural Superstructure Concrete', dueDate: '2026-08-20', completed: false, dependencies: ['ms_1'] },
            { id: 'ms_3', title: 'Facade & Glass Cladding', dueDate: '2026-10-15', completed: false, dependencies: ['ms_2'] },
            { id: 'ms_4', title: 'Mechanical & Plumbing MEP Fitouts', dueDate: '2026-12-01', completed: false, dependencies: ['ms_2'] }
          ]
        },
        {
          id: 'proj_buildco_2',
          companyId: 'comp_buildco',
          name: 'Urban Transit Commercial Hub',
          code: 'UCH-2026',
          client: 'Metro Rail Corp',
          location: 'Terminal Station Central',
          budget: 4500000,
          estimatedCost: 4300000,
          actualCost: 1200000,
          manager: 'Dave Miller',
          status: 'RUNNING',
          progress: 28,
          priority: 'MEDIUM',
          risk: 'LOW',
          startDate: '2026-04-01',
          endDate: '2027-02-15',
          members: ['Dave Miller', 'Sarah Connor'],
          milestones: [
            { id: 'ms_5', title: 'Site Clearing & Grubbings', dueDate: '2026-04-30', completed: true, dependencies: [] },
            { id: 'ms_6', title: 'Piling & Retaining Walls', dueDate: '2026-07-15', completed: true, dependencies: ['ms_5'] },
            { id: 'ms_7', title: 'Slab Foundation Castings', dueDate: '2026-10-30', completed: false, dependencies: ['ms_6'] }
          ]
        },
        {
          id: 'proj_apex_1',
          companyId: 'comp_apex',
          name: 'Apex Residential Hub Phase 1',
          code: 'ARH-2026',
          client: 'Oakridge Properties',
          location: 'Highland Estates Road',
          budget: 9500000,
          estimatedCost: 9000000,
          actualCost: 2800000,
          manager: 'Alex Vance',
          status: 'RUNNING',
          progress: 35,
          priority: 'HIGH',
          risk: 'HIGH',
          startDate: '2026-02-15',
          endDate: '2026-11-30',
          members: ['Alex Vance', 'Gordon Freeman'],
          milestones: [
            { id: 'ms_8', title: 'Excavation & Footings', dueDate: '2026-03-30', completed: true, dependencies: [] },
            { id: 'ms_9', title: 'Ground Floor Slab Pour', dueDate: '2026-05-15', completed: true, dependencies: ['ms_8'] },
            { id: 'ms_10', title: 'Level 1-5 Brick Masonry Work', dueDate: '2026-09-01', completed: false, dependencies: ['ms_9'] }
          ]
        }
      ],

      boqItems: [
        // MST-2026 items
        { id: 'boq_mst_1', projectId: 'proj_buildco_1', code: 'A.01', description: 'Civil excavation works in soft soil for column footings', unit: 'cum', quantity: 450, rate: 12.5, materialCost: 2000, laborCost: 2500, equipmentCost: 1125, subcontractCost: 0, taxes: 562.5, total: 6187.5, version: 1, status: 'APPROVED' },
        { id: 'boq_mst_2', projectId: 'proj_buildco_1', code: 'B.03', description: 'Reinforced concrete M25 grade in superstructure slabs', unit: 'cum', quantity: 280, rate: 85.0, materialCost: 12000, laborCost: 6500, equipmentCost: 3500, subcontractCost: 1800, taxes: 2380, total: 26180, version: 2, status: 'APPROVED' },
        { id: 'boq_mst_3', projectId: 'proj_buildco_1', code: 'C.12', description: 'High-strength steel reinforcement bar (TMT)', unit: 'ton', quantity: 34, rate: 650.0, materialCost: 15000, laborCost: 4500, equipmentCost: 1500, subcontractCost: 1100, taxes: 2210, total: 24310, version: 1, status: 'APPROVED' },
        { id: 'boq_mst_4', projectId: 'proj_buildco_1', code: 'D.05', description: 'Brick masonry work with cement mortar (1:4)', unit: 'sqm', quantity: 1200, rate: 18.0, materialCost: 11000, laborCost: 8000, equipmentCost: 1000, subcontractCost: 1600, taxes: 2160, total: 23760, version: 1, status: 'PENDING' },
        
        // UCH-2026 items
        { id: 'boq_uch_1', projectId: 'proj_buildco_2', code: 'A.01', description: 'Site clearing, scraping, and grubbing', unit: 'sqm', quantity: 3000, rate: 1.5, materialCost: 1000, laborCost: 2000, equipmentCost: 1500, subcontractCost: 0, taxes: 450, total: 4950, version: 1, status: 'APPROVED' },
        { id: 'boq_uch_2', projectId: 'proj_buildco_2', code: 'B.01', description: 'Steel sheet piling foundation installations', unit: 'nos', quantity: 150, rate: 120, materialCost: 8000, laborCost: 5000, equipmentCost: 4000, subcontractCost: 1000, taxes: 1800, total: 19800, version: 1, status: 'APPROVED' },
        
        // ARH-2026 items
        { id: 'boq_arh_1', projectId: 'proj_apex_1', code: 'A.01', description: 'Site clearing and grading', unit: 'sqm', quantity: 5000, rate: 1.8, materialCost: 2000, laborCost: 4000, equipmentCost: 3000, subcontractCost: 0, taxes: 900, total: 9900, version: 1, status: 'APPROVED' },
        { id: 'boq_arh_2', projectId: 'proj_apex_1', code: 'B.01', description: 'Foundation masonry blockwork', unit: 'nos', quantity: 8000, rate: 2.2, materialCost: 7000, laborCost: 6000, equipmentCost: 3000, subcontractCost: 1600, taxes: 1760, total: 19360, version: 1, status: 'APPROVED' }
      ],

      planningTasks: [
        // MST-2026 tasks
        { id: 't_1', projectId: 'proj_buildco_1', title: 'Excavation Footings', description: 'Dig soil for foundation footings', assignee: 'James Carter', status: 'DONE', startDate: '2026-01-15', endDate: '2026-02-28', dependencies: [], isCriticalPath: true },
        { id: 't_2', projectId: 'proj_buildco_1', title: 'Rebar Foundation Grid', description: 'Install high-strength steel cages', assignee: 'Sarah PM', status: 'DONE', startDate: '2026-03-01', endDate: '2026-03-14', dependencies: ['t_1'], isCriticalPath: true },
        { id: 't_3', projectId: 'proj_buildco_1', title: 'Pour foundation concrete', description: 'Pour structural concrete mix', assignee: 'Dave Miller', status: 'IN_PROGRESS', startDate: '2026-03-15', endDate: '2026-04-10', dependencies: ['t_2'], isCriticalPath: true },
        { id: 't_4', projectId: 'proj_buildco_1', title: 'Ground Floor brickwork', description: 'Build partition walls', assignee: 'Alan Walker', status: 'TODO', startDate: '2026-04-15', endDate: '2026-05-30', dependencies: ['t_3'], isCriticalPath: false },
        
        // UCH-2026 tasks
        { id: 't_5', projectId: 'proj_buildco_2', title: 'Site Scraping', description: 'Clear vegetation and soil', assignee: 'Dave Miller', status: 'DONE', startDate: '2026-04-05', endDate: '2026-04-25', dependencies: [], isCriticalPath: true },
        { id: 't_6', projectId: 'proj_buildco_2', title: 'Piling installations', description: 'Drive sheet piles for layout stability', assignee: 'Sarah Connor', status: 'IN_PROGRESS', startDate: '2026-05-01', endDate: '2026-06-15', dependencies: ['t_5'], isCriticalPath: true }
      ],

      procurementRequests: [
        // buildco requests
        { id: 'pr_1', projectId: 'proj_buildco_1', itemName: 'Cement bags (Grade 53)', quantity: 500, unit: 'bags', vendorId: 'v_1', cost: 3500, status: 'APPROVED', requestedBy: 'Sarah PM', date: '2026-07-14', poNumber: 'PO-2026-001' },
        { id: 'pr_2', projectId: 'proj_buildco_1', itemName: 'Deformed Steel Bars (12mm)', quantity: 10, unit: 'tons', vendorId: 'v_2', cost: 6800, status: 'PENDING_APPROVAL', requestedBy: 'Dave Site Lead', date: '2026-07-15', rfqId: 'RFQ-092' },
        { id: 'pr_3', projectId: 'proj_buildco_1', itemName: 'Ready Mix Concrete (M30)', quantity: 45, unit: 'cum', vendorId: 'v_3', cost: 4100, status: 'PENDING_APPROVAL', requestedBy: 'Dave Site Lead', date: '2026-07-16' },
        
        // apex requests
        { id: 'pr_4', projectId: 'proj_apex_1', itemName: 'PVC Electrical Conduit pipes', quantity: 1200, unit: 'meters', vendorId: 'v_4', cost: 1800, status: 'APPROVED', requestedBy: 'Alex PM', date: '2026-07-15', poNumber: 'PO-2026-081' }
      ],

      vendors: [
        { id: 'v_1', companyId: 'comp_buildco', name: 'LafargeHolcim Group', contactPerson: 'John Holcim', email: 'john@lafarge.com', phone: '+1-555-8080', rating: 4.8, category: 'Cement & Concrete' },
        { id: 'v_2', companyId: 'comp_buildco', name: 'ArcelorMittal Steel', contactPerson: 'Dave Mittal', email: 'dave@arcelor.com', phone: '+1-555-7070', rating: 4.5, category: 'Steel Reinforcement' },
        { id: 'v_3', companyId: 'comp_buildco', name: 'CEMEX Logistics', contactPerson: 'Carlos Cemex', email: 'carlos@cemex.com', phone: '+1-555-6060', rating: 4.2, category: 'Ready Mix Concrete' },
        { id: 'v_4', companyId: 'comp_apex', name: 'Schneider Materials', contactPerson: 'Alice Schneider', email: 'alice@schneider.com', phone: '+1-555-4040', rating: 4.6, category: 'Electrical Fitouts' }
      ],

      inventory: [
        { id: 'inv_1', companyId: 'comp_buildco', itemName: 'Cement Bags M53', category: 'Civil', stockLevel: 850, unit: 'bags', minStock: 200, warehouse: 'Skyline Main Warehouse', lastUpdated: '2026-07-16' },
        { id: 'inv_2', companyId: 'comp_buildco', itemName: 'Reinforcement Steel 12mm', category: 'Steel', stockLevel: 24, unit: 'tons', minStock: 5, warehouse: 'Skyline Main Warehouse', lastUpdated: '2026-07-15' },
        { id: 'inv_3', companyId: 'comp_buildco', itemName: 'Ready Mix Concrete M30', category: 'Civil', stockLevel: 40, unit: 'cum', minStock: 10, warehouse: 'Skyline Yard A', lastUpdated: '2026-07-16' },
        { id: 'inv_4', companyId: 'comp_apex', itemName: 'PVC Conduit Pipe 25mm', category: 'Electrical', stockLevel: 600, unit: 'meters', minStock: 100, warehouse: 'Highland Storage Cabin', lastUpdated: '2026-07-16' }
      ],

      siteLogs: [
        // MST-2026 site logs
        { id: 'sl_1', projectId: 'proj_buildco_1', date: '2026-07-15', weather: 'Sunny', progressDescription: 'Poured foundation concrete for column footings. Shuttering panels inspection passed.', laborCount: 42, status: 'NORMAL', safetyScore: 98, machineryStatus: 'Excavator & Crane operational', issuesCount: 0 },
        { id: 'sl_2', projectId: 'proj_buildco_1', date: '2026-07-16', weather: 'Sunny', progressDescription: 'Setting shuttering panels for superstructure block slabs. Delivery of steel delayed by 2 hours.', laborCount: 38, status: 'DELAYED', safetyScore: 95, machineryStatus: 'Concrete mixer operational. Crane idle.', issuesCount: 1 },
        
        // UCH-2026 site logs
        { id: 'sl_3', projectId: 'proj_buildco_2', date: '2026-07-16', weather: 'Rainy', progressDescription: 'Excavation site flooded. Labor team reassigned to material sorting in warehouse shelter.', laborCount: 12, status: 'DELAYED', safetyScore: 90, machineryStatus: 'Pumps active. Excavator turned off.', issuesCount: 1 }
      ],

      issueTickets: [
        { id: 'it_1', projectId: 'proj_buildco_1', title: 'Steel Reinforcement Bar Delivery Delay', severity: 'MEDIUM', status: 'OPEN', dateLogged: '2026-07-16' },
        { id: 'it_2', projectId: 'proj_buildco_2', title: 'Foundation Excavation Pit Water Logging', severity: 'CRITICAL', status: 'OPEN', dateLogged: '2026-07-16' }
      ],

      crmLeads: [
        { id: 'ld_1', companyId: 'comp_buildco', companyName: 'Constructo Group', ownerName: 'Robert Dow', email: 'robert@constructo.com', phone: '+1-555-9010', stage: 'NEW', value: 8500000, date: '2026-07-15', source: 'Referrals', priority: 'HIGH' },
        { id: 'ld_2', companyId: 'comp_buildco', companyName: 'Nova Development', ownerName: 'Alice Green', email: 'alice@novadev.com', phone: '+1-555-9020', stage: 'PROPOSAL', value: 14000000, date: '2026-07-16', source: 'Direct Ads', priority: 'MEDIUM' },
        { id: 'ld_3', companyId: 'comp_buildco', companyName: 'Zenith Properties', ownerName: 'Mark Vance', email: 'mark@zenith.com', phone: '+1-555-9030', stage: 'CONTACTED', value: 6200000, date: '2026-07-16', source: 'Website', priority: 'LOW' },
        { id: 'ld_4', companyId: 'comp_buildco', companyName: 'Skyline Mall Authority', ownerName: 'Sarah Connor', email: 'accounts@skyline.com', phone: '+1-555-9040', stage: 'CONVERTED', value: 12000000, date: '2026-07-14', source: 'Events', priority: 'HIGH' },
        { id: 'ld_5', companyId: 'comp_apex', companyName: 'Highland Villas Inc', ownerName: 'Alex Vance', email: 'alex@highland.com', phone: '+1-555-9050', stage: 'NEW', value: 5000000, date: '2026-07-15', source: 'Website', priority: 'MEDIUM' }
      ],

      invoices: [
        { id: 'inv_b1', companyId: 'comp_buildco', projectId: 'proj_buildco_1', invoiceNumber: 'INV-MST-001', clientName: 'City Development Authority', clientEmail: 'accounts@cda.gov', amount: 350000, status: 'PAID', date: '2026-06-30', dueDate: '2026-07-30' },
        { id: 'inv_b2', companyId: 'comp_buildco', projectId: 'proj_buildco_1', invoiceNumber: 'INV-MST-002', clientName: 'City Development Authority', clientEmail: 'accounts@cda.gov', amount: 480000, status: 'PENDING', date: '2026-07-15', dueDate: '2026-08-15' },
        { id: 'inv_b3', companyId: 'comp_apex', projectId: 'proj_apex_1', invoiceNumber: 'INV-APX-001', clientName: 'Oakridge Properties', clientEmail: 'billing@oakridge.com', amount: 220000, status: 'PAID', date: '2026-07-01', dueDate: '2026-07-31' }
      ],

      expenses: [
        { id: 'exp_1', projectId: 'proj_buildco_1', category: 'Material', amount: 3500, description: 'LafargeHolcim Cement purchase', date: '2026-07-14', status: 'PAID' },
        { id: 'exp_2', projectId: 'proj_buildco_1', category: 'Subcontract', amount: 15000, description: 'Plumbing pipeline sub-let', date: '2026-07-10', status: 'PAID' }
      ],

      employees: [
        { id: 'e_1', companyId: 'comp_buildco', name: 'Dave Miller', email: 'dave@buildco.com', department: 'Operations', role: 'Site Engineer', phone: '+1-555-2231', salary: 6500, attendanceRate: 94, status: 'ACTIVE' },
        { id: 'e_2', companyId: 'comp_buildco', name: 'Sarah Connor', email: 'sarah@buildco.com', department: 'Planning', role: 'Project Manager', phone: '+1-555-2232', salary: 8500, attendanceRate: 98, status: 'ACTIVE' },
        { id: 'e_3', companyId: 'comp_buildco', name: 'James Carter', email: 'james@buildco.com', department: 'Operations', role: 'Mason Lead', phone: '+1-555-2233', salary: 3200, attendanceRate: 88, status: 'ACTIVE' },
        { id: 'e_4', companyId: 'comp_buildco', name: 'Alan Walker', email: 'alan@buildco.com', department: 'Operations', role: 'Carpenter Lead', phone: '+1-555-2234', salary: 3400, attendanceRate: 90, status: 'ON_LEAVE' }
      ],

      documents: [
        { id: 'd_1', projectId: 'proj_buildco_1', name: 'Tower Column Footing Structural Drawing', type: 'DRAWING', version: 'V3.2', uploadedBy: 'Sarah Connor', date: '2026-07-12', status: 'APPROVED' },
        { id: 'd_2', projectId: 'proj_buildco_1', name: 'Skyline City Site Construction Permit Licence', type: 'CONTRACT', version: 'V1.0', uploadedBy: 'Sarah Connor', date: '2026-07-10', status: 'APPROVED' },
        { id: 'd_3', projectId: 'proj_buildco_1', name: 'Tower Floor 1 Layout Blueprint', type: 'BLUEPRINT', version: 'V2.1', uploadedBy: 'Dave Miller', date: '2026-07-15', status: 'PENDING' }
      ],

      notifications: [
        { id: 'n_1', title: 'Safety Violation Check', message: 'A safety inspector reported a scaffolding clearance warning at Site Alpha.', read: false, date: '2026-07-16' },
        { id: 'n_2', title: 'Procurement Approved', message: 'Purchase request PO-2026-001 cement bags approved by Owner.', read: false, date: '2026-07-14' }
      ],

      aiMessages: [
        { id: 'ai_1', role: 'assistant', content: 'Welcome to BuildFlow AI Copilot. How can I audit project budgets, analyze critical path safety hazards, or predict material delivery dates today?', date: '2026-07-16T15:00:00Z' }
      ],

      // State CRUD handlers
      addProject: (p) => {
        const companyId = companyIdFromSlug(get().activeCompanySlug);
        const newProj: Project = {
          ...p,
          id: `proj_${Date.now()}`,
          companyId,
          progress: 0,
          actualCost: 0,
          milestones: []
        };
        set((state) => ({
          projects: [...state.projects, newProj],
          notifications: [
            { id: `n_${Date.now()}`, title: 'Project Registered', message: `New construction scope "${p.name}" has been mapped.`, read: false, date: new Date().toISOString() },
            ...state.notifications
          ]
        }));
      },
      updateProject: (id, p) => {
        set((state) => ({
          projects: state.projects.map((proj) => (proj.id === id ? { ...proj, ...p } : proj)),
        }));
      },

      addBoqItem: (item) => {
        const newItem: BoqItem = {
          ...item,
          id: `boq_${Date.now()}`,
          total: item.quantity * item.rate,
          status: 'PENDING',
          version: 1,
        };
        set((state) => ({
          boqItems: [...state.boqItems, newItem],
        }));
      },
      updateBoqItem: (id, item) => {
        set((state) => ({
          boqItems: state.boqItems.map((boq) => {
            if (boq.id === id) {
              const updated = { ...boq, ...item };
              updated.total = updated.quantity * updated.rate;
              return updated;
            }
            return boq;
          }),
        }));
      },
      deleteBoqItem: (id) => {
        set((state) => ({
          boqItems: state.boqItems.filter((boq) => boq.id !== id),
        }));
      },
      approveBoqItem: (id) => {
        set((state) => ({
          boqItems: state.boqItems.map((boq) => (boq.id === id ? { ...boq, status: 'APPROVED' } : boq)),
        }));
      },

      addTask: (task) => {
        const newTask: PlanningTask = {
          ...task,
          id: `t_${Date.now()}`,
        };
        set((state) => ({
          planningTasks: [...state.planningTasks, newTask],
        }));
      },
      updateTask: (id, task) => {
        set((state) => ({
          planningTasks: state.planningTasks.map((t) => (t.id === id ? { ...t, ...task } : t)),
        }));
      },
      deleteTask: (id) => {
        set((state) => ({
          planningTasks: state.planningTasks.filter((t) => t.id !== id),
        }));
      },

      addProcurementRequest: (req) => {
        const newReq: ProcurementRequest = {
          ...req,
          id: `pr_${Date.now()}`,
          status: 'PENDING_APPROVAL',
        };
        set((state) => ({
          procurementRequests: [...state.procurementRequests, newReq],
        }));
      },
      updateProcurementRequest: (id, req) => {
        set((state) => ({
          procurementRequests: state.procurementRequests.map((p) => (p.id === id ? { ...p, ...req } : p)),
        }));
      },
      approveProcurementRequest: (id) => {
        const store = get();
        set((state) => {
          const req = state.procurementRequests.find((r) => r.id === id);
          if (!req) return {};

          // Deduct from budget / add to actual cost of project
          const projects = state.projects.map((proj) => {
            if (proj.id === req.projectId) {
              return { ...proj, actualCost: proj.actualCost + req.cost };
            }
            return proj;
          });

          // Add to inventory stock levels!
          const inventory = state.inventory.map((inv) => {
            if (inv.itemName.toLowerCase().includes(req.itemName.toLowerCase().split(' ')[0])) {
              return { ...inv, stockLevel: inv.stockLevel + req.quantity, lastUpdated: new Date().toISOString().split('T')[0] };
            }
            return inv;
          });

          return {
            projects,
            inventory,
            procurementRequests: state.procurementRequests.map((p) =>
              p.id === id ? { ...p, status: 'APPROVED', poNumber: `PO-2026-${Math.floor(Math.random() * 900) + 100}` } : p
            ),
            notifications: [
              { id: `n_${Date.now()}`, title: 'Procurement Authorized', message: `Material Order for ${req.itemName} has been signed off.`, read: false, date: new Date().toISOString() },
              ...state.notifications
            ]
          };
        });
      },
      rejectProcurementRequest: (id) => {
        set((state) => ({
          procurementRequests: state.procurementRequests.map((p) => (p.id === id ? { ...p, status: 'REJECTED' } : p)),
        }));
      },

      addSiteLog: (log) => {
        const newLog: SiteLog = {
          ...log,
          id: `sl_${Date.now()}`,
          date: new Date().toISOString().split('T')[0],
        };
        set((state) => ({
          siteLogs: [newLog, ...state.siteLogs],
        }));
      },
      addIssueTicket: (issue) => {
        const newIssue: IssueTicket = {
          ...issue,
          id: `it_${Date.now()}`,
          status: 'OPEN',
          dateLogged: new Date().toISOString().split('T')[0],
        };
        set((state) => ({
          issueTickets: [newIssue, ...state.issueTickets],
        }));
      },
      resolveIssueTicket: (id) => {
        set((state) => ({
          issueTickets: state.issueTickets.map((t) => (t.id === id ? { ...t, status: 'RESOLVED', resolvedDate: new Date().toISOString().split('T')[0] } : t)),
        }));
      },

      addCrmLead: (lead) => {
        const companyId = companyIdFromSlug(get().activeCompanySlug);
        const newLead: CrmLead = {
          ...lead,
          id: `ld_${Date.now()}`,
          companyId,
          date: new Date().toISOString().split('T')[0],
        };
        set((state) => ({
          crmLeads: [newLead, ...state.crmLeads],
        }));
      },
      updateCrmLead: (id, lead) => {
        set((state) => ({
          crmLeads: state.crmLeads.map((l) => (l.id === id ? { ...l, ...lead } : l)),
        }));
      },

      addInvoice: (inv) => {
        const companyId = companyIdFromSlug(get().activeCompanySlug);
        const newInv: Invoice = {
          ...inv,
          id: `inv_${Date.now()}`,
          companyId,
          date: new Date().toISOString().split('T')[0],
        };
        set((state) => ({
          invoices: [newInv, ...state.invoices],
        }));
      },
      payInvoice: (id) => {
        set((state) => ({
          invoices: state.invoices.map((inv) => (inv.id === id ? { ...inv, status: 'PAID' } : inv)),
        }));
      },
      addExpense: (exp) => {
        const newExp: Expense = {
          ...exp,
          id: `exp_${Date.now()}`,
          date: new Date().toISOString().split('T')[0],
        };
        set((state) => {
          // Adjust active project cost
          const projects = state.projects.map((proj) => {
            if (proj.id === exp.projectId) {
              return { ...proj, actualCost: proj.actualCost + exp.amount };
            }
            return proj;
          });
          return {
            projects,
            expenses: [newExp, ...state.expenses],
          };
        });
      },

      addEmployee: (emp) => {
        const companyId = companyIdFromSlug(get().activeCompanySlug);
        const newEmp: Employee = {
          ...emp,
          id: `e_${Date.now()}`,
          companyId,
          attendanceRate: 100,
        };
        set((state) => ({
          employees: [...state.employees, newEmp],
        }));
      },
      updateEmployee: (id, emp) => {
        set((state) => ({
          employees: state.employees.map((e) => (e.id === id ? { ...e, ...emp } : e)),
        }));
      },

      addDocument: (doc) => {
        const newDoc: Document = {
          ...doc,
          id: `d_${Date.now()}`,
          date: new Date().toISOString().split('T')[0],
        };
        set((state) => ({
          documents: [newDoc, ...state.documents],
        }));
      },
      approveDocument: (id) => {
        set((state) => ({
          documents: state.documents.map((d) => (d.id === id ? { ...d, status: 'APPROVED' } : d)),
        }));
      },

      sendAiMessage: (text) => {
        const state = get();
        const userMsg = { id: `aim_${Date.now()}_u`, role: 'user' as const, content: text, date: new Date().toISOString() };
        
        // Custom simple logic rule system to respond in a realistic Construction Copilot tone
        let responseText = "Analyzing construction parameters... ";
        const query = text.toLowerCase();
        
        const activeProj = state.projects.find((p) => p.id === state.activeProjectId);
        const boqs = state.boqItems.filter((b) => b.projectId === state.activeProjectId);
        const issues = state.issueTickets.filter((i) => i.projectId === state.activeProjectId && i.status === 'OPEN');
        
        if (query.includes('risk') || query.includes('safety')) {
          responseText = `AI Audit Risk Check for [${activeProj?.name}]: Found ${issues.length} active issue blocks. Risk index stands at ${activeProj?.risk}. Warning: Critical water logging flagged at excavation pit in planning logs. Immediate drainage dispatch recommended.`;
        } else if (query.includes('budget') || query.includes('cost') || query.includes('money')) {
          const totalBoq = boqs.reduce((s, b) => s + b.total, 0);
          responseText = `Financial Audit for [${activeProj?.name}]: Current structural actual expenditure is ${activeProj?.actualCost.toLocaleString()} USD against a total allocation budget of ${activeProj?.budget.toLocaleString()} USD. Margin variance stands at ${((activeProj?.budget || 1) - (activeProj?.actualCost || 0)).toLocaleString()} USD remaining.`;
        } else if (query.includes('delay') || query.includes('schedule') || query.includes('timeline')) {
          responseText = `Timeline Predictor [${activeProj?.name}]: Overall progress stands at ${activeProj?.progress}%. Structural concrete milestones are currently marked in-progress. Delivery log alerts indicate cement delays which might affect slab pour by 3 days.`;
        } else if (query.includes('boq') || query.includes('quantities')) {
          responseText = `BOQ Review for [${activeProj?.name}]: Detected ${boqs.length} line items. Warning: Partition brickwork is still awaiting owner approval. Cost projections indicate steel is consuming 35% of raw material allocations.`;
        } else {
          responseText = `BuildFlow Copilot: Mapped to active workspace project [${activeProj?.name}]. I can audit critical safety issues, review material purchase schedules, flag budget variances, or estimate schedule delays based on daily site logbooks.`;
        }

        const assistMsg = { id: `aim_${Date.now()}_a`, role: 'assistant' as const, content: responseText, date: new Date().toISOString() };

        set((state) => ({
          aiMessages: [...state.aiMessages, userMsg, assistMsg],
        }));
      },
      clearAiChat: () => {
        set({
          aiMessages: [{ id: 'ai_1', role: 'assistant', content: 'Welcome to BuildFlow AI Copilot. How can I audit project budgets, analyze critical path safety hazards, or predict material delivery dates today?', date: new Date().toISOString() }]
        });
      },
      markNotificationsAsRead: () => {
        set((state) => ({
          notifications: state.notifications.map((n) => ({ ...n, read: true })),
        }));
      }
    }),
    {
      name: 'buildflow-erp-storage',
      // only store the state arrays
      partialize: (state) => ({
        projects: state.projects,
        boqItems: state.boqItems,
        planningTasks: state.planningTasks,
        procurementRequests: state.procurementRequests,
        vendors: state.vendors,
        inventory: state.inventory,
        siteLogs: state.siteLogs,
        issueTickets: state.issueTickets,
        crmLeads: state.crmLeads,
        invoices: state.invoices,
        expenses: state.expenses,
        employees: state.employees,
        documents: state.documents,
        notifications: state.notifications,
        activeCompanySlug: state.activeCompanySlug,
        activeProjectId: state.activeProjectId,
        simulatedRole: state.simulatedRole
      }),
    }
  )
);
