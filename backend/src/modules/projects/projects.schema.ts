import { z } from 'zod';

export const createProjectSchema = z.object({
  code: z.string().min(1, 'Code is required'),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  clientName: z.string().optional(),
  customerId: z.string().uuid().optional(),
  location: z.string().optional(),
  budget: z.number().min(0).optional(),
  estimatedCost: z.number().min(0).optional(),
  managerId: z.string().uuid().optional(),
  status: z.enum(['DRAFT', 'PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'CANCELLED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  risk: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime().optional(),
});

export const updateProjectSchema = createProjectSchema.partial();

export const createMilestoneSchema = z.object({
  projectId: z.string().uuid(),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  dueDate: z.string().datetime(),
  status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED', 'DELAYED']).optional(),
});

export const updateMilestoneSchema = createMilestoneSchema.omit({ projectId: true }).partial();

export const createTaskSchema = z.object({
  projectId: z.string().uuid(),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  assigneeId: z.string().uuid().optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  dependencies: z.array(z.string().uuid()).optional(),
  isCriticalPath: z.boolean().optional(),
});

export const updateTaskSchema = createTaskSchema.omit({ projectId: true }).partial();

export const addMemberSchema = z.object({
  projectId: z.string().uuid(),
  userId: z.string().uuid(),
  role: z.enum(['MANAGER', 'ENGINEER', 'SUPERVISOR', 'WORKER', 'VIEWER']).optional(),
});

export const createBoqItemSchema = z.object({
  projectId: z.string().uuid(),
  code: z.string().min(1, 'Code is required'),
  description: z.string().min(1, 'Description is required'),
  unit: z.string().min(1, 'Unit is required'),
  quantity: z.number().min(0),
  rate: z.number().min(0),
  materialCost: z.number().min(0).optional().default(0),
  laborCost: z.number().min(0).optional().default(0),
  equipmentCost: z.number().min(0).optional().default(0),
  subcontractCost: z.number().min(0).optional().default(0),
  taxes: z.number().min(0).optional().default(0),
});

export const updateBoqItemSchema = createBoqItemSchema.omit({ projectId: true }).partial();
