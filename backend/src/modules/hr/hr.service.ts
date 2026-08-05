import { prisma } from '../../shared/database/prisma';
import { AppError } from '../../shared/utils/errors';
import { hashPassword } from '../../shared/utils/hashing';
import { generateRandomToken } from '../../shared/utils/jwt';

export class HrService {
  private static defaultAttendanceSettings() {
    return {
      general: {
        companyTimezone: 'Asia/Kolkata',
        officeStartTime: '09:00',
        officeEndTime: '18:00',
        workingHours: 8,
        breakDurationMinutes: 60,
        weeklyOffDays: ['Sun'],
        multipleShiftSupport: false,
        nightShift: false,
        autoCheckout: false,
      },
      rules: {
        graceTimeMinutes: 10,
        lateAfterMinutes: 15,
        minimumWorkingHours: 8,
        halfDayHours: 4,
        absentBelowHours: 2,
        manualAttendance: true,
        backdatedAttendance: false,
        attendanceLockDays: 3,
        attendanceApprovalRequired: false,
      },
      gps: {
        enabled: false,
        geoFence: false,
        latitude: null,
        longitude: null,
        radiusMeters: 100,
        qrAttendance: false,
        faceRecognition: false,
        biometric: false,
        rfid: false,
        allowRemoteAttendance: false,
      },
      shifts: [
        {
          id: 'general',
          name: 'General Shift',
          shiftStart: '09:00',
          shiftEnd: '18:00',
          breakMinutes: 60,
          graceMinutes: 10,
          workingHours: 8,
          employeeIds: [],
          departmentIds: [],
          projectIds: [],
        },
      ],
      overtime: {
        enabled: false,
        minimumMinutes: 30,
        startsAfterHours: 8,
        weekdayRate: 1.5,
        weekendRate: 2,
        holidayRate: 2,
        managerApproval: true,
        hrApproval: true,
        payrollIntegration: true,
      },
      leaveIntegration: {
        holidayCalendar: true,
        weeklyOff: true,
        sandwichLeave: false,
        halfDayLeave: true,
        compOff: false,
        autoApprovalRules: false,
      },
      payroll: {
        monthlyPayrollDate: 1,
        workingDaysMethod: 'CALENDAR_DAYS',
        attendanceBasedPayroll: true,
        calendarBasedPayroll: false,
        overtimeIncluded: true,
        lateDeduction: false,
        halfDayDeduction: true,
        absentDeduction: true,
        pf: false,
        esi: false,
        professionalTax: false,
        tds: false,
        bonus: false,
        salaryAdvance: true,
        loanDeduction: true,
        bankTransfer: true,
        cash: true,
        upi: true,
        autoPayslip: false,
        defaultAbsentDeductionAmount: 0,
        defaultHalfDayDeductionAmount: 0,
        defaultUnpaidLeaveDeductionAmount: 0,
      },
      notifications: {
        missingPunch: true,
        lateEntry: true,
        absentAlert: true,
        payrollGenerated: true,
        email: true,
        sms: false,
        whatsapp: false,
        managerNotification: true,
      },
      advanced: {
        attendanceLock: false,
        payrollLock: false,
        auditLogs: true,
        importAttendance: true,
        exportAttendance: true,
        ipRestriction: false,
        deviceRestriction: false,
        multipleLocations: false,
      },
    };
  }

  private static mergeSettings(base: any, patch: any): any {
    if (Array.isArray(patch)) return patch;
    if (!patch || typeof patch !== 'object') return patch;

    const merged = { ...(base && typeof base === 'object' && !Array.isArray(base) ? base : {}) };
    Object.entries(patch).forEach(([key, value]) => {
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        merged[key] = this.mergeSettings(merged[key], value);
      } else {
        merged[key] = value;
      }
    });
    return merged;
  }

  private static getDatePartsInTimeZone(timeZone: string, date = new Date()) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));

    return {
      year: Number(values.year),
      month: Number(values.month),
      day: Number(values.day),
      date: `${values.year}-${values.month}-${values.day}`,
    };
  }

  private static async getCompanyTimeZone(tenantId: string) {
    const settings = await this.getAttendanceSettings(tenantId);
    return settings.general?.companyTimezone || 'Asia/Kolkata';
  }

  private static formatEmployeeCode(sequence: number) {
    return `EMP-${sequence.toString().padStart(3, '0')}`;
  }

  private static async getNextEmployeeCode(tenantId: string, tx: any = prisma) {
    const employees = await tx.employee.findMany({
      where: { tenantId },
      select: { employeeCode: true },
    });

    const maxSequence = employees.reduce((max: number, employee: { employeeCode: string }) => {
      const match = /^EMP-(\d+)$/i.exec(employee.employeeCode || '');
      return match ? Math.max(max, Number(match[1])) : max;
    }, 0);

    return this.formatEmployeeCode(maxSequence + 1);
  }

  private static splitName(name: string) {
    const parts = name.trim().split(/\s+/);
    return {
      firstName: parts[0] || 'Employee',
      lastName: parts.slice(1).join(' ') || 'User',
    };
  }

  private static async ensureEmployeeRole(tx: any, tenantId: string, roleId?: string | null) {
    if (roleId) {
      const existingRole = await tx.role.findFirst({
        where: { id: roleId, tenantId, archivedAt: null },
      });
      if (existingRole) return existingRole.id;
    }

    const role = await tx.role.upsert({
      where: { tenantId_slug: { tenantId, slug: 'employee' } },
      create: {
        tenantId,
        name: 'Employee',
        slug: 'employee',
        description: 'Default employee access',
        permissions: [
          'hr:read',
          'documents:read',
          'projects:read',
          'planning:read',
          'site-ops:read',
        ],
        isSystem: true,
      },
      update: { archivedAt: null },
    });

    return role.id;
  }

  private static async ensureFallbackRoleForDeletion(tx: any, tenantId: string, deletingRoleId: string) {
    const existingRole = await tx.role.findFirst({
      where: {
        tenantId,
        archivedAt: null,
        id: { not: deletingRoleId },
      },
      orderBy: [{ isSystem: 'desc' }, { createdAt: 'asc' }],
    });

    if (existingRole) return existingRole.id;

    const fallbackSlug = `employee-fallback-${Date.now()}`;
    const fallbackRole = await tx.role.create({
      data: {
        tenantId,
        name: 'Employee Fallback',
        slug: fallbackSlug,
        description: 'Fallback employee access used when a role is permanently deleted',
        permissions: [
          'hr:read',
          'documents:read',
          'projects:read',
          'planning:read',
          'site-ops:read',
        ],
        isSystem: true,
      },
    });

    return fallbackRole.id;
  }

  // ==========================================
  // DEPARTMENTS
  // ==========================================
  static async listDepartments(tenantId: string) {
    return prisma.department.findMany({
      where: { tenantId },
      include: {
        designations: true,
        employees: {
          where: { deletedAt: null },
          select: { id: true, name: true, employeeCode: true }
        }
      },
      orderBy: { createdAt: 'asc' }
    });
  }

  static async createDepartment(tenantId: string, data: any) {
    return prisma.department.create({
      data: {
        name: data.name,
        code: data.code.toUpperCase(),
        description: data.description || null,
        offDays: data.offDays || ["Sun"],
        paidLeavesPerCycle: Number(data.paidLeavesPerCycle ?? 1),
        shortLeavesPerCycle: Number(data.shortLeavesPerCycle ?? 2),
        shifts: data.shifts || [],
        tenantId,
      },
    });
  }

  static async updateDepartment(tenantId: string, id: string, data: any) {
    const dept = await prisma.department.findFirst({ where: { id, tenantId } });
    if (!dept) throw AppError.notFound('Department');
    return prisma.department.update({
      where: { id },
      data: {
        ...data,
        code: data.code ? data.code.toUpperCase() : undefined,
        paidLeavesPerCycle: data.paidLeavesPerCycle !== undefined ? Number(data.paidLeavesPerCycle) : undefined,
        shortLeavesPerCycle: data.shortLeavesPerCycle !== undefined ? Number(data.shortLeavesPerCycle) : undefined,
      },
    });
  }

  static async deleteDepartment(tenantId: string, id: string) {
    const dept = await prisma.department.findFirst({ where: { id, tenantId } });
    if (!dept) throw AppError.notFound('Department');
    return prisma.department.delete({ where: { id } });
  }

  // ==========================================
  // DESIGNATIONS
  // ==========================================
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

  // ==========================================
  // DYNAMIC ROLES
  // ==========================================
  private static roleSlug(name: string) {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'role';
  }

  static async listRoles(tenantId: string, filters: { archived?: boolean } = {}) {
    return prisma.role.findMany({
      where: {
        tenantId,
        archivedAt: filters.archived ? { not: null } : null,
      },
      orderBy: { name: 'asc' },
    });
  }

  static async createRole(tenantId: string, data: any) {
    const slug = this.roleSlug(data.name);
    return prisma.role.create({
      data: {
        name: data.name,
        slug,
        description: data.description || null,
        permissions: data.permissions || [],
        isSystem: false,
        tenantId,
      },
    });
  }

  static async updateRole(tenantId: string, id: string, data: any) {
    const role = await prisma.role.findUnique({ where: { id } });
    if (!role) throw AppError.notFound('Role');
    if (role.tenantId !== tenantId) throw AppError.forbidden('Role does not belong to this tenant');
    if (role.archivedAt) throw AppError.badRequest('Archived roles must be restored before editing');
    if (role.isSystem) throw AppError.forbidden('System roles cannot be edited');

    return prisma.role.update({
      where: { id },
      data: {
        name: data.name,
        slug: data.name ? this.roleSlug(data.name) : data.slug ? this.roleSlug(data.slug) : undefined,
        description: data.description,
        permissions: data.permissions,
      },
    });
  }

  static async archiveRole(tenantId: string, id: string) {
    const role = await prisma.role.findUnique({ where: { id } });
    if (!role) throw AppError.notFound('Role');
    if (role.tenantId !== tenantId) throw AppError.forbidden('Role does not belong to this tenant');
    if (role.isSystem) throw AppError.forbidden('System roles cannot be archived');
    if (role.archivedAt) return role;

    return prisma.role.update({
      where: { id },
      data: { archivedAt: new Date() },
    });
  }

  static async restoreRole(tenantId: string, id: string) {
    const role = await prisma.role.findUnique({ where: { id } });
    if (!role) throw AppError.notFound('Role');
    if (role.tenantId !== tenantId) throw AppError.forbidden('Role does not belong to this tenant');
    if (role.isSystem) throw AppError.forbidden('System roles cannot be restored from archive');
    if (!role.archivedAt) return role;

    return prisma.role.update({
      where: { id },
      data: { archivedAt: null },
    });
  }

  static async permanentlyDeleteRole(tenantId: string, id: string) {
    const role = await prisma.role.findUnique({ where: { id } });
    if (!role) throw AppError.notFound('Role');
    if (role.tenantId !== tenantId) throw AppError.forbidden('Role does not belong to this tenant');
    if (role.isSystem) throw AppError.forbidden('System roles cannot be deleted');

    return prisma.$transaction(async (tx: any) => {
      const fallbackRoleId = await this.ensureFallbackRoleForDeletion(tx, tenantId, id);

      await tx.employee.updateMany({
        where: { tenantId, roleId: id },
        data: { roleId: null },
      });

      await tx.tenantUser.updateMany({
        where: { tenantId, roleId: id },
        data: { roleId: fallbackRoleId },
      });

      return tx.role.delete({ where: { id } });
    });
  }

  // ==========================================
  // EMPLOYEES
  // ==========================================
  static async listEmployees(tenantId: string, filters: any = {}) {
    const { departmentId, status, search } = filters;
    const where: any = { tenantId, deletedAt: null };

    if (departmentId) where.departmentId = departmentId;
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { employeeCode: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ];
    }

    return prisma.employee.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        department: true,
        designation: true,
        role: true,
        payrolls: {
          orderBy: [{ year: 'desc' }, { month: 'desc' }],
          take: 12,
        },
        attendances: {
          orderBy: { date: 'desc' },
          take: 60,
        },
        bankTransactions: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        }
      },
    });
  }

  static async getEmployeeById(tenantId: string, id: string) {
    const employee = await prisma.employee.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: {
        department: true,
        designation: true,
        role: true,
        attendances: {
          orderBy: { date: 'desc' },
        },
        payrolls: {
          orderBy: [{ year: 'desc' }, { month: 'desc' }],
        },
        bankTransactions: {
          orderBy: { createdAt: 'desc' },
        }
      },
    });
    if (!employee) throw AppError.notFound('Employee');
    return employee;
  }

  static async createEmployee(tenantId: string, data: any) {
    let employeeCode = data.employeeCode;
    if (!employeeCode) {
      employeeCode = await this.getNextEmployeeCode(tenantId);
    }

    // Resolve Department for Tenant
    let deptId = data.departmentId;
    let dept = await prisma.department.findFirst({
      where: {
        tenantId,
        OR: [
          { id: deptId },
          { code: 'DEV' },
          { name: { contains: data.department || 'Development', mode: 'insensitive' } }
        ]
      }
    });

    if (!dept) {
      dept = await prisma.department.create({
        data: {
          name: data.department || 'Development Department',
          code: 'DEV',
          tenantId,
        }
      });
    }
    deptId = dept.id;

    // Resolve Role if roleId is invalid or roleName passed
    let roleId = data.roleId;
    if (roleId) {
      const existingRole = await prisma.role.findFirst({
        where: { id: roleId, tenantId, archivedAt: null }
      });
      if (!existingRole) roleId = null;
    }

    if (!roleId && data.roleName) {
      const role = await prisma.role.findFirst({
        where: {
          name: data.roleName,
          tenantId,
          archivedAt: null,
        }
      });
      if (role) roleId = role.id;
    }

    const salary = data.salary ? Number(data.salary) : 0;
    const dailyWorkHours = data.dailyWorkHours ? Number(data.dailyWorkHours) : 8.0;

    const shouldCreateLogin = data.createLogin !== false;
    const generatedPassword = shouldCreateLogin && !data.password ? generateRandomToken(8) : undefined;

    const result = await prisma.$transaction(async (tx: any) => {
      let userId = data.userId || null;

      if (shouldCreateLogin) {
        const membershipRoleId = await this.ensureEmployeeRole(tx, tenantId, roleId);
        roleId = roleId || membershipRoleId;

        let user = userId
          ? await tx.user.findFirst({ where: { id: userId } })
          : await tx.user.findUnique({ where: { email: data.email } });

        if (!user) {
          const { firstName, lastName } = this.splitName(data.name);
          user = await tx.user.create({
            data: {
              email: data.email,
              passwordHash: await hashPassword(data.password || generatedPassword!),
              firstName,
              lastName,
              phone: data.phone || null,
              isEmailVerified: true,
              emailVerified: true,
              emailVerifiedAt: new Date(),
              status: 'active',
            },
          });
        }

        const linkedEmployee = await tx.employee.findFirst({
          where: { userId: user.id, deletedAt: null },
        });
        if (linkedEmployee) {
          throw AppError.conflict('This login user is already linked to an employee profile');
        }

        userId = user.id;

        await tx.tenantUser.upsert({
          where: { tenantId_userId: { tenantId, userId: user.id } },
          create: {
            tenantId,
            userId: user.id,
            roleId: membershipRoleId,
            departmentId: deptId,
            status: 'active',
            joinedAt: new Date(),
          },
          update: {
            roleId: membershipRoleId,
            departmentId: deptId,
            status: 'active',
            joinedAt: new Date(),
          },
        });
      }

      return tx.employee.create({
        data: {
          employeeCode,
          name: data.name,
          email: data.email,
          phone: data.phone || null,
          departmentId: deptId,
          designationId: data.designationId || null,
          roleId: roleId || null,
          salaryBasis: data.salaryBasis || 'MONTHLY',
          salary,
          dailyWorkHours,
          payrollCycle: data.payrollCycle || 'MONTHLY',
          joiningDate: new Date(data.joiningDate || Date.now()),
          status: data.status || 'ACTIVE',
          country: data.country || null,
          state: data.state || null,
          city: data.city || null,
          address: data.address || null,
          bankName: data.bankName || null,
          accountNumber: data.accountNumber || null,
          ifscCode: data.ifscCode || null,
          upiId: data.upiId || null,
          userId,
          tenantId,
        },
        include: {
          department: true,
          designation: true,
          role: true,
          user: {
            select: { id: true, email: true, status: true },
          },
        }
      });
    });

    return {
      ...result,
      ...(generatedPassword ? { generatedPassword } : {}),
    };
  }

  static async updateEmployee(tenantId: string, id: string, data: any) {
    await this.getEmployeeById(tenantId, id);
    return prisma.employee.update({
      where: { id },
      data: {
        ...data,
        joiningDate: data.joiningDate ? new Date(data.joiningDate) : undefined,
        salary: data.salary !== undefined ? Number(data.salary) : undefined,
        dailyWorkHours: data.dailyWorkHours !== undefined ? Number(data.dailyWorkHours) : undefined,
      },
      include: {
        department: true,
        designation: true,
        role: true,
      }
    });
  }

  static async deleteEmployee(tenantId: string, id: string) {
    await this.getEmployeeById(tenantId, id);
    return prisma.employee.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  // ==========================================
  // ATTENDANCE
  // ==========================================
  static async getAttendanceSettings(tenantId: string) {
    const settings = await prisma.payrollSetting.upsert({
      where: { tenantId },
      create: {
        tenantId,
        attendanceSettings: this.defaultAttendanceSettings(),
      },
      update: {},
    });

    return this.mergeSettings(this.defaultAttendanceSettings(), {
      ...(settings.attendanceSettings as any),
      payroll: {
        ...((settings.attendanceSettings as any)?.payroll || {}),
        defaultAbsentDeductionAmount: Number(settings.defaultAbsentDeductionAmount || 0),
        defaultHalfDayDeductionAmount: Number(settings.defaultHalfDayDeductionAmount || 0),
        defaultUnpaidLeaveDeductionAmount: Number(settings.defaultUnpaidLeaveDeductionAmount || 0),
      },
    });
  }

  static async updateAttendanceSettings(tenantId: string, data: any) {
    const current = await this.getAttendanceSettings(tenantId);
    const nextSettings = this.mergeSettings(current, data);
    const payrollSettings = data.payroll || {};

    const updated = await prisma.payrollSetting.upsert({
      where: { tenantId },
      create: {
        tenantId,
        attendanceSettings: nextSettings,
        defaultAbsentDeductionAmount: Number(payrollSettings.defaultAbsentDeductionAmount || 0),
        defaultHalfDayDeductionAmount: Number(payrollSettings.defaultHalfDayDeductionAmount || 0),
        defaultUnpaidLeaveDeductionAmount: Number(payrollSettings.defaultUnpaidLeaveDeductionAmount || 0),
      },
      update: {
        attendanceSettings: nextSettings,
        defaultAbsentDeductionAmount: payrollSettings.defaultAbsentDeductionAmount !== undefined
          ? Number(payrollSettings.defaultAbsentDeductionAmount)
          : undefined,
        defaultHalfDayDeductionAmount: payrollSettings.defaultHalfDayDeductionAmount !== undefined
          ? Number(payrollSettings.defaultHalfDayDeductionAmount)
          : undefined,
        defaultUnpaidLeaveDeductionAmount: payrollSettings.defaultUnpaidLeaveDeductionAmount !== undefined
          ? Number(payrollSettings.defaultUnpaidLeaveDeductionAmount)
          : undefined,
      },
    });

    return this.mergeSettings(nextSettings, {
      payroll: {
        defaultAbsentDeductionAmount: Number(updated.defaultAbsentDeductionAmount || 0),
        defaultHalfDayDeductionAmount: Number(updated.defaultHalfDayDeductionAmount || 0),
        defaultUnpaidLeaveDeductionAmount: Number(updated.defaultUnpaidLeaveDeductionAmount || 0),
      },
    });
  }

  static async listAttendance(tenantId: string, employeeId?: string, startDate?: string, endDate?: string) {
    const where: any = { tenantId };
    const timeZone = await this.getCompanyTimeZone(tenantId);
    const today = this.getDatePartsInTimeZone(timeZone).date;
    const fromDate = startDate || today;
    const toDate = endDate || fromDate;

    if (employeeId) where.employeeId = employeeId;
    where.date = {
      gte: new Date(fromDate),
      lte: new Date(toDate),
    };

    return prisma.attendance.findMany({
      where,
      orderBy: { date: 'desc' },
      include: {
        employee: {
          include: { department: true, designation: true }
        }
      },
    });
  }

  static async markAttendance(tenantId: string, data: any) {
    const date = new Date(data.date);
    date.setUTCHours(0, 0, 0, 0);

    const employee = await prisma.employee.findFirst({
      where: { id: data.employeeId, tenantId },
      include: { department: true },
    });
    if (!employee) throw AppError.notFound('Employee');

    const overtimeHours = Number(data.overtimeHours || 0);
    const fineAmount = Number(data.fineAmount || 0);

    // Calculate hourly estimate rate
    const monthlySalary = Number(employee.salary || 0);
    const dailyRate = employee.salaryBasis === 'DAILY'
      ? monthlySalary
      : (employee.salaryBasis === 'HOURLY' ? monthlySalary * Number(employee.dailyWorkHours) : monthlySalary / 30);
    const hourlyRate = dailyRate / Number(employee.dailyWorkHours || 8);

    const overtimeAmount = overtimeHours * hourlyRate;

    return prisma.attendance.upsert({
      where: {
        employeeId_date: {
          employeeId: data.employeeId,
          date,
        },
      },
      create: {
        tenantId,
        employeeId: data.employeeId,
        date,
        status: data.status || 'PRESENT',
        checkIn: data.checkIn ? new Date(data.checkIn) : null,
        checkOut: data.checkOut ? new Date(data.checkOut) : null,
        hoursWorked: data.hoursWorked ? Number(data.hoursWorked) : Number(employee.dailyWorkHours),
        overtimeHours,
        overtimeAmount,
        fineAmount,
        notes: data.notes || null,
      },
      update: {
        status: data.status,
        checkIn: data.checkIn ? new Date(data.checkIn) : undefined,
        checkOut: data.checkOut ? new Date(data.checkOut) : undefined,
        hoursWorked: data.hoursWorked !== undefined ? Number(data.hoursWorked) : undefined,
        overtimeHours,
        overtimeAmount,
        fineAmount,
        notes: data.notes !== undefined ? data.notes : undefined,
      },
    });
  }

  // ==========================================
  // PAYROLL CALCULATION & PROCESSING
  // ==========================================
  static async listPayroll(tenantId: string, month?: number, year?: number) {
    const where: any = { tenantId };
    if (month) where.month = Number(month);
    if (year) where.year = Number(year);

    return prisma.payroll.findMany({
      where,
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
      include: {
        employee: {
          include: { department: true, designation: true }
        },
        bankAccount: true,
      },
    });
  }

  static async generatePayroll(tenantId: string, data: { employeeId: string; month?: number; year?: number }) {
    const companyDate = this.getDatePartsInTimeZone(await this.getCompanyTimeZone(tenantId));
    const { employeeId } = data;
    const month = data.month || companyDate.month;
    const year = data.year || companyDate.year;
    const employee = await prisma.employee.findFirst({
      where: { id: employeeId, tenantId },
      include: { department: true },
    });
    if (!employee) throw AppError.notFound('Employee');

    const existingPayroll = await prisma.payroll.findUnique({
      where: { employeeId_month_year: { employeeId, month, year } },
    });
    if (existingPayroll?.status === 'PAID') {
      throw AppError.badRequest('Paid payroll cannot be regenerated');
    }

    // Date bounds for selected month
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);

    const attendances = await prisma.attendance.findMany({
      where: {
        tenantId,
        employeeId,
        date: { gte: startDate, lte: endDate },
      },
    });

    let presentDays = 0;
    let absentDays = 0;
    let halfDays = 0;
    let paidLeaves = 0;
    let weeklyOffs = 0;
    let totalOvertimeAmount = 0;
    let totalFineDeductions = 0;

    attendances.forEach((att) => {
      if (att.status === 'PRESENT') presentDays++;
      else if (att.status === 'ABSENT') absentDays++;
      else if (att.status === 'HALF_DAY') halfDays++;
      else if (att.status === 'PAID_LEAVE') paidLeaves++;
      else if (att.status === 'WEEKLY_OFF') weeklyOffs++;

      totalOvertimeAmount += Number(att.overtimeAmount || 0);
      totalFineDeductions += Number(att.fineAmount || 0);
    });

    // Check Department Paid Leave Policy
    const allowedPaidLeaves = employee.department?.paidLeavesPerCycle ?? 1;
    const excessPaidLeaves = Math.max(0, paidLeaves - allowedPaidLeaves);

    const baseSalary = Number(employee.salary || 0);
    const dailyRate = employee.salaryBasis === 'DAILY'
      ? baseSalary
      : (employee.salaryBasis === 'HOURLY' ? baseSalary * Number(employee.dailyWorkHours) : baseSalary / 30);

    const paidLeaveDeductions = excessPaidLeaves * dailyRate;
    const absentDeductionTotal = absentDays * dailyRate;
    const halfDayDeductionTotal = halfDays * dailyRate * 0.5;
    const absentDeduction = absentDeductionTotal + halfDayDeductionTotal;

    const totalDeductions = absentDeduction + paidLeaveDeductions + totalFineDeductions;
    const grossSalary = baseSalary + totalOvertimeAmount;

    // Advance Deduction calculation
    const activeLoans = await prisma.hrLoan.findMany({
      where: {
        tenantId,
        employeeId,
        status: 'ACTIVE',
        outstandingBalance: { gt: 0 },
      },
    });
    const emiDue = activeLoans.reduce((sum, loan) => {
      return sum + Math.min(Number(loan.outstandingBalance || 0), Number(loan.monthlyEmi || 0));
    }, 0);
    const activeAdvance = emiDue > 0 ? emiDue : Number(employee.advanceBalance || 0);
    let netBeforeAdvance = grossSalary - totalDeductions;
    if (netBeforeAdvance < 0) netBeforeAdvance = 0;

    const advanceDeducted = Math.min(activeAdvance, netBeforeAdvance);
    const finalNetSalary = Math.max(0, netBeforeAdvance - advanceDeducted);
    const hasDeductionOverflow = activeAdvance > netBeforeAdvance;

    return prisma.payroll.upsert({
      where: {
        employeeId_month_year: {
          employeeId,
          month,
          year,
        },
      },
      create: {
        tenantId,
        employeeId,
        month,
        year,
        basicSalary: baseSalary,
        allowances: totalOvertimeAmount,
        deductions: totalDeductions + advanceDeducted,
        presentDays,
        absentDays,
        halfDays,
        paidLeaves,
        weeklyOffs,
        overtimeAmount: totalOvertimeAmount,
        fineDeductions: totalFineDeductions,
        paidLeaveDeductions,
        absentDeductionTotal,
        halfDayDeductionTotal,
        advanceDeducted,
        hasDeductionOverflow,
        netSalary: finalNetSalary,
        status: 'GENERATED',
      },
      update: {
        basicSalary: baseSalary,
        allowances: totalOvertimeAmount,
        deductions: totalDeductions + advanceDeducted,
        presentDays,
        absentDays,
        halfDays,
        paidLeaves,
        weeklyOffs,
        overtimeAmount: totalOvertimeAmount,
        fineDeductions: totalFineDeductions,
        paidLeaveDeductions,
        absentDeductionTotal,
        halfDayDeductionTotal,
        advanceDeducted,
        hasDeductionOverflow,
        netSalary: finalNetSalary,
        status: 'GENERATED',
      },
      include: {
        employee: {
          include: { department: true, designation: true },
        },
        bankAccount: true,
      },
    });
  }

  // ==========================================
  // BANKS & CASH VIRTUAL TRANSACTIONS
  // ==========================================
  static async listLoans(tenantId: string, employeeId?: string) {
    const where: any = { tenantId };
    if (employeeId) where.employeeId = employeeId;

    return prisma.hrLoan.findMany({
      where,
      orderBy: { issuedAt: 'desc' },
      include: {
        employee: true,
        bankAccount: true,
        transactions: {
          orderBy: { transactionDate: 'desc' },
          take: 20,
        },
      },
    });
  }

  static async issueLoan(tenantId: string, data: any) {
    const employee = await prisma.employee.findFirst({
      where: { id: data.employeeId, tenantId, deletedAt: null },
    });
    if (!employee) throw AppError.notFound('Employee');

    const bank = await prisma.hrBankAccount.findFirst({
      where: { id: data.bankAccountId, tenantId },
    });
    if (!bank) throw AppError.notFound('Bank account');

    const totalAmount = Number(data.totalAmount);
    const monthlyEmi = Number(data.monthlyEmi);
    if (Number(bank.balance) < totalAmount) {
      throw AppError.badRequest(`Insufficient balance in ${bank.accountName}. Available: INR ${bank.balance}`);
    }

    const newBankBalance = Number(bank.balance) - totalAmount;
    const newAdvanceBalance = Number(employee.advanceBalance || 0) + totalAmount;

    return prisma.$transaction(async (tx: any) => {
      const loan = await tx.hrLoan.create({
        data: {
          tenantId,
          employeeId: employee.id,
          bankAccountId: bank.id,
          totalAmount,
          outstandingBalance: totalAmount,
          monthlyEmi,
          notes: data.notes || null,
        },
      });

      const updatedEmployee = await tx.employee.update({
        where: { id: employee.id },
        data: { advanceBalance: newAdvanceBalance },
      });
      const updatedBank = await tx.hrBankAccount.update({
        where: { id: bank.id },
        data: { balance: newBankBalance },
      });
      const transaction = await tx.hrBankTransaction.create({
        data: {
          tenantId,
          bankAccountId: bank.id,
          employeeId: employee.id,
          loanId: loan.id,
          type: 'OUT',
          category: 'LOAN_DISBURSEMENT',
          partyName: employee.name,
          details: data.notes || 'Employee loan disbursed',
          amount: totalAmount,
          balanceAfter: newBankBalance,
          transactionDate: new Date(),
        },
      });

      return { loan, employee: updatedEmployee, bank: updatedBank, transaction };
    });
  }

  static async listBankAccounts(tenantId: string) {
    const banks = await prisma.hrBankAccount.findMany({
      where: { tenantId },
      include: {
        transactions: {
          orderBy: { transactionDate: 'desc' },
          take: 50,
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    const activeEmployees = await prisma.employee.findMany({
      where: { tenantId, deletedAt: null },
      select: { advanceBalance: true },
    });

    const totalAdvanceOutstanding = activeEmployees.reduce(
      (sum, emp) => sum + Number(emp.advanceBalance || 0),
      0
    );

    const totalBalance = banks.reduce((sum, b) => sum + Number(b.balance || 0), 0);

    return {
      banks,
      summary: {
        totalBalance,
        totalAdvanceOutstanding,
      },
    };
  }

  static async createBankAccount(tenantId: string, data: any) {
    return prisma.hrBankAccount.create({
      data: {
        accountName: data.accountName,
        bankName: data.bankName,
        accountNumber: data.accountNumber,
        ifscCode: data.ifscCode || null,
        balance: Number(data.balance || 0),
        tenantId,
      },
    });
  }

  private static async applyLoanDeduction(tx: any, tenantId: string, employeeId: string, amount: number) {
    let remaining = amount;
    let applied = 0;

    const loans = await tx.hrLoan.findMany({
      where: {
        tenantId,
        employeeId,
        status: 'ACTIVE',
        outstandingBalance: { gt: 0 },
      },
      orderBy: { issuedAt: 'asc' },
    });

    for (const loan of loans) {
      if (remaining <= 0) break;

      const outstanding = Number(loan.outstandingBalance || 0);
      const deduction = Math.min(outstanding, remaining);
      const nextOutstanding = Math.max(0, outstanding - deduction);

      await tx.hrLoan.update({
        where: { id: loan.id },
        data: {
          outstandingBalance: nextOutstanding,
          status: nextOutstanding <= 0 ? 'PAID' : 'ACTIVE',
          closedAt: nextOutstanding <= 0 ? new Date() : null,
        },
      });

      applied += deduction;
      remaining -= deduction;
    }

    return applied;
  }

  static async depositMoney(tenantId: string, bankAccountId: string, data: any) {
    const bank = await prisma.hrBankAccount.findFirst({
      where: { id: bankAccountId, tenantId },
    });
    if (!bank) throw AppError.notFound('Bank account');

    const depositAmount = Number(data.amount);
    const newBalance = Number(bank.balance) + depositAmount;

    const [updatedBank, transaction] = await prisma.$transaction([
      prisma.hrBankAccount.update({
        where: { id: bankAccountId },
        data: { balance: newBalance },
      }),
      prisma.hrBankTransaction.create({
        data: {
          tenantId,
          bankAccountId,
          type: 'IN',
          category: 'BANK_DEPOSIT',
          partyName: data.partyName || 'Bank deposit',
          details: data.details || 'Payment in',
          amount: depositAmount,
          balanceAfter: newBalance,
          transactionDate: new Date(),
        },
      }),
    ]);

    return { bank: updatedBank, transaction };
  }

  static async makeEmployeePayment(tenantId: string, data: {
    employeeId: string;
    bankAccountId: string;
    paymentType: 'SALARY' | 'ADVANCE';
    amount: number;
    month?: number;
    year?: number;
    details?: string;
  }) {
    const { employeeId, bankAccountId, paymentType, amount, month, year, details } = data;

    const employee = await prisma.employee.findFirst({
      where: { id: employeeId, tenantId },
    });
    if (!employee) throw AppError.notFound('Employee');

    const bank = await prisma.hrBankAccount.findFirst({
      where: { id: bankAccountId, tenantId },
    });
    if (!bank) throw AppError.notFound('Bank account');

    const payAmount = Number(amount);
    if (Number(bank.balance) < payAmount) {
      throw AppError.badRequest(`Insufficient balance in ${bank.accountName}. Available: ₹${bank.balance}`);
    }

    const newBankBalance = Number(bank.balance) - payAmount;

    if (paymentType === 'ADVANCE') {
      const newAdvanceBalance = Number(employee.advanceBalance || 0) + payAmount;

      const [updatedEmp, updatedBank, transaction] = await prisma.$transaction([
        prisma.employee.update({
          where: { id: employeeId },
          data: { advanceBalance: newAdvanceBalance },
        }),
        prisma.hrBankAccount.update({
          where: { id: bankAccountId },
          data: { balance: newBankBalance },
        }),
        prisma.hrBankTransaction.create({
          data: {
            tenantId,
            bankAccountId,
            employeeId,
            type: 'OUT',
            category: 'ADVANCE_PAYMENT',
            partyName: employee.name,
            details: details || `Advance payment to staff`,
            amount: payAmount,
            balanceAfter: newBankBalance,
            transactionDate: new Date(),
          },
        }),
      ]);

      return { employee: updatedEmp, bank: updatedBank, transaction };
    } else {
      const salaryMonth = month || new Date().getMonth() + 1;
      const salaryYear = year || new Date().getFullYear();
      const generatedPayroll = await this.generatePayroll(tenantId, {
        employeeId,
        month: salaryMonth,
        year: salaryYear,
      });
      const generatedAdvanceDeducted = Number(generatedPayroll.advanceDeducted || 0);

      return prisma.$transaction(async (tx: any) => {
        const appliedAdvance = await this.applyLoanDeduction(tx, tenantId, employeeId, generatedAdvanceDeducted);
        const remainingAdvance = Math.max(
          0,
          Number(employee.advanceBalance || 0) - Math.max(generatedAdvanceDeducted, appliedAdvance)
        );

        const updatedPayroll = await tx.payroll.update({
          where: { id: generatedPayroll.id },
          data: {
            status: 'PAID',
            paidAt: new Date(),
            bankAccountId,
          },
        });
        const updatedEmp = await tx.employee.update({
          where: { id: employeeId },
          data: { advanceBalance: remainingAdvance },
        });
        const updatedBank = await tx.hrBankAccount.update({
          where: { id: bankAccountId },
          data: { balance: newBankBalance },
        });
        const transaction = await tx.hrBankTransaction.create({
          data: {
            tenantId,
            bankAccountId,
            employeeId,
            payrollId: generatedPayroll.id,
            type: 'OUT',
            category: 'SALARY_PAYMENT',
            partyName: employee.name,
            details: details || `Salary payment (${salaryMonth}/${salaryYear}) Gross INR ${generatedPayroll.basicSalary.toFixed(2)} | Net INR ${generatedPayroll.netSalary.toFixed(2)}`,
            amount: payAmount,
            balanceAfter: newBankBalance,
            transactionDate: new Date(),
          },
        });

        return { payroll: updatedPayroll, employee: updatedEmp, bank: updatedBank, transaction };
      });

      // SALARY PAYMENT
      const selMonth = month || new Date().getMonth() + 1;
      const selYear = year || new Date().getFullYear();

      // Ensure payroll generated
      const payroll = await this.generatePayroll(tenantId, {
        employeeId,
        month: selMonth,
        year: selYear,
      });

      // Deduct advance balance if advance was applied in payroll
      const advanceDeducted = Number(payroll.advanceDeducted || 0);
      const remainingAdvance = Math.max(0, Number(employee!.advanceBalance || 0) - advanceDeducted);

      const [updatedPayroll, updatedEmp, updatedBank, transaction] = await prisma.$transaction([
        prisma.payroll.update({
          where: { id: payroll.id },
          data: {
            status: 'PAID',
            paidAt: new Date(),
            bankAccountId,
          },
        }),
        prisma.employee.update({
          where: { id: employeeId },
          data: { advanceBalance: remainingAdvance },
        }),
        prisma.hrBankAccount.update({
          where: { id: bankAccountId },
          data: { balance: newBankBalance },
        }),
        prisma.hrBankTransaction.create({
          data: {
            tenantId,
            bankAccountId,
            employeeId,
            payrollId: payroll.id,
            type: 'OUT',
            category: 'SALARY_PAYMENT',
            partyName: employee!.name,
            details: details || `Salary payment (${selMonth}/${selYear}) Gross ₹${payroll.basicSalary.toFixed(2)} | Net ₹${payroll.netSalary.toFixed(2)}`,
            amount: payAmount,
            balanceAfter: newBankBalance,
            transactionDate: new Date(),
          },
        }),
      ]);

      return { payroll: updatedPayroll, employee: updatedEmp, bank: updatedBank, transaction };
    }
  }

  static async payPayroll(tenantId: string, payrollId: string, bankAccountId: string, details?: string) {
    const payroll = await prisma.payroll.findFirst({
      where: { id: payrollId, tenantId },
    });
    if (!payroll) throw AppError.notFound('Payroll');
    if (payroll.status === 'PAID') throw AppError.badRequest('Payroll is already paid');

    return this.makeEmployeePayment(tenantId, {
      employeeId: payroll.employeeId,
      bankAccountId,
      paymentType: 'SALARY',
      amount: Number(payroll.netSalary || 0),
      month: payroll.month,
      year: payroll.year,
      details,
    });
  }

  static async listBankTransactions(tenantId: string, bankAccountId?: string) {
    const where: any = { tenantId };
    if (bankAccountId) where.bankAccountId = bankAccountId;

    return prisma.hrBankTransaction.findMany({
      where,
      orderBy: { transactionDate: 'desc' },
      include: {
        bankAccount: true,
        employee: true,
        payroll: true,
      },
    });
  }

  static async getDashboardStats(tenantId: string) {
    const [employeeCount, pendingLeaves, activeEmployees] = await Promise.all([
      prisma.employee.count({ where: { tenantId, deletedAt: null } }),
      prisma.leaveRequest.count({ where: { tenantId, status: 'PENDING' } }),
      prisma.employee.count({ where: { tenantId, deletedAt: null, status: 'ACTIVE' } }),
    ]);

    return { employeeCount, pendingLeaves, activeEmployees };
  }
}
