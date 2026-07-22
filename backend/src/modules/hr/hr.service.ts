import { prisma } from '../../shared/database/prisma';
import { AppError } from '../../shared/utils/errors';

export class HrService {
  // Department
  static async listDepartments(tenantId: string) {
    return prisma.department.findMany({ where: { tenantId } });
  }

  static async createDepartment(tenantId: string, data: any) {
    return prisma.department.create({ data: { ...data, tenantId } });
  }

  static async updateDepartment(tenantId: string, id: string, data: any) {
    const dept = await prisma.department.findFirst({ where: { id, tenantId } });
    if (!dept) throw AppError.notFound('Department');
    return prisma.department.update({ where: { id }, data });
  }

  static async deleteDepartment(tenantId: string, id: string) {
    const dept = await prisma.department.findFirst({ where: { id, tenantId } });
    if (!dept) throw AppError.notFound('Department');
    return prisma.department.delete({ where: { id } });
  }

  // Designation
  static async listDesignations(tenantId: string, departmentId?: string) {
    const where: any = { tenantId };
    if (departmentId) where.departmentId = departmentId;
    return prisma.designation.findMany({ where, include: { department: true } });
  }

  static async createDesignation(tenantId: string, data: any) {
    return prisma.designation.create({ data: { ...data, tenantId } });
  }

  static async updateDesignation(tenantId: string, id: string, data: any) {
    const desig = await prisma.designation.findFirst({ where: { id, tenantId } });
    if (!desig) throw AppError.notFound('Designation');
    return prisma.designation.update({ where: { id }, data });
  }

  static async deleteDesignation(tenantId: string, id: string) {
    const desig = await prisma.designation.findFirst({ where: { id, tenantId } });
    if (!desig) throw AppError.notFound('Designation');
    return prisma.designation.delete({ where: { id } });
  }

  // Employee
  static async listEmployees(tenantId: string, filters: any) {
    const page = parseInt(filters.page, 10) || 1;
    const limit = parseInt(filters.limit, 10) || 10;
    const { departmentId, status, search } = filters;
    const skip = (page - 1) * limit;
    const where: any = { tenantId, deletedAt: null };

    if (departmentId) where.departmentId = departmentId;
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { employeeCode: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      prisma.employee.findMany({
        where,
        skip,
        take: limit,
        include: { department: true, designation: true },
      }),
      prisma.employee.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async getEmployeeById(tenantId: string, id: string) {
    const employee = await prisma.employee.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: { department: true, designation: true },
    });
    if (!employee) throw AppError.notFound('Employee');
    return employee;
  }

  static async createEmployee(tenantId: string, data: any) {
    const count = await prisma.employee.count({ where: { tenantId } });
    const employeeCode = `EMP-${(count + 1).toString().padStart(3, '0')}`;

    return prisma.employee.create({
      data: {
        ...data,
        employeeCode,
        joiningDate: new Date(data.joiningDate),
        salary: data.salary ? Number(data.salary) : undefined,
        tenantId,
      },
    });
  }

  static async updateEmployee(tenantId: string, id: string, data: any) {
    await this.getEmployeeById(tenantId, id);
    return prisma.employee.update({
      where: { id },
      data: {
        ...data,
        joiningDate: data.joiningDate ? new Date(data.joiningDate) : undefined,
        salary: data.salary ? Number(data.salary) : undefined,
      },
    });
  }

  static async deleteEmployee(tenantId: string, id: string) {
    await this.getEmployeeById(tenantId, id);
    return prisma.employee.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  // Attendance
  static async listAttendance(tenantId: string, employeeId?: string, startDate?: Date, endDate?: Date) {
    const where: any = { tenantId };
    if (employeeId) where.employeeId = employeeId;
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = startDate;
      if (endDate) where.date.lte = endDate;
    }

    return prisma.attendance.findMany({
      where,
      orderBy: { date: 'desc' },
      include: { employee: true },
    });
  }

  static async createAttendance(tenantId: string, data: any) {
    return prisma.attendance.create({
      data: {
        ...data,
        date: new Date(data.date),
        tenantId,
      },
    });
  }

  // Leaves
  static async listLeaves(tenantId: string, employeeId?: string, status?: string) {
    const where: any = { tenantId };
    if (employeeId) where.employeeId = employeeId;
    if (status) where.status = status;

    return prisma.leaveRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { employee: true, approvedBy: true },
    });
  }

  static async createLeaveRequest(tenantId: string, data: any) {
    const startDate = new Date(data.startDate);
    const endDate = new Date(data.endDate);
    const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 3600 * 24)) + 1;

    return prisma.leaveRequest.create({
      data: {
        ...data,
        startDate,
        endDate,
        days,
        tenantId,
        status: 'PENDING',
      },
    });
  }

  static async approveLeave(tenantId: string, id: string, approvedById: string) {
    const leave = await prisma.leaveRequest.findFirst({ where: { id, tenantId } });
    if (!leave) throw AppError.notFound('Leave request');

    return prisma.leaveRequest.update({
      where: { id },
      data: { status: 'APPROVED', approvedById, approvedAt: new Date() },
    });
  }

  static async rejectLeave(tenantId: string, id: string) {
    const leave = await prisma.leaveRequest.findFirst({ where: { id, tenantId } });
    if (!leave) throw AppError.notFound('Leave request');

    return prisma.leaveRequest.update({
      where: { id },
      data: { status: 'REJECTED' },
    });
  }

  // Payroll
  static async listPayroll(tenantId: string, month?: number, year?: number) {
    const where: any = { tenantId };
    if (month) where.month = Number(month);
    if (year) where.year = Number(year);

    return prisma.payroll.findMany({
      where,
      orderBy: { year: 'desc' },
      include: { employee: true },
    });
  }

  static async createPayroll(tenantId: string, data: any) {
    const basicSalary = Number(data.basicSalary);
    const allowances = Number(data.allowances || 0);
    const deductions = Number(data.deductions || 0);
    const netSalary = basicSalary + allowances - deductions;

    return prisma.payroll.create({
      data: {
        ...data,
        month: Number(data.month),
        year: Number(data.year),
        basicSalary,
        allowances,
        deductions,
        netSalary,
        tenantId,
        status: 'PENDING',
      },
    });
  }

  static async processPayroll(tenantId: string, id: string) {
    const payroll = await prisma.payroll.findFirst({ where: { id, tenantId } });
    if (!payroll) throw AppError.notFound('Payroll');

    return prisma.payroll.update({
      where: { id },
      data: { status: 'PROCESSED' },
    });
  }

  static async markPayrollPaid(tenantId: string, id: string) {
    const payroll = await prisma.payroll.findFirst({ where: { id, tenantId } });
    if (!payroll) throw AppError.notFound('Payroll');

    return prisma.payroll.update({
      where: { id },
      data: { status: 'PAID', paidAt: new Date() },
    });
  }

  // Dashboard
  static async getDashboardStats(tenantId: string) {
    const [employeeCount, pendingLeaves, activeEmployees] = await Promise.all([
      prisma.employee.count({ where: { tenantId, deletedAt: null } }),
      prisma.leaveRequest.count({ where: { tenantId, status: 'PENDING' } }),
      prisma.employee.count({ where: { tenantId, deletedAt: null, status: 'ACTIVE' } }),
    ]);

    return { employeeCount, pendingLeaves, activeEmployees };
  }
}
