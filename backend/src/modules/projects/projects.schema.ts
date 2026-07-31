import { z } from 'zod';

export const createProjectSchema = z.object({
  code: z.string().optional(),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  clientName: z.string().optional(),
  customerId: z.string().optional(),
  location: z.string().optional(),
  budget: z.coerce.number().min(0).optional(),
  estimatedCost: z.coerce.number().min(0).optional(),
  managerId: z.string().optional(),
  status: z.string().optional(),
  priority: z.string().optional(),
  risk: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export const updateProjectSchema = createProjectSchema.partial();

export const createMilestoneSchema = z.object({
  projectId: z.string().optional(),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  dueDate: z.string().optional(),
  status: z.string().optional(),
});

export const updateMilestoneSchema = createMilestoneSchema.omit({ projectId: true }).partial();

export const createTaskSchema = z.object({
  projectId: z.string().optional(),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  assigneeId: z.string().optional(),
  status: z.string().optional(),
  priority: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  dependencies: z.array(z.string()).optional(),
  isCriticalPath: z.boolean().optional(),
});

export const updateTaskSchema = createTaskSchema.omit({ projectId: true }).partial();

export const addMemberSchema = z.object({
  projectId: z.string().optional(),
  userId: z.string().optional(),
  role: z.string().optional(),
});

export const createBoqItemSchema = z.object({
  projectId: z.string().optional(),
  code: z.string().optional(),
  description: z.string().optional(),
  unit: z.string().optional(),
  quantity: z.coerce.number().optional(),
  rate: z.coerce.number().optional(),
  materialCost: z.coerce.number().optional(),
  laborCost: z.coerce.number().optional(),
  equipmentCost: z.coerce.number().optional(),
  subcontractCost: z.coerce.number().optional(),
  taxes: z.coerce.number().optional(),
});

export const updateBoqItemSchema = createBoqItemSchema.omit({ projectId: true }).partial();

export const upsertProjectEstimationSchema = z.object({
  projectId: z.string().optional(),
  materialCost: z.coerce.number().min(0).optional(),
  labourCost: z.coerce.number().min(0).optional(),
  equipmentCost: z.coerce.number().min(0).optional(),
  transportCost: z.coerce.number().min(0).optional(),
  overheadCost: z.coerce.number().min(0).optional(),
  profitMargin: z.coerce.number().min(0).max(100).optional(),
  status: z.enum(['DRAFT', 'APPROVED_BASELINE']).optional(),
});

export const createTenderSchema = z.object({
  projectId: z.string().optional(),
  reference: z.string().optional(),
  title: z.string().min(1, 'Title is required'),
  boqCategory: z.string().optional(),
  closingDate: z.string().optional(),
  estimatedBudget: z.coerce.number().min(0).optional(),
  status: z.enum(['OPEN', 'EVALUATING', 'AWARDED']).optional(),
  bids: z.array(z.object({
    vendorId: z.string().optional(),
    vendorName: z.string().min(1),
    bidRate: z.coerce.number().min(0),
    completionDays: z.coerce.number().int().min(0).optional(),
    qualityRating: z.coerce.number().min(0).max(5).optional(),
    status: z.enum(['PENDING', 'AWARDED', 'REJECTED']).optional(),
  })).optional(),
});

export const updateTenderSchema = createTenderSchema.omit({ projectId: true }).partial();
