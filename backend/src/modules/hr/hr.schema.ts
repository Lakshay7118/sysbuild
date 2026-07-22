import { z } from 'zod';

export const createDepartmentSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  code: z.string().min(1, 'Code is required'),
});

export const updateDepartmentSchema = createDepartmentSchema.partial();

export const createDesignationSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  departmentId: z.string().uuid('Invalid department ID'),
  level: z.number().int().positive().optional(),
});

export const updateDesignationSchema = createDesignationSchema.partial();

export const createEmployeeSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email'),
  phone: z.string().optional(),
  departmentId: z.string().uuid('Invalid department ID'),
  designationId: z.string().uuid('Invalid designation ID').optional(),
  salary: z.number().nonnegative().optional(),
  joiningDate: z.string().datetime().or(z.date().transform(d => d.toISOString())),
  userId: z.string().uuid('Invalid user ID').optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'TERMINATED', 'ON_LEAVE']).optional(),
});

export const updateEmployeeSchema = createEmployeeSchema.partial();

export const createAttendanceSchema = z.object({
  employeeId: z.string().uuid('Invalid employee ID'),
  date: z.string().datetime().or(z.date().transform(d => d.toISOString())),
  checkIn: z.string().datetime().or(z.date().transform(d => d.toISOString())).optional(),
  checkOut: z.string().datetime().or(z.date().transform(d => d.toISOString())).optional(),
  status: z.enum(['PRESENT', 'ABSENT', 'HALF_DAY', 'LATE']).optional(),
  notes: z.string().optional(),
});

export const createLeaveRequestSchema = z.object({
  employeeId: z.string().uuid('Invalid employee ID'),
  type: z.enum(['SICK', 'CASUAL', 'ANNUAL', 'MATERNITY', 'UNPAID']),
  startDate: z.string().datetime().or(z.date().transform(d => d.toISOString())),
  endDate: z.string().datetime().or(z.date().transform(d => d.toISOString())),
  reason: z.string().optional(),
});

export const createPayrollSchema = z.object({
  employeeId: z.string().uuid('Invalid employee ID'),
  month: z.number().int().min(1).max(12),
  year: z.number().int().positive(),
  basicSalary: z.number().nonnegative(),
  allowances: z.number().nonnegative().optional().default(0),
  deductions: z.number().nonnegative().optional().default(0),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().optional().default(10),
  departmentId: z.string().uuid().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'TERMINATED', 'ON_LEAVE']).optional(),
  search: z.string().optional(),
});
