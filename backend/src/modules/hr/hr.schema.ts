import { z } from 'zod';

export const createDepartmentSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  code: z.string().min(1, 'Code is required'),
  description: z.string().optional(),
  offDays: z.array(z.string()).optional(),
  paidLeavesPerCycle: z.number().int().nonnegative().optional(),
  shortLeavesPerCycle: z.number().int().nonnegative().optional(),
  shifts: z.array(z.any()).optional(),
});

export const updateDepartmentSchema = createDepartmentSchema.partial();

export const createDesignationSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  departmentId: z.string().min(1, 'Invalid department ID'),
  level: z.number().int().positive().optional(),
});

export const updateDesignationSchema = createDesignationSchema.partial();

export const createEmployeeSchema = z.object({
  employeeCode: z.string().optional(),
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email'),
  phone: z.string().optional(),
  departmentId: z.string().optional(),
  designationId: z.string().optional(),
  roleId: z.string().optional(),
  salaryBasis: z.enum(['MONTHLY', 'DAILY', 'HOURLY']).optional().default('MONTHLY'),
  salary: z.number().nonnegative().optional().default(0),
  dailyWorkHours: z.number().positive().optional().default(8.0),
  payrollCycle: z.string().optional().default('MONTHLY'),
  joiningDate: z.string().or(z.date().transform(d => d.toISOString())),
  userId: z.string().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'TERMINATED', 'ON_LEAVE', 'RESIGNED']).optional().default('ACTIVE'),
  country: z.string().optional(),
  state: z.string().optional(),
  city: z.string().optional(),
  address: z.string().optional(),
  bankName: z.string().optional(),
  accountNumber: z.string().optional(),
  ifscCode: z.string().optional(),
  upiId: z.string().optional(),
  password: z.string().min(8).optional(),
  createLogin: z.boolean().optional().default(true),
});

export const updateEmployeeSchema = createEmployeeSchema.partial();

export const createAttendanceSchema = z.object({
  employeeId: z.string().min(1, 'Employee is required'),
  date: z.string().or(z.date().transform(d => d.toISOString())),
  checkIn: z.string().optional(),
  checkOut: z.string().optional(),
  status: z.enum(['PRESENT', 'ABSENT', 'HALF_DAY', 'PAID_LEAVE', 'SHORT_LEAVE', 'WEEKLY_OFF']).optional().default('PRESENT'),
  hoursWorked: z.number().optional(),
  overtimeHours: z.number().nonnegative().optional().default(0),
  fineAmount: z.number().nonnegative().optional().default(0),
  notes: z.string().optional(),
});

export const createRoleSchema = z.object({
  name: z.string().min(1, 'Role name is required'),
  slug: z.string().optional(),
  description: z.string().optional(),
  permissions: z.array(z.string()).optional().default([]),
});

export const createBankSchema = z.object({
  accountName: z.string().min(1, 'Account name is required'),
  bankName: z.string().min(1, 'Bank name is required'),
  accountNumber: z.string().min(1, 'Account number is required'),
  ifscCode: z.string().optional(),
  balance: z.number().nonnegative().optional().default(0),
});

export const depositBankSchema = z.object({
  amount: z.number().positive('Deposit amount must be positive'),
  partyName: z.string().optional().default('Bank deposit'),
  details: z.string().optional().default('Payment in'),
});

export const employeePaymentSchema = z.object({
  employeeId: z.string().min(1, 'Employee is required'),
  bankAccountId: z.string().min(1, 'Bank account is required'),
  paymentType: z.enum(['SALARY', 'ADVANCE']),
  amount: z.number().positive('Payment amount must be positive'),
  month: z.number().int().min(1).max(12).optional(),
  year: z.number().int().positive().optional(),
  details: z.string().optional(),
});

export const createLoanSchema = z.object({
  employeeId: z.string().min(1, 'Employee is required'),
  bankAccountId: z.string().min(1, 'Bank account is required'),
  totalAmount: z.number().positive('Loan amount must be positive'),
  monthlyEmi: z.number().positive('Monthly EMI must be positive'),
  notes: z.string().optional(),
});

export const createLeaveRequestSchema = z.object({
  employeeId: z.string().min(1, 'Invalid employee ID'),
  type: z.enum(['SICK', 'CASUAL', 'ANNUAL', 'MATERNITY', 'UNPAID']),
  startDate: z.string().or(z.date().transform(d => d.toISOString())),
  endDate: z.string().or(z.date().transform(d => d.toISOString())),
  reason: z.string().optional(),
});

export const createPayrollSchema = z.object({
  employeeId: z.string().min(1, 'Invalid employee ID'),
  month: z.number().int().min(1).max(12),
  year: z.number().int().positive(),
  basicSalary: z.number().nonnegative().optional(),
  allowances: z.number().nonnegative().optional().default(0),
  deductions: z.number().nonnegative().optional().default(0),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().optional().default(100),
  departmentId: z.string().optional(),
  status: z.string().optional(),
  search: z.string().optional(),
});
