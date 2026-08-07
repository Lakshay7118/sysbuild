import { Router } from 'express';
import { HrController } from './hr.controller';
import {
  authenticate,
  resolveTenant,
  verifyTenantMembership,
  requirePermission,
  requireEnabledModule,
  PERMISSIONS,
  validate,
  auditLog,
} from '../../shared/middlewares';
import {
  createDepartmentSchema,
  updateDepartmentSchema,
  createDesignationSchema,
  updateDesignationSchema,
  createEmployeeSchema,
  updateEmployeeSchema,
  createAttendanceSchema,
  createRoleSchema,
  updateRoleSchema,
  createBankSchema,
  depositBankSchema,
  employeePaymentSchema,
  createLoanSchema,
  createHolidaySchema,
} from './hr.schema';

const router = Router();

router.use(authenticate, resolveTenant, verifyTenantMembership);
router.use(requireEnabledModule('hr'));

// Dashboard
router.get('/dashboard', requirePermission(PERMISSIONS.HR_READ), HrController.getDashboardStats);

// Roles
router.get('/roles', requirePermission(PERMISSIONS.HR_READ, PERMISSIONS.ADMIN_READ, PERMISSIONS.ADMIN_MANAGE_ROLES), HrController.listRoles);
router.post(
  '/roles',
  requirePermission(PERMISSIONS.HR_WRITE, PERMISSIONS.ADMIN_MANAGE_ROLES),
  validate(createRoleSchema),
  auditLog('Role'),
  HrController.createRole
);
router.patch(
  '/roles/:id',
  requirePermission(PERMISSIONS.HR_WRITE, PERMISSIONS.ADMIN_MANAGE_ROLES),
  validate(updateRoleSchema),
  auditLog('Role'),
  HrController.updateRole
);
router.patch(
  '/roles/:id/archive',
  requirePermission(PERMISSIONS.HR_WRITE, PERMISSIONS.ADMIN_MANAGE_ROLES),
  auditLog('Role'),
  HrController.archiveRole
);
router.patch(
  '/roles/:id/restore',
  requirePermission(PERMISSIONS.HR_WRITE, PERMISSIONS.ADMIN_MANAGE_ROLES),
  auditLog('Role'),
  HrController.restoreRole
);
router.delete(
  '/roles/:id',
  requirePermission(PERMISSIONS.HR_DELETE, PERMISSIONS.ADMIN_MANAGE_ROLES),
  auditLog('Role'),
  HrController.permanentlyDeleteRole
);

// Departments
router.get('/departments', requirePermission(PERMISSIONS.HR_READ), HrController.listDepartments);
router.get('/departments/:id', requirePermission(PERMISSIONS.HR_READ), HrController.getDepartmentById);
router.post(
  '/departments',
  requirePermission(PERMISSIONS.HR_WRITE),
  validate(createDepartmentSchema),
  auditLog('Department'),
  HrController.createDepartment
);
router.patch(
  '/departments/:id',
  requirePermission(PERMISSIONS.HR_WRITE),
  validate(updateDepartmentSchema),
  auditLog('Department'),
  HrController.updateDepartment
);
router.delete(
  '/departments/:id',
  requirePermission(PERMISSIONS.HR_DELETE),
  auditLog('Department'),
  HrController.deleteDepartment
);

// Designations
router.get('/designations', requirePermission(PERMISSIONS.HR_READ), HrController.listDesignations);
router.post(
  '/designations',
  requirePermission(PERMISSIONS.HR_WRITE),
  validate(createDesignationSchema),
  auditLog('Designation'),
  HrController.createDesignation
);
router.patch(
  '/designations/:id',
  requirePermission(PERMISSIONS.HR_WRITE),
  validate(updateDesignationSchema),
  auditLog('Designation'),
  HrController.updateDesignation
);

// Employees
router.get('/employees', requirePermission(PERMISSIONS.HR_READ), HrController.listEmployees);
router.post(
  '/employees',
  requirePermission(PERMISSIONS.HR_WRITE),
  validate(createEmployeeSchema),
  auditLog('Employee'),
  HrController.createEmployee
);
router.get('/staff', requirePermission(PERMISSIONS.HR_READ), HrController.listEmployees);
router.post(
  '/staff',
  requirePermission(PERMISSIONS.HR_WRITE),
  validate(createEmployeeSchema),
  auditLog('Employee'),
  HrController.createEmployee
);
router.post(
  '/contact-staff',
  requirePermission(PERMISSIONS.HR_WRITE),
  validate(createEmployeeSchema),
  auditLog('Employee'),
  HrController.createEmployee
);
router.get('/employees/:id', requirePermission(PERMISSIONS.HR_READ), HrController.getEmployeeById);
router.post(
  '/employees/:id/reset-credentials',
  requirePermission(PERMISSIONS.HR_WRITE),
  auditLog('EmployeeCredentials'),
  HrController.resetEmployeeCredentials
);
router.patch(
  '/employees/:id',
  requirePermission(PERMISSIONS.HR_WRITE),
  validate(updateEmployeeSchema),
  auditLog('Employee'),
  HrController.updateEmployee
);
router.delete(
  '/employees/:id',
  requirePermission(PERMISSIONS.HR_DELETE),
  auditLog('Employee'),
  HrController.deleteEmployee
);

// Attendance
router.get('/attendance/settings', requirePermission(PERMISSIONS.HR_READ), HrController.getAttendanceSettings);
router.patch(
  '/attendance/settings',
  requirePermission(PERMISSIONS.HR_WRITE),
  auditLog('AttendanceSettings'),
  HrController.updateAttendanceSettings
);
router.get('/attendance', requirePermission(PERMISSIONS.HR_READ), HrController.listAttendance);
router.post(
  '/attendance',
  requirePermission(PERMISSIONS.HR_WRITE),
  validate(createAttendanceSchema),
  auditLog('Attendance'),
  HrController.markAttendance
);
router.delete(
  '/attendance',
  requirePermission(PERMISSIONS.HR_WRITE),
  auditLog('Attendance'),
  HrController.deleteAttendance
);

// Payroll
router.get('/payroll', requirePermission(PERMISSIONS.HR_READ), HrController.listPayroll);
router.post(
  '/payroll/generate',
  requirePermission(PERMISSIONS.HR_WRITE),
  auditLog('Payroll'),
  HrController.generatePayroll
);
router.patch(
  '/payroll/:id/status',
  requirePermission(PERMISSIONS.HR_WRITE),
  auditLog('Payroll'),
  HrController.updatePayrollStatus
);
router.post(
  '/payroll/:id/pay',
  requirePermission(PERMISSIONS.HR_WRITE),
  auditLog('Payroll'),
  HrController.payPayroll
);

// Holidays
router.get('/holidays', requirePermission(PERMISSIONS.HR_READ), HrController.listHolidays);
router.post(
  '/holidays',
  requirePermission(PERMISSIONS.HR_WRITE),
  validate(createHolidaySchema),
  auditLog('Holiday'),
  HrController.createHoliday
);
router.delete(
  '/holidays/:id',
  requirePermission(PERMISSIONS.HR_DELETE),
  auditLog('Holiday'),
  HrController.deleteHoliday
);

// Leave Approval Workflow
router.patch(
  '/leaves/:id/approve',
  requirePermission(PERMISSIONS.HR_WRITE),
  auditLog('LeaveRequest'),
  HrController.approveLeaveRequest
);
router.patch(
  '/leaves/:id/reject',
  requirePermission(PERMISSIONS.HR_WRITE),
  auditLog('LeaveRequest'),
  HrController.rejectLeaveRequest
);

// Banks & Advances
router.get('/loans', requirePermission(PERMISSIONS.HR_READ), HrController.listLoans);
router.post(
  '/loans',
  requirePermission(PERMISSIONS.HR_WRITE),
  validate(createLoanSchema),
  auditLog('HrLoan'),
  HrController.issueLoan
);
router.get('/banks', requirePermission(PERMISSIONS.HR_READ), HrController.listBankAccounts);
router.post(
  '/banks',
  requirePermission(PERMISSIONS.HR_WRITE),
  validate(createBankSchema),
  auditLog('HrBankAccount'),
  HrController.createBankAccount
);
router.post(
  '/banks/:id/deposit',
  requirePermission(PERMISSIONS.HR_WRITE),
  validate(depositBankSchema),
  auditLog('HrBankTransaction'),
  HrController.depositMoney
);
router.post(
  '/banks/:id/payment',
  requirePermission(PERMISSIONS.HR_WRITE),
  auditLog('HrBankTransaction'),
  HrController.makeBankPayment
);
router.post(
  '/payments',
  requirePermission(PERMISSIONS.HR_WRITE),
  validate(employeePaymentSchema),
  auditLog('HrBankTransaction'),
  HrController.makeEmployeePayment
);
router.get('/transactions', requirePermission(PERMISSIONS.HR_READ), HrController.listBankTransactions);

export const hrRoutes = router;
