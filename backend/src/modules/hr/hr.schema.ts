import { z } from 'zod';

export const createDepartmentSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  code: z.string().min(1, 'Code is required'),
  description: z.string().nullable().optional(),
  offDays: z.array(z.string()).optional(),
  weeklyOffDays: z.array(z.number()).optional(),
  paidLeavesPerCycle: z.number().int().nonnegative().optional(),
  shortLeavesPerCycle: z.number().int().nonnegative().optional(),
  shifts: z.array(z.object({
    name: z.string().min(1),
    start: z.string().optional(),
    end: z.string().optional(),
    startTime: z.string().optional(),
    endTime: z.string().optional(),
    breakMinutes: z.number().optional(),
    breakHours: z.number().optional(),
    workHours: z.number().optional(),
  })).optional(),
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
  department: z.string().optional(),
  designationId: z.string().optional(),
  shiftId: z.string().optional(),
  roleId: z.string().optional(),
  roleName: z.string().optional(),
  salaryBasis: z.enum(['MONTHLY', 'DAILY', 'HOURLY']).optional().default('MONTHLY'),
  salary: z.number().nonnegative().optional().default(0),
  monthlySalary: z.number().nonnegative().optional(),
  dailyWorkHours: z.number().positive().optional().default(8.0),
  payrollCycle: z.string().optional().default('MONTHLY'),
  payrollCycleDay: z.number().int().optional().default(1),
  joiningDate: z.string().or(z.date().transform(d => d.toISOString())),
  userId: z.string().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'TERMINATED', 'ON_LEAVE', 'RESIGNED']).optional().default('ACTIVE'),
  country: z.string().optional(),
  state: z.string().optional(),
  city: z.string().optional(),
  address: z.string().optional(),
  bankName: z.string().optional(),
  accountHolderName: z.string().optional(),
  accountNumber: z.string().optional(),
  ifscCode: z.string().optional(),
  branch: z.string().optional(),
  upiId: z.string().optional(),
  password: z.string().min(8).or(z.literal('')).optional().nullable(),
  createLogin: z.boolean().optional().default(true),
});

export const updateEmployeeSchema = createEmployeeSchema.partial();

export const createAttendanceSchema = z.object({
  employeeId: z.string().min(1, 'Employee is required'),
  date: z.string().or(z.date().transform(d => d.toISOString())),
  checkIn: z.string().optional().nullable(),
  checkOut: z.string().optional().nullable(),
  status: z.enum([
    'PRESENT',
    'ABSENT',
    'HALF_DAY',
    'PAID_LEAVE',
    'CASUAL_LEAVE',
    'SICK_LEAVE',
    'SHORT_LEAVE',
    'UNPAID_LEAVE',
    'WEEKLY_OFF',
    'HOLIDAY',
    'REMOTE',
    'WORK_FROM_HOME',
    'LATE',
    'OVERTIME',
  ]).optional().default('PRESENT'),
  hoursWorked: z.number().optional(),
  workHours: z.number().optional(),
  overtimeHours: z.number().nonnegative().optional().default(0),
  overtimeAmount: z.number().nonnegative().optional().default(0),
  fineHours: z.number().nonnegative().optional().default(0),
  fineAmount: z.number().nonnegative().optional().default(0),
  notes: z.string().optional(),
});

const timeStringSchema = z.string().regex(/^\d{2}:\d{2}$/, 'Time must use HH:mm format');

export const attendanceSettingsSchema = z.object({
  general: z.object({
    companyTimezone: z.string().min(1).default('Asia/Kolkata'),
    officeStartTime: timeStringSchema.default('09:00'),
    officeEndTime: timeStringSchema.default('18:00'),
    workingHours: z.number().positive().default(8),
    breakDurationMinutes: z.number().int().nonnegative().default(60),
    weeklyOffDays: z.array(z.string()).default(['Sun']),
    multipleShiftSupport: z.boolean().default(false),
    nightShift: z.boolean().default(false),
    autoCheckout: z.boolean().default(false),
  }).partial().optional(),
  rules: z.object({
    graceTimeMinutes: z.number().int().nonnegative().default(10),
    lateAfterMinutes: z.number().int().nonnegative().default(15),
    minimumWorkingHours: z.number().positive().default(8),
    halfDayHours: z.number().positive().default(4),
    absentBelowHours: z.number().nonnegative().default(2),
    manualAttendance: z.boolean().default(true),
    backdatedAttendance: z.boolean().default(false),
    attendanceLockDays: z.number().int().nonnegative().default(3),
    attendanceApprovalRequired: z.boolean().default(false),
  }).partial().optional(),
  gps: z.object({
    enabled: z.boolean().default(false),
    geoFence: z.boolean().default(false),
    latitude: z.number().optional().nullable(),
    longitude: z.number().optional().nullable(),
    radiusMeters: z.number().int().positive().default(100),
    qrAttendance: z.boolean().default(false),
    faceRecognition: z.boolean().default(false),
    biometric: z.boolean().default(false),
    rfid: z.boolean().default(false),
    allowRemoteAttendance: z.boolean().default(false),
  }).partial().optional(),
  shifts: z.array(z.object({
    id: z.string().optional(),
    name: z.string().min(1),
    shiftStart: timeStringSchema,
    shiftEnd: timeStringSchema,
    breakMinutes: z.number().int().nonnegative().default(60),
    graceMinutes: z.number().int().nonnegative().default(10),
    workingHours: z.number().positive().default(8),
    employeeIds: z.array(z.string()).default([]),
    departmentIds: z.array(z.string()).default([]),
    projectIds: z.array(z.string()).default([]),
  })).optional(),
  overtime: z.object({
    enabled: z.boolean().default(false),
    minimumMinutes: z.number().int().nonnegative().default(30),
    startsAfterHours: z.number().positive().default(8),
    weekdayRate: z.number().nonnegative().default(1.5),
    weekendRate: z.number().nonnegative().default(2),
    holidayRate: z.number().nonnegative().default(2),
    managerApproval: z.boolean().default(true),
    hrApproval: z.boolean().default(true),
    payrollIntegration: z.boolean().default(true),
  }).partial().optional(),
  leaveIntegration: z.record(z.any()).optional(),
  payroll: z.object({
    monthlyPayrollDate: z.number().int().min(1).max(31).default(1),
    workingDaysMethod: z.string().default('CALENDAR_DAYS'),
    attendanceBasedPayroll: z.boolean().default(true),
    calendarBasedPayroll: z.boolean().default(false),
    overtimeIncluded: z.boolean().default(true),
    lateDeduction: z.boolean().default(false),
    halfDayDeduction: z.boolean().default(true),
    absentDeduction: z.boolean().default(true),
    pf: z.boolean().default(false),
    esi: z.boolean().default(false),
    professionalTax: z.boolean().default(false),
    tds: z.boolean().default(false),
    bonus: z.boolean().default(false),
    salaryAdvance: z.boolean().default(true),
    loanDeduction: z.boolean().default(true),
    bankTransfer: z.boolean().default(true),
    cash: z.boolean().default(true),
    upi: z.boolean().default(true),
    autoPayslip: z.boolean().default(false),
    defaultAbsentDeductionAmount: z.number().nonnegative().optional(),
    defaultHalfDayDeductionAmount: z.number().nonnegative().optional(),
    defaultUnpaidLeaveDeductionAmount: z.number().nonnegative().optional(),
  }).partial().optional(),
  notifications: z.record(z.any()).optional(),
  advanced: z.record(z.any()).optional(),
});

export const createRoleSchema = z.object({
  name: z.string().min(1, 'Role name is required'),
  slug: z.string().optional(),
  description: z.string().optional(),
  permissions: z.array(z.string()).optional().default([]),
});

export const updateRoleSchema = createRoleSchema.partial();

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

export const bankPaymentSchema = z.object({
  purpose: z.enum(['advance', 'loan', 'salary', 'manual_out', 'manual_in']).optional().default('advance'),
  staffId: z.string().optional(),
  employeeId: z.string().optional(),
  amount: z.number().positive('Amount must be positive'),
  monthlyEmi: z.number().positive().optional(),
  notes: z.string().optional(),
  details: z.string().optional(),
});

export const employeePaymentSchema = z.object({
  employeeId: z.string().min(1, 'Employee is required'),
  bankAccountId: z.string().min(1, 'Bank account is required'),
  paymentType: z.enum(['SALARY', 'ADVANCE', 'MANUAL_IN', 'MANUAL_OUT']),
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
  type: z.enum(['PAID_LEAVE', 'CASUAL_LEAVE', 'SICK_LEAVE', 'UNPAID_LEAVE', 'HALF_DAY', 'PL', 'CL', 'SL', 'LWP', 'SICK', 'CASUAL', 'ANNUAL', 'UNPAID']),
  startDate: z.string().or(z.date().transform(d => d.toISOString())),
  endDate: z.string().or(z.date().transform(d => d.toISOString())),
  reason: z.string().optional(),
});

export const createHolidaySchema = z.object({
  name: z.string().min(1, 'Name is required'),
  date: z.string().or(z.date().transform(d => d.toISOString())),
  departmentId: z.string().optional().nullable(),
  isPaid: z.boolean().optional().default(true),
  description: z.string().optional().nullable(),
});

export const createPayrollSchema = z.object({
  employeeId: z.string().optional(),
  month: z.number().int().min(1).max(12).optional(),
  year: z.number().int().positive().optional(),
  periodEnd: z.string().optional(),
  basicSalary: z.number().nonnegative().optional(),
  allowances: z.number().nonnegative().optional().default(0),
  deductions: z.number().nonnegative().optional().default(0),
});

export const payPayrollSchema = z.object({
  bankAccountId: z.string().min(1, 'Bank account is required'),
  amount: z.number().positive('Payment amount must be positive').optional(),
  details: z.string().optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().optional().default(100),
  departmentId: z.string().optional(),
  status: z.string().optional(),
  search: z.string().optional(),
});
