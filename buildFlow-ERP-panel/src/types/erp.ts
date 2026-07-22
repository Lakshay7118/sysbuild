export type ProjectStatus = 'PLANNING' | 'RUNNING' | 'COMPLETED' | 'DELAYED';
export type PriorityLevel = 'LOW' | 'MEDIUM' | 'HIGH';
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'REVIEW' | 'DONE';
export type ProcurementStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'ORDERED' | 'DELIVERED';
export type SeverityLevel = 'LOW' | 'MEDIUM' | 'CRITICAL';
export type IssueStatus = 'OPEN' | 'RESOLVED';
export type LeadStage = 'NEW' | 'CONTACTED' | 'PROPOSAL' | 'CONVERTED';
export type InvoiceStatus = 'PAID' | 'PENDING' | 'OVERDUE';
export type DocType = 'DRAWING' | 'CONTRACT' | 'BLUEPRINT' | 'PHOTO';

export interface Milestone {
  id: string;
  title: string;
  dueDate: string;
  completed: boolean;
  dependencies: string[];
}

export interface Project {
  id: string;
  companyId: string;
  name: string;
  code: string;
  client: string;
  location: string;
  budget: number;
  estimatedCost: number;
  actualCost: number;
  manager: string;
  status: ProjectStatus;
  progress: number;
  priority: PriorityLevel;
  risk: RiskLevel;
  startDate: string;
  endDate: string;
  members: string[];
  milestones: Milestone[];
}

export interface BoqItem {
  id: string;
  projectId: string;
  code: string;
  description: string;
  unit: string;
  quantity: number;
  rate: number;
  materialCost: number;
  laborCost: number;
  equipmentCost: number;
  subcontractCost: number;
  taxes: number;
  total: number;
  version: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export interface PlanningTask {
  id: string;
  projectId: string;
  title: string;
  description: string;
  assignee: string;
  status: TaskStatus;
  startDate: string;
  endDate: string;
  dependencies: string[];
  isCriticalPath: boolean;
}

export interface ProcurementRequest {
  id: string;
  projectId: string;
  itemName: string;
  quantity: number;
  unit: string;
  vendorId: string;
  cost: number;
  status: ProcurementStatus;
  requestedBy: string;
  date: string;
  poNumber?: string;
  rfqId?: string;
}

export interface Vendor {
  id: string;
  companyId: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  rating: number;
  category: string;
}

export interface InventoryItem {
  id: string;
  companyId: string;
  itemName: string;
  category: string;
  stockLevel: number;
  unit: string;
  minStock: number;
  warehouse: string;
  lastUpdated: string;
}

export interface SiteLog {
  id: string;
  projectId: string;
  date: string;
  weather: 'Sunny' | 'Rainy' | 'Overcast' | 'Windy';
  progressDescription: string;
  laborCount: number;
  status: 'NORMAL' | 'DELAYED' | 'CRITICAL';
  safetyScore: number;
  machineryStatus: string;
  issuesCount: number;
}

export interface IssueTicket {
  id: string;
  projectId: string;
  title: string;
  severity: SeverityLevel;
  status: IssueStatus;
  dateLogged: string;
  resolvedDate?: string;
}

export interface CrmLead {
  id: string;
  companyId: string;
  companyName: string;
  ownerName: string;
  email: string;
  phone: string;
  stage: LeadStage;
  value: number;
  date: string;
  source?: string; // e.g., 'Referral' | 'Direct Ads' | 'Events' | 'Website'
  priority?: 'LOW' | 'MEDIUM' | 'HIGH';
}

export interface Invoice {
  id: string;
  companyId: string;
  projectId: string;
  invoiceNumber: string;
  clientName: string;
  clientEmail: string;
  amount: number;
  status: InvoiceStatus;
  date: string;
  dueDate: string;
}

export interface Expense {
  id: string;
  projectId: string;
  category: string;
  amount: number;
  description: string;
  date: string;
  status: 'PAID' | 'PENDING';
}

export interface Employee {
  id: string;
  companyId: string;
  name: string;
  email: string;
  department: string;
  role: string;
  phone: string;
  salary: number;
  attendanceRate: number; // percentage
  status: 'ACTIVE' | 'ON_LEAVE';
}

export interface Document {
  id: string;
  projectId: string;
  name: string;
  type: DocType;
  version: string;
  uploadedBy: string;
  date: string;
  status: 'PENDING' | 'APPROVED';
}
