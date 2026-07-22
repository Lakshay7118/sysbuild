import { Router } from 'express';
import { HrController } from './hr.controller';
import {
  authenticate,
  resolveTenant,
  verifyTenantMembership,
  requirePermission,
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
  createLeaveRequestSchema,
  createPayrollSchema,
} from './hr.schema';

const router = Router();

router.use(authenticate, resolveTenant, verifyTenantMembership);

// Dashboard
router.get('/dashboard', requirePermission(PERMISSIONS.HR_READ), HrController.getDashboardStats);

// Departments
router.get('/departments', requirePermission(PERMISSIONS.HR_READ), HrController.listDepartments);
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
router.get('/employees/:id', requirePermission(PERMISSIONS.HR_READ), HrController.getEmployeeById);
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
router.get('/attendance', requirePermission(PERMISSIONS.HR_READ), HrController.listAttendance);
router.post(
  '/attendance',
  requirePermission(PERMISSIONS.HR_WRITE),
  validate(createAttendanceSchema),
  auditLog('Attendance'),
  HrController.createAttendance
);

// Leaves
router.get('/leaves', requirePermission(PERMISSIONS.HR_READ), HrController.listLeaves);
router.post(
  '/leaves',
  requirePermission(PERMISSIONS.HR_WRITE),
  validate(createLeaveRequestSchema),
  auditLog('LeaveRequest'),
  HrController.createLeaveRequest
);
router.patch(
  '/leaves/:id/approve',
  requirePermission(PERMISSIONS.HR_WRITE),
  auditLog('LeaveRequest'),
  HrController.approveLeave
);
router.patch(
  '/leaves/:id/reject',
  requirePermission(PERMISSIONS.HR_WRITE),
  auditLog('LeaveRequest'),
  HrController.rejectLeave
);

// Payroll
router.get('/payroll', requirePermission(PERMISSIONS.HR_READ), HrController.listPayroll);
router.post(
  '/payroll',
  requirePermission(PERMISSIONS.HR_WRITE),
  validate(createPayrollSchema),
  auditLog('Payroll'),
  HrController.createPayroll
);
router.patch(
  '/payroll/:id/process',
  requirePermission(PERMISSIONS.HR_WRITE),
  auditLog('Payroll'),
  HrController.processPayroll
);
router.patch(
  '/payroll/:id/pay',
  requirePermission(PERMISSIONS.HR_WRITE),
  auditLog('Payroll'),
  HrController.markPayrollPaid
);

export const hrRoutes = router;
