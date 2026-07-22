export type Role = 'OWNER' | 'ADMIN' | 'MEMBER';

export interface Member {
  id: string;
  name: string;
  email: string;
  role: Role;
  orgId: string;
}

export interface Enquiry {
  id: string;
  companyName: string;
  ownerName: string;
  email: string;
  phone: string;
  projectSize: string;
  message: string;
  status: 'PENDING' | 'CONTACTED' | 'PAID' | 'APPROVED';
  createdAt: string;
}

export interface Company {
  id: string;
  name: string;
  slug: string;
  ownerName: string;
  ownerEmail: string;
  plan: 'BASIC' | 'PRO' | 'ENTERPRISE';
  status: 'TRIAL' | 'ACTIVE' | 'SUSPENDED';
  totalPaid: number;
  createdAt: string;
}

export interface BoqItem {
  id: string;
  companyId: string;
  code: string;
  description: string;
  unit: string;
  quantity: number;
  rate: number;
  total: number;
}

export interface ProcurementRequest {
  id: string;
  companyId: string;
  itemName: string;
  quantity: number;
  unit: string;
  vendor: string;
  cost: number;
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'ORDERED';
  requestedBy: string;
  date: string;
}

export interface SiteLog {
  id: string;
  companyId: string;
  projectName: string;
  weather: 'Sunny' | 'Rainy' | 'Overcast' | 'Windy';
  progressDescription: string;
  laborCount: number;
  status: 'NORMAL' | 'DELAYED' | 'CRITICAL';
  date: string;
}

export interface WorkforceMember {
  id: string;
  companyId: string;
  name: string;
  trade: 'Site Engineer' | 'Project Manager' | 'Mason' | 'Carpenter' | 'Electrician' | 'Plumber';
  status: 'ACTIVE' | 'ON_LEAVE';
  phone: string;
}

export interface TenantInvoice {
  id: string;
  companyId: string;
  invoiceNumber: string;
  clientName: string;
  clientEmail: string;
  amount: number;
  status: 'PAID' | 'PENDING' | 'OVERDUE';
  date: string;
}

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

// In-Memory SaaS Database
export interface SaaSDB {
  members: Member[];
  enquiries: Enquiry[];
  companies: Company[];
  boqItems: BoqItem[];
  procurementRequests: ProcurementRequest[];
  siteLogs: SiteLog[];
  workforce: WorkforceMember[];
  invoices: TenantInvoice[];
  notifications: SystemNotification[];
}

const INITIAL_SaaS_DB: SaaSDB = {
  members: [
    { id: 'usr_frank', name: 'Frank Castle', email: 'frank@buildco.com', role: 'OWNER', orgId: 'comp_buildco' },
    { id: 'usr_sarah', name: 'Sarah Connor', email: 'sarah@buildco.com', role: 'ADMIN', orgId: 'comp_buildco' },
    { id: 'usr_dave', name: 'Dave Miller', email: 'dave@buildco.com', role: 'MEMBER', orgId: 'comp_buildco' },
    
    { id: 'usr_marcus', name: 'Marcus Aurelius', email: 'marcus@apexbuilders.com', role: 'OWNER', orgId: 'comp_apex' },
    { id: 'usr_alex', name: 'Alex Vance', email: 'alex@apexbuilders.com', role: 'ADMIN', orgId: 'comp_apex' },
    { id: 'usr_gordon', name: 'Gordon Freeman', email: 'gordon@apexbuilders.com', role: 'MEMBER', orgId: 'comp_apex' }
  ],
  enquiries: [
    {
      id: 'enq_1',
      companyName: 'Constructo Group',
      ownerName: 'Robert Dow',
      email: 'robert@constructo.com',
      phone: '+1-555-9010',
      projectSize: 'Medium ($1M - $10M)',
      message: 'Looking for a unified ERP to track BOQ planning and site labor operations across 4 high-rise projects.',
      status: 'PENDING',
      createdAt: '2026-07-15T09:00:00Z'
    },
    {
      id: 'enq_2',
      companyName: 'Nova Development',
      ownerName: 'Alice Green',
      email: 'alice@novadev.com',
      phone: '+1-555-9020',
      projectSize: 'Large (> $10M)',
      message: 'Demo was great! Billed payment for Enterprise license. Ready for admin activation.',
      status: 'PAID',
      createdAt: '2026-07-16T11:00:00Z'
    },
    {
      id: 'enq_3',
      companyName: 'BuildCo Construction',
      ownerName: 'Frank Castle',
      email: 'frank@buildco.com',
      phone: '+1-555-1234',
      projectSize: 'Large (> $10M)',
      message: 'Payment completed. Active client onboarding conversion.',
      status: 'APPROVED',
      createdAt: '2026-07-10T10:00:00Z'
    }
  ],
  companies: [
    {
      id: 'comp_buildco',
      name: 'BuildCo Construction',
      slug: 'buildco',
      ownerName: 'Frank Castle',
      ownerEmail: 'frank@buildco.com',
      plan: 'ENTERPRISE',
      status: 'ACTIVE',
      totalPaid: 2999,
      createdAt: '2026-07-10T10:05:00Z'
    },
    {
      id: 'comp_apex',
      name: 'Apex Builders LLC',
      slug: 'apex',
      ownerName: 'Marcus Aurelius',
      ownerEmail: 'marcus@apexbuilders.com',
      plan: 'PRO',
      status: 'ACTIVE',
      totalPaid: 1499,
      createdAt: '2026-07-12T14:30:00Z'
    },
    {
      id: 'comp_vertex',
      name: 'Vertex Projects',
      slug: 'vertex',
      ownerName: 'John Vertex',
      ownerEmail: 'john@vertex.com',
      plan: 'BASIC',
      status: 'SUSPENDED', // Simulates subscription expiration/lock
      totalPaid: 499,
      createdAt: '2026-07-01T08:00:00Z'
    }
  ],
  boqItems: [
    // BuildCo BOQ Items
    { id: 'boq_1', companyId: 'comp_buildco', code: 'A.01', description: 'Excavation in soft soil for column footings', unit: 'cum', quantity: 450, rate: 12.5, total: 5625 },
    { id: 'boq_2', companyId: 'comp_buildco', code: 'B.03', description: 'Reinforced concrete M25 grade in superstructure slabs', unit: 'cum', quantity: 280, rate: 85, total: 23800 },
    { id: 'boq_3', companyId: 'comp_buildco', code: 'C.12', description: 'High-strength steel reinforcement bar (TMT)', unit: 'ton', quantity: 34, rate: 650, total: 22100 },
    { id: 'boq_4', companyId: 'comp_buildco', code: 'D.05', description: 'Brick masonry with cement mortar (1:4)', unit: 'sqm', quantity: 1200, rate: 18, total: 21600 },
    
    // Apex Builders BOQ Items
    { id: 'boq_5', companyId: 'comp_apex', code: 'A.01', description: 'Site clearing and grubbing', unit: 'sqm', quantity: 5000, rate: 1.8, total: 9000 },
    { id: 'boq_6', companyId: 'comp_apex', code: 'B.01', description: 'Concrete masonry unit foundation blockwork', unit: 'nos', quantity: 8000, rate: 2.2, total: 17600 },
    { id: 'boq_7', companyId: 'comp_apex', code: 'C.02', description: 'Structural steel I-beams erection work', unit: 'ton', quantity: 15, rate: 950, total: 14250 }
  ],
  procurementRequests: [
    // BuildCo requests
    { id: 'pr_1', companyId: 'comp_buildco', itemName: 'Cement bags (Grade 53)', quantity: 500, unit: 'bags', vendor: 'LafargeHolcim', cost: 3500, status: 'APPROVED', requestedBy: 'Sarah PM', date: '2026-07-14' },
    { id: 'pr_2', companyId: 'comp_buildco', itemName: 'Deformed Steel Bars (12mm)', quantity: 10, unit: 'tons', vendor: 'ArcelorMittal', cost: 6800, status: 'PENDING_APPROVAL', requestedBy: 'Dave Site Lead', date: '2026-07-15' },
    { id: 'pr_3', companyId: 'comp_buildco', itemName: 'Ready Mix Concrete (M30)', quantity: 45, unit: 'cum', vendor: 'CEMEX', cost: 4100, status: 'PENDING_APPROVAL', requestedBy: 'Dave Site Lead', date: '2026-07-16' },

    // Apex requests
    { id: 'pr_4', companyId: 'comp_apex', itemName: 'PVC Electrical Conduit pipes', quantity: 1200, unit: 'meters', vendor: 'Schneider Electric', cost: 1800, status: 'APPROVED', requestedBy: 'Alex PM', date: '2026-07-15' },
    { id: 'pr_5', companyId: 'comp_apex', itemName: 'Structural Lumber (2x4)', quantity: 200, unit: 'nos', vendor: 'Home Depot Pro', cost: 1200, status: 'PENDING_APPROVAL', requestedBy: 'John PM', date: '2026-07-16' }
  ],
  siteLogs: [
    // BuildCo Site logs
    { id: 'sl_1', companyId: 'comp_buildco', projectName: 'BuildCo Site Alpha (Metropolitan Tower)', weather: 'Sunny', progressDescription: 'Poured foundation concrete for Block B. Steel fixing for Level 1 pillars in progress.', laborCount: 42, status: 'NORMAL', date: '2026-07-15' },
    { id: 'sl_2', companyId: 'comp_buildco', projectName: 'BuildCo Site Alpha (Metropolitan Tower)', weather: 'Sunny', progressDescription: 'Setting shuttering panels for Level 1 roof slab. Concrete mixer delayed by 2 hours.', laborCount: 38, status: 'DELAYED', date: '2026-07-16' },

    // Apex Site logs
    { id: 'sl_3', companyId: 'comp_apex', projectName: 'Apex Residential Hub', weather: 'Rainy', progressDescription: 'Heavy rainfall forced excavation stop. Team moved to indoor electrical wiring routing.', laborCount: 15, status: 'DELAYED', date: '2026-07-16' }
  ],
  workforce: [
    // BuildCo Team
    { id: 'wf_1', companyId: 'comp_buildco', name: 'Dave Miller', trade: 'Site Engineer', status: 'ACTIVE', phone: '+1-555-2231' },
    { id: 'wf_2', companyId: 'comp_buildco', name: 'Sarah Connor', trade: 'Project Manager', status: 'ACTIVE', phone: '+1-555-2232' },
    { id: 'wf_3', companyId: 'comp_buildco', name: 'James Carter', trade: 'Mason', status: 'ACTIVE', phone: '+1-555-2233' },
    { id: 'wf_4', companyId: 'comp_buildco', name: 'Alan Walker', trade: 'Carpenter', status: 'ON_LEAVE', phone: '+1-555-2234' },

    // Apex Team
    { id: 'wf_5', companyId: 'comp_apex', name: 'Alex Vance', trade: 'Project Manager', status: 'ACTIVE', phone: '+1-555-5001' },
    { id: 'wf_6', companyId: 'comp_apex', name: 'Gordon Freeman', trade: 'Site Engineer', status: 'ACTIVE', phone: '+1-555-5002' }
  ],
  invoices: [
    // BuildCo Invoices
    { id: 'tinv_1', companyId: 'comp_buildco', invoiceNumber: 'BCO-2026-01', clientName: 'City Planners Corp', clientEmail: 'billing@cityplanners.com', amount: 85000, status: 'PAID', date: '2026-07-01' },
    { id: 'tinv_2', companyId: 'comp_buildco', invoiceNumber: 'BCO-2026-02', clientName: 'Urban Developers', clientEmail: 'accounts@urbandev.com', amount: 45000, status: 'PENDING', date: '2026-07-15' },

    // Apex Invoices
    { id: 'tinv_3', companyId: 'comp_apex', invoiceNumber: 'APX-2026-01', clientName: 'Oakridge Residential', clientEmail: 'finance@oakridge.com', amount: 32000, status: 'PAID', date: '2026-07-10' }
  ],
  notifications: [
    { id: 'snot_1', title: 'New Demo Request', message: 'Nova Development submitted an inquiry.', read: false, createdAt: '2026-07-16T11:00:00Z' },
    { id: 'snot_2', title: 'Payment Received', message: 'Nova Development marked payment status as PAID.', read: false, createdAt: '2026-07-16T11:05:00Z' }
  ]
};

// Next.js hot-reload persistence check
const globalForSaaS = global as unknown as { saasDb: SaaSDB };
export const db = globalForSaaS.saasDb || INITIAL_SaaS_DB;
if (process.env.NODE_ENV !== 'production') globalForSaaS.saasDb = db;
