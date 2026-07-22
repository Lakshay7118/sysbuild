import { Request, Response, NextFunction } from 'express';
import { HrService } from './hr.service';
import { sendSuccess, sendCreated, sendPaginated } from '../../shared/utils/response';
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

  // Employee
  static async listEmployees(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await HrService.listEmployees(req.tenantId!, req.query);
      return sendPaginated(res, result.data, result.meta.total, result.meta.page, result.meta.limit);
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
  static async listAttendance(req: Request, res: Response, next: NextFunction) {
    try {
      const { employeeId, startDate, endDate } = req.query as any;
      const data = await HrService.listAttendance(
        req.tenantId!,
        employeeId,
        startDate ? new Date(startDate) : undefined,
        endDate ? new Date(endDate) : undefined
      );
      return sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  static async createAttendance(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createAttendanceSchema.parse(req.body);
      const result = await HrService.createAttendance(req.tenantId!, data);
      return sendCreated(res, result);
    } catch (error) {
      next(error);
    }
  }

  // Leave
  static async listLeaves(req: Request, res: Response, next: NextFunction) {
    try {
      const { employeeId, status } = req.query as any;
      const data = await HrService.listLeaves(req.tenantId!, employeeId, status);
      return sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  static async createLeaveRequest(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createLeaveRequestSchema.parse(req.body);
      const result = await HrService.createLeaveRequest(req.tenantId!, data);
      return sendCreated(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async approveLeave(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrService.approveLeave(req.tenantId!, req.params.id as string, req.user!.userId);
      return sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  static async rejectLeave(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrService.rejectLeave(req.tenantId!, req.params.id as string);
      return sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  // Payroll
  static async listPayroll(req: Request, res: Response, next: NextFunction) {
    try {
      const { month, year } = req.query as any;
      const data = await HrService.listPayroll(req.tenantId!, month ? Number(month) : undefined, year ? Number(year) : undefined);
      return sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  static async createPayroll(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createPayrollSchema.parse(req.body);
      const result = await HrService.createPayroll(req.tenantId!, data);
      return sendCreated(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async processPayroll(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrService.processPayroll(req.tenantId!, req.params.id as string);
      return sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  static async markPayrollPaid(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrService.markPayrollPaid(req.tenantId!, req.params.id as string);
      return sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }

  // Dashboard
  static async getDashboardStats(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await HrService.getDashboardStats(req.tenantId!);
      return sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  }
}
