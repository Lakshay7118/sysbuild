import { Request, Response, NextFunction } from 'express';
import { HrService } from './hr.service';
import { sendSuccess, sendCreated } from '../../shared/utils/response';
import {
  createDepartmentSchema,
  updateDepartmentSchema,
  createDesignationSchema,
  updateDesignationSchema,
  createEmployeeSchema,
  updateEmployeeSchema,
  createAttendanceSchema,
  attendanceSettingsSchema,
  createRoleSchema,
  updateRoleSchema,
  createBankSchema,
  depositBankSchema,
  employeePaymentSchema,
  createLoanSchema,
} from './hr.schema';

export class HrController {
  // Department
  static async listDepartments(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrService.listDepartments(req.tenantId!);
      return sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  static async createDepartment(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createDepartmentSchema.parse(req.body);
      const result = await HrService.createDepartment(req.tenantId!, data);
      return sendCreated(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async updateDepartment(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateDepartmentSchema.parse(req.body);
      const result = await HrService.updateDepartment(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async deleteDepartment(req: Request, res: Response, next: NextFunction) {
    try {
      await HrService.deleteDepartment(req.tenantId!, req.params.id as string);
      return sendSuccess(res, { message: 'Department deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  // Designation
  static async listDesignations(req: Request, res: Response, next: NextFunction) {
    try {
      const { departmentId } = req.query;
      const data = await HrService.listDesignations(req.tenantId!, departmentId as string);
      return sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  static async createDesignation(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createDesignationSchema.parse(req.body);
      const result = await HrService.createDesignation(req.tenantId!, data);
      return sendCreated(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async updateDesignation(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateDesignationSchema.parse(req.body);
      const result = await HrService.updateDesignation(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  // Roles
  static async listRoles(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrService.listRoles(req.tenantId!, { archived: req.query.archived === 'true' });
      return sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  static async createRole(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createRoleSchema.parse(req.body);
      const result = await HrService.createRole(req.tenantId!, data);
      return sendCreated(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async updateRole(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateRoleSchema.parse(req.body);
      const result = await HrService.updateRole(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async archiveRole(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await HrService.archiveRole(req.tenantId!, req.params.id as string);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async restoreRole(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await HrService.restoreRole(req.tenantId!, req.params.id as string);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async permanentlyDeleteRole(req: Request, res: Response, next: NextFunction) {
    try {
      await HrService.permanentlyDeleteRole(req.tenantId!, req.params.id as string);
      return sendSuccess(res, { message: 'Role permanently deleted' });
    } catch (error) {
      next(error);
    }
  }

  // Employee
  static async listEmployees(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await HrService.listEmployees(req.tenantId!, req.query);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async getEmployeeById(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrService.getEmployeeById(req.tenantId!, req.params.id as string);
      return sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  static async createEmployee(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createEmployeeSchema.parse(req.body);
      const result = await HrService.createEmployee(req.tenantId!, data);
      return sendCreated(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async updateEmployee(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateEmployeeSchema.parse(req.body);
      const result = await HrService.updateEmployee(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async deleteEmployee(req: Request, res: Response, next: NextFunction) {
    try {
      await HrService.deleteEmployee(req.tenantId!, req.params.id as string);
      return sendSuccess(res, { message: 'Employee terminated successfully' });
    } catch (error) {
      next(error);
    }
  }

  // Attendance
  static async getAttendanceSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrService.getAttendanceSettings(req.tenantId!);
      return sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  static async updateAttendanceSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const data = attendanceSettingsSchema.parse(req.body);
      const result = await HrService.updateAttendanceSettings(req.tenantId!, data);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async listAttendance(req: Request, res: Response, next: NextFunction) {
    try {
      const { employeeId, startDate, endDate } = req.query as any;
      const data = await HrService.listAttendance(
        req.tenantId!,
        employeeId,
        startDate ? String(startDate) : undefined,
        endDate ? String(endDate) : undefined
      );
      return sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  static async markAttendance(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createAttendanceSchema.parse(req.body);
      const result = await HrService.markAttendance(req.tenantId!, data);
      return sendCreated(res, result);
    } catch (error) {
      next(error);
    }
  }

  // Payroll
  static async listPayroll(req: Request, res: Response, next: NextFunction) {
    try {
      const { month, year } = req.query as any;
      const data = await HrService.listPayroll(
        req.tenantId!,
        month ? Number(month) : undefined,
        year ? Number(year) : undefined
      );
      return sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  static async generatePayroll(req: Request, res: Response, next: NextFunction) {
    try {
      const { employeeId, month, year } = req.body;
      const result = await HrService.generatePayroll(req.tenantId!, {
        employeeId,
        month: Number(month),
        year: Number(year),
      });
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async payPayroll(req: Request, res: Response, next: NextFunction) {
    try {
      const { bankAccountId, details } = req.body;
      const result = await HrService.payPayroll(req.tenantId!, req.params.id as string, bankAccountId, details);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  // Banks & Advances (Cash & Bank)
  static async listLoans(req: Request, res: Response, next: NextFunction) {
    try {
      const { employeeId } = req.query as any;
      const data = await HrService.listLoans(req.tenantId!, employeeId as string);
      return sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  static async issueLoan(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createLoanSchema.parse(req.body);
      const result = await HrService.issueLoan(req.tenantId!, data);
      return sendCreated(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async listBankAccounts(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrService.listBankAccounts(req.tenantId!);
      return sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  static async createBankAccount(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createBankSchema.parse(req.body);
      const result = await HrService.createBankAccount(req.tenantId!, data);
      return sendCreated(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async depositMoney(req: Request, res: Response, next: NextFunction) {
    try {
      const data = depositBankSchema.parse(req.body);
      const result = await HrService.depositMoney(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async makeEmployeePayment(req: Request, res: Response, next: NextFunction) {
    try {
      const data = employeePaymentSchema.parse(req.body);
      const result = await HrService.makeEmployeePayment(req.tenantId!, data);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async listBankTransactions(req: Request, res: Response, next: NextFunction) {
    try {
      const { bankAccountId } = req.query as any;
      const data = await HrService.listBankTransactions(req.tenantId!, bankAccountId as string);
      return sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  static async getDashboardStats(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrService.getDashboardStats(req.tenantId!);
      return sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }
}
