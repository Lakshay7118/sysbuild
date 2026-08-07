import { Request, Response, NextFunction } from 'express';
import { HrService } from './hr.service';
import { sendSuccess, sendCreated } from '../../shared/utils/response';
import { AppError } from '../../shared/utils/errors';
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
  payPayrollSchema,
  createLoanSchema,
  createHolidaySchema,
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

  static async getDepartmentById(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrService.getDepartmentById(req.tenantId!, req.params.id as string);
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

  static async resetEmployeeCredentials(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await HrService.resetEmployeeCredentials(req.tenantId!, req.params.id as string);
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

  static async deleteAttendance(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = req.tenantId!;
      const { employeeId, date } = req.query as { employeeId: string; date: string };
      if (!employeeId || !date) throw AppError.badRequest('employeeId and date are required');
      const result = await HrService.deleteAttendance(tenantId, employeeId, date);
      return sendSuccess(res, result);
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
      const { employeeId, month, year, periodEnd } = req.body;
      const result = await HrService.generatePayroll(req.tenantId!, {
        employeeId,
        month: month ? Number(month) : undefined,
        year: year ? Number(year) : undefined,
        periodEnd,
      });
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async payPayroll(req: Request, res: Response, next: NextFunction) {
    try {
      const { bankAccountId, details, amount } = payPayrollSchema.parse(req.body);
      const paidBy = req.user?.email || req.user?.userId || 'Admin';
      const result = await HrService.payPayroll(req.tenantId!, req.params.id as string, bankAccountId, details, paidBy, amount);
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
      const paidBy = req.user?.email || req.user?.userId || 'Admin';
      const result = await HrService.issueLoan(req.tenantId!, { ...data, paidBy });
      return sendCreated(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async makeBankPayment(req: Request, res: Response, next: NextFunction) {
    try {
      const bankAccountId = req.params.id as string;
      const { purpose, staffId, employeeId, amount, monthlyEmi, details, notes } = req.body;
      const targetEmpId = employeeId || staffId;
      const paidBy = req.user?.email || req.user?.userId || 'Admin';

      if (purpose === 'advance' || purpose === 'loan') {
        const result = await HrService.issueLoan(req.tenantId!, {
          employeeId: targetEmpId,
          bankAccountId,
          totalAmount: Number(amount),
          monthlyEmi: monthlyEmi ? Number(monthlyEmi) : Number(amount),
          notes: notes || details,
          category: purpose,
          paidBy,
        });
        return sendSuccess(res, result);
      } else if (purpose === 'manual_in' || purpose === 'manual_out') {
        const data = employeePaymentSchema.parse({
          ...req.body,
          bankAccountId,
          employeeId: targetEmpId,
          paymentType: purpose === 'manual_in' ? 'MANUAL_IN' : 'MANUAL_OUT',
        });
        const result = await HrService.makeEmployeeBankTransaction(req.tenantId!, {
          ...data,
          direction: data.paymentType === 'MANUAL_IN' ? 'IN' : 'OUT',
          paidBy,
        });
        return sendSuccess(res, result);
      } else {
        const data = employeePaymentSchema.parse({ ...req.body, bankAccountId, employeeId: targetEmpId });
        const result = await HrService.payEmployeeSalary(req.tenantId!, { ...data, paidBy });
        return sendSuccess(res, result);
      }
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
      const paidBy = req.user?.email || req.user?.userId || 'Admin';
      if (data.paymentType === 'ADVANCE') {
        const result = await HrService.issueLoan(req.tenantId!, {
          employeeId: data.employeeId,
          bankAccountId: data.bankAccountId,
          totalAmount: data.amount,
          monthlyEmi: data.amount,
          notes: data.details,
          category: 'advance',
          paidBy,
        });
        return sendSuccess(res, result);
      } else if (data.paymentType === 'MANUAL_IN' || data.paymentType === 'MANUAL_OUT') {
        const result = await HrService.makeEmployeeBankTransaction(req.tenantId!, {
          ...data,
          direction: data.paymentType === 'MANUAL_IN' ? 'IN' : 'OUT',
          paidBy,
        });
        return sendSuccess(res, result);
      } else {
        const result = await HrService.payEmployeeSalary(req.tenantId!, { ...data, paidBy });
        return sendSuccess(res, result);
      }
    } catch (error) {
      next(error);
    }
  }

  static async listBankTransactions(req: Request, res: Response, next: NextFunction) {
    try {
      const { bankAccountId, employeeId } = req.query as any;
      const data = await HrService.listBankTransactions(req.tenantId!, bankAccountId as string, employeeId as string);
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

  // Holidays
  static async listHolidays(req: Request, res: Response, next: NextFunction) {
    try {
      const { departmentId, year } = req.query as any;
      const data = await HrService.listHolidays(req.tenantId!, departmentId as string, year ? Number(year) : undefined);
      return sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  static async createHoliday(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createHolidaySchema.parse(req.body);
      const result = await HrService.createHoliday(req.tenantId!, data);
      return sendCreated(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async deleteHoliday(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await HrService.deleteHoliday(req.tenantId!, req.params.id as string);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  // Leave Approval
  static async approveLeaveRequest(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await HrService.approveLeaveRequest(req.tenantId!, req.params.id as string, req.user?.userId || 'HR Admin');
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async rejectLeaveRequest(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await HrService.rejectLeaveRequest(req.tenantId!, req.params.id as string);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  // Payroll Status
  static async updatePayrollStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { status } = req.body as { status: string };
      const result = await HrService.updatePayrollStatus(req.tenantId!, req.params.id as string, status);
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }
}
