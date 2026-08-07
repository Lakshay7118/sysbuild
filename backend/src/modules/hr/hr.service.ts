import { prisma } from '../../shared/database/prisma';
import { AppError } from '../../shared/utils/errors';
import { hashPassword } from '../../shared/utils/hashing';
import { generateRandomToken } from '../../shared/utils/jwt';
import { emailQueueService } from '../../shared/queue/email.queue';
import { env } from '../../shared/config/env';
import { normalizePermissionList } from '../../shared/utils/module-access';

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

  private static generateTemporaryPassword() {
    return `BF-${generateRandomToken(5).toUpperCase()}`;
  }

  private static async sendEmployeeCredentialsEmail(tenantId: string, employee: { name: string; email: string }, tempPassword: string) {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { name: true, slug: true },
    });
    if (!tenant) return undefined;

    return emailQueueService.publishJob('EMPLOYEE_CREDENTIALS_EMAIL', {
      companyName: tenant.name,
      employeeName: employee.name,
      email: employee.email,
      tempPassword,
      slug: tenant.slug,
    });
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
  // SHIFT MATH & RESOLUTION
  // ==========================================
  public static calculateShiftDuration(shift: { start?: string; end?: string; startTime?: string; endTime?: string; breakMinutes?: number }) {
    const startTime = shift.start || shift.startTime || '09:00';
    const endTime = shift.end || shift.endTime || '18:00';
    const breakMins = Number(shift.breakMinutes ?? 60);

    const [sH, sM] = startTime.split(':').map(Number);
    const [eH, eM] = endTime.split(':').map(Number);

    let startMins = (sH || 0) * 60 + (sM || 0);
    let endMins = (eH || 0) * 60 + (eM || 0);
    if (endMins <= startMins) endMins += 24 * 60;

    const workMinutes = Math.max(0, endMins - startMins - breakMins);
    const shiftDurationHours = Math.round((workMinutes / 60) * 100) / 100;

    return {
      startTime,
      endTime,
      breakMinutes: breakMins,
      workMinutes,
      shiftDurationHours,
    };
  }

  public static resolveShiftSelection(department: any, shiftId?: string) {
    const shifts = Array.isArray(department?.shifts) ? department.shifts : [];
    let selectedShift = shifts.find((s: any) => s.id === shiftId || s.name === shiftId);
    if (!selectedShift && shifts.length > 0) {
      selectedShift = shifts[0];
    }
    if (!selectedShift) {
      selectedShift = { name: 'General Shift', start: '09:00', end: '18:00', breakMinutes: 60 };
    }
    const math = this.calculateShiftDuration(selectedShift);
    return {
      name: selectedShift.name || 'General Shift',
      start: math.startTime,
      end: math.endTime,
      breakMinutes: math.breakMinutes,
      workMinutes: math.workMinutes,
      expectedHoursPerDay: math.shiftDurationHours,
    };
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

  static async getDepartmentById(tenantId: string, id: string) {
    const department = await prisma.department.findFirst({
      where: { id, tenantId },
      include: {
        designations: true,
        employees: {
          where: { deletedAt: null },
          select: { id: true, name: true, employeeCode: true },
        },
      },
    });
    if (!department) throw AppError.notFound('Department');
    return department;
  }

  static async createDepartment(tenantId: string, data: any) {
    const shiftsWithMath = (data.shifts || []).map((s: any) => {
      const math = this.calculateShiftDuration(s);
      return {
        ...s,
        start: math.startTime,
        end: math.endTime,
        breakMinutes: math.breakMinutes,
        workMinutes: math.workMinutes,
        workHours: math.shiftDurationHours,
      };
    });

    const weeklyOffDays = Array.isArray(data.weeklyOffDays)
      ? data.weeklyOffDays.map(Number)
      : (Array.isArray(data.offDays) && data.offDays.includes('Sun') ? [0] : [0]);

    return prisma.department.create({
      data: {
        name: data.name,
        code: data.code.toUpperCase(),
        description: data.description || null,
        offDays: data.offDays || ["Sun"],
        weeklyOffDays,
        paidLeavesPerCycle: Number(data.paidLeavesPerCycle ?? 1),
        shortLeavesPerCycle: Number(data.shortLeavesPerCycle ?? 2),
        shifts: shiftsWithMath,
        tenantId,
      },
    });
  }

  static async updateDepartment(tenantId: string, id: string, data: any) {
    const dept = await prisma.department.findFirst({ where: { id, tenantId } });
    if (!dept) throw AppError.notFound('Department');

    let shiftsWithMath = undefined;
    if (data.shifts) {
      shiftsWithMath = data.shifts.map((s: any) => {
        const math = this.calculateShiftDuration(s);
        return {
          ...s,
          start: math.startTime,
          end: math.endTime,
          breakMinutes: math.breakMinutes,
          workMinutes: math.workMinutes,
          workHours: math.shiftDurationHours,
        };
      });
    }

    const weeklyOffDays = data.weeklyOffDays ? data.weeklyOffDays.map(Number) : undefined;

    return prisma.department.update({
      where: { id },
      data: {
        ...data,
        code: data.code ? data.code.toUpperCase() : undefined,
        weeklyOffDays,
        paidLeavesPerCycle: data.paidLeavesPerCycle !== undefined ? Number(data.paidLeavesPerCycle) : undefined,
        shortLeavesPerCycle: data.shortLeavesPerCycle !== undefined ? Number(data.shortLeavesPerCycle) : undefined,
        shifts: shiftsWithMath,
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
        permissions: normalizePermissionList(data.permissions || []),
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
          permissions: data.permissions ? normalizePermissionList(data.permissions) : undefined,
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
  // EMPLOYEES & ONBOARDING (contact-staff)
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

    const employees = await prisma.employee.findMany({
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

    return employees.map((emp) => {
      const resolvedShift = this.resolveShiftSelection(emp.department, emp.shiftId || undefined);
      return {
        ...emp,
        monthlySalary: emp.monthlySalary || emp.salary,
        resolvedShift,
        expectedHoursPerDay: resolvedShift.expectedHoursPerDay,
      };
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

    const resolvedShift = this.resolveShiftSelection(employee.department, employee.shiftId || undefined);
    return {
      ...employee,
      monthlySalary: employee.monthlySalary || employee.salary,
      resolvedShift,
      expectedHoursPerDay: resolvedShift.expectedHoursPerDay,
    };
  }

  static async createEmployee(tenantId: string, data: any) {
    let employeeCode = data.employeeCode;
    if (!employeeCode) {
      employeeCode = await this.getNextEmployeeCode(tenantId);
    }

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

    const resolvedShift = this.resolveShiftSelection(dept, data.shiftId);
    const monthlySalary = Number(data.monthlySalary ?? data.salary ?? 0);
    const dailyWorkHours = Number(data.dailyWorkHours || resolvedShift.expectedHoursPerDay || 8.0);
    const payrollCycleDay = Number(data.payrollCycleDay || 1);

    const shouldCreateLogin = data.createLogin !== false;
    const requestedPassword = (data.password && typeof data.password === 'string' && data.password.trim().length >= 8) ? data.password.trim() : undefined;
    const candidatePassword = shouldCreateLogin ? (requestedPassword || this.generateTemporaryPassword()) : undefined;
    let temporaryPassword: string | undefined;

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
              passwordHash: await hashPassword(candidatePassword!),
              firstName,
              lastName,
              phone: data.phone || null,
              isEmailVerified: true,
              emailVerified: true,
              emailVerifiedAt: new Date(),
              status: 'active',
            },
          });
          temporaryPassword = candidatePassword;
        } else {
          const otherMembership = await tx.tenantUser.findFirst({
            where: { userId: user.id, tenantId: { not: tenantId }, status: 'active' },
            select: { id: true },
          });

          if (!otherMembership && candidatePassword) {
            const { firstName, lastName } = this.splitName(data.name);
            await tx.user.update({
              where: { id: user.id },
              data: {
                passwordHash: await hashPassword(candidatePassword),
                firstName,
                lastName,
                phone: data.phone || null,
                status: 'active',
                isEmailVerified: true,
                emailVerified: true,
                emailVerifiedAt: user.emailVerifiedAt || new Date(),
                passwordChangedAt: new Date(),
              },
            });
            temporaryPassword = candidatePassword;
          }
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
          shiftId: data.shiftId || null,
          roleId: roleId || null,
          salaryBasis: data.salaryBasis || 'MONTHLY',
          salary: monthlySalary,
          monthlySalary,
          dailyWorkHours,
          payrollCycle: data.payrollCycle || 'MONTHLY',
          payrollCycleDay,
          joiningDate: new Date(data.joiningDate || Date.now()),
          status: data.status || 'ACTIVE',
          country: data.country || null,
          state: data.state || null,
          city: data.city || null,
          address: data.address || null,
          bankName: data.bankName || null,
          accountHolderName: data.accountHolderName || data.name,
          accountNumber: data.accountNumber || null,
          ifscCode: data.ifscCode || null,
          branch: data.branch || null,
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

    const emailJobId = temporaryPassword
      ? await this.sendEmployeeCredentialsEmail(tenantId, { name: result.name, email: result.email }, temporaryPassword)
      : undefined;

    return {
      ...result,
      resolvedShift,
      expectedHoursPerDay: resolvedShift.expectedHoursPerDay,
      loginCredentials: result.user ? {
        email: result.email,
        loginUrl: `${env.FRONTEND_URL.replace(/\/$/, '')}/login`,
        emailSent: Boolean(emailJobId),
        ...(temporaryPassword ? { temporaryPassword } : {}),
      } : null,
      ...(temporaryPassword ? { generatedPassword: temporaryPassword } : {}),
    };
  }

  static async updateEmployee(tenantId: string, id: string, data: any) {
    const existing = await this.getEmployeeById(tenantId, id);
    const monthlySalary = data.monthlySalary !== undefined ? Number(data.monthlySalary) : (data.salary !== undefined ? Number(data.salary) : undefined);

    const employeeData: any = {
      employeeCode: data.employeeCode,
      name: data.name,
      email: data.email,
      phone: data.phone,
      departmentId: data.departmentId,
      designationId: data.designationId,
      shiftId: data.shiftId,
      roleId: data.roleId,
      salaryBasis: data.salaryBasis,
      salary: monthlySalary,
      monthlySalary,
      dailyWorkHours: data.dailyWorkHours !== undefined ? Number(data.dailyWorkHours) : undefined,
      payrollCycle: data.payrollCycle,
      payrollCycleDay: data.payrollCycleDay !== undefined ? Number(data.payrollCycleDay) : undefined,
      joiningDate: data.joiningDate ? new Date(data.joiningDate) : undefined,
      status: data.status,
      country: data.country,
      state: data.state,
      city: data.city,
      address: data.address,
      bankName: data.bankName,
      accountHolderName: data.accountHolderName,
      accountNumber: data.accountNumber,
      ifscCode: data.ifscCode,
      branch: data.branch,
      upiId: data.upiId,
    };
    Object.keys(employeeData).forEach((key) => employeeData[key] === undefined && delete employeeData[key]);

    const updated = await prisma.employee.update({
      where: { id },
      data: employeeData,
      include: {
        department: true,
        designation: true,
        role: true,
        user: { select: { id: true, email: true, status: true } },
      }
    });

    if (updated.userId) {
      const { firstName, lastName } = this.splitName(updated.name);
      await prisma.user.update({
        where: { id: updated.userId },
        data: {
          email: updated.email,
          firstName,
          lastName,
          phone: updated.phone || null,
          status: updated.status === 'ACTIVE' ? 'active' : 'inactive',
        },
      });

      await prisma.tenantUser.upsert({
        where: { tenantId_userId: { tenantId, userId: updated.userId } },
        create: {
          tenantId,
          userId: updated.userId,
          roleId: updated.roleId,
          departmentId: updated.departmentId,
          status: updated.status === 'ACTIVE' ? 'active' : 'suspended',
          joinedAt: new Date(),
        },
        update: {
          roleId: updated.roleId,
          departmentId: updated.departmentId,
          status: updated.status === 'ACTIVE' ? 'active' : 'suspended',
        },
      });
    }

    const resolvedShift = this.resolveShiftSelection(updated.department, updated.shiftId || undefined);
    return {
      ...updated,
      resolvedShift,
      expectedHoursPerDay: resolvedShift.expectedHoursPerDay,
    };
  }

  static async resetEmployeeCredentials(tenantId: string, id: string) {
    const employee = await prisma.employee.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: {
        user: true,
        role: true,
        department: true,
        tenant: { select: { name: true, slug: true } },
      },
    });
    if (!employee) throw AppError.notFound('Employee');

    const roleId = await this.ensureEmployeeRole(prisma, tenantId, employee.roleId);
    const tempPassword = this.generateTemporaryPassword();
    const { firstName, lastName } = this.splitName(employee.name);

    const user = await prisma.$transaction(async (tx: any) => {
      const existingUser = employee.userId
        ? await tx.user.findUnique({ where: { id: employee.userId } })
        : await tx.user.findUnique({ where: { email: employee.email } });

      const nextUser = existingUser
        ? await tx.user.update({
            where: { id: existingUser.id },
            data: {
              email: employee.email,
              passwordHash: await hashPassword(tempPassword),
              firstName,
              lastName,
              phone: employee.phone || null,
              status: 'active',
              isEmailVerified: true,
              emailVerified: true,
              emailVerifiedAt: existingUser.emailVerifiedAt || new Date(),
              passwordChangedAt: new Date(),
              failedLoginAttempts: 0,
              lockedUntil: null,
            },
          })
        : await tx.user.create({
            data: {
              email: employee.email,
              passwordHash: await hashPassword(tempPassword),
              firstName,
              lastName,
              phone: employee.phone || null,
              status: 'active',
              isEmailVerified: true,
              emailVerified: true,
              emailVerifiedAt: new Date(),
            },
          });

      if (!employee.userId || employee.userId !== nextUser.id) {
        await tx.employee.update({
          where: { id: employee.id },
          data: { userId: nextUser.id, roleId },
        });
      }

      await tx.tenantUser.upsert({
        where: { tenantId_userId: { tenantId, userId: nextUser.id } },
        create: {
          tenantId,
          userId: nextUser.id,
          roleId,
          departmentId: employee.departmentId,
          status: 'active',
          joinedAt: new Date(),
        },
        update: {
          roleId,
          departmentId: employee.departmentId,
          status: 'active',
          joinedAt: new Date(),
        },
      });

      return nextUser;
    });

    const emailJobId = await this.sendEmployeeCredentialsEmail(tenantId, employee, tempPassword);

    return {
      employeeId: employee.id,
      userId: user.id,
      email: employee.email,
      loginUrl: `${env.FRONTEND_URL.replace(/\/$/, '')}/login`,
      temporaryPassword: tempPassword,
      emailSent: Boolean(emailJobId),
    };
  }

  static async deleteEmployee(tenantId: string, id: string) {
    const employee = await this.getEmployeeById(tenantId, id);
    const deleted = await prisma.employee.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'TERMINATED' },
    });

    if (employee.userId) {
      await prisma.tenantUser.updateMany({
        where: { tenantId, userId: employee.userId },
        data: { status: 'suspended' },
      });
    }

    return deleted;
  }

  // ==========================================
  // ATTENDANCE & LEAVE MANAGEMENT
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

    // 1. Weekly Off Protection
    const weeklyOffDays = Array.isArray(employee.department?.weeklyOffDays)
      ? (employee.department.weeklyOffDays as number[])
      : (Array.isArray(employee.department?.offDays) && employee.department.offDays.includes('Sun') ? [0] : [0]);

    const dayOfWeek = date.getUTCDay();
    if (weeklyOffDays.includes(dayOfWeek) && (data.status === 'PRESENT' || data.status === 'ABSENT')) {
      throw AppError.badRequest(`Selected date falls on a weekly off day. Status must be WEEKLY_OFF`);
    }

    // 2. Work Hours & CheckIn/CheckOut Math
    let workHours = data.workHours !== undefined ? Number(data.workHours) : (data.hoursWorked !== undefined ? Number(data.hoursWorked) : null);
    if (data.checkIn && data.checkOut && workHours === null) {
      const cIn = new Date(data.checkIn).getTime();
      const cOut = new Date(data.checkOut).getTime();
      if (cOut > cIn) {
        workHours = Math.round(((cOut - cIn) / (1000 * 60 * 60)) * 100) / 100;
      }
    }

    const resolvedShift = this.resolveShiftSelection(employee.department, employee.shiftId || undefined);
    const expectedHoursForDay = Number(employee.dailyWorkHours || resolvedShift.expectedHoursPerDay || 8);
    if (workHours === null) {
      const status = data.status || 'PRESENT';
      if (['PRESENT', 'REMOTE', 'WORK_FROM_HOME', 'LATE', 'OVERTIME'].includes(status)) {
        workHours = expectedHoursForDay;
      } else if (status === 'HALF_DAY') {
        workHours = expectedHoursForDay / 2;
      } else {
        workHours = 0;
      }
    }

    if (employee.salaryBasis === 'HOURLY' && ['PRESENT', 'REMOTE', 'WORK_FROM_HOME', 'LATE', 'OVERTIME'].includes(data.status || 'PRESENT') && workHours <= 0) {
      throw AppError.badRequest('Hourly staff present status requires workHours > 0 calculated via checkIn/checkOut diff');
    }

    const overtimeHours = Number(data.overtimeHours || 0);
    const overtimeAmountInput = Number(data.overtimeAmount || 0);
    const fineHours = Number(data.fineHours || 0);
    const fineAmountInput = Number(data.fineAmount || 0);

    const rawSalary = Number(employee.monthlySalary || employee.salary || 0);
    const monthlySalary = rawSalary > 0 ? rawSalary : 15000;
    const dailyRate = employee.salaryBasis === 'DAILY'
      ? monthlySalary
      : (employee.salaryBasis === 'HOURLY' ? monthlySalary * Number(employee.dailyWorkHours) : monthlySalary / 30);
    const hourlyRate = dailyRate / Number(employee.dailyWorkHours || resolvedShift.expectedHoursPerDay || 8);

    const overtimeAmount = overtimeAmountInput > 0 ? overtimeAmountInput : (overtimeHours * hourlyRate);
    const fineAmount = fineAmountInput > 0 ? fineAmountInput : (fineHours * hourlyRate);

    const attendanceRecord = await prisma.attendance.upsert({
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
        hoursWorked: workHours,
        workHours,
        overtimeHours,
        fineHours,
        overtimeAmount,
        fineAmount,
        notes: data.notes || null,
        markedBy: data.markedBy || null,
      },
      update: {
        status: data.status,
        checkIn: data.checkIn ? new Date(data.checkIn) : undefined,
        checkOut: data.checkOut ? new Date(data.checkOut) : undefined,
        hoursWorked: workHours,
        workHours,
        overtimeHours,
        fineHours,
        overtimeAmount,
        fineAmount,
        notes: data.notes !== undefined ? data.notes : undefined,
        markedBy: data.markedBy !== undefined ? data.markedBy : undefined,
      },
    });

    // Auto-recalculate payrolls for this staff, including paid payrolls that may gain a new balance.
    await this.recalculateUnsettledPayrollsForStaff(tenantId, employee.id, date);

    return attendanceRecord;
  }

  static async deleteAttendance(tenantId: string, employeeId: string, dateStr: string) {
    const dayStart = new Date(dateStr);
    dayStart.setUTCHours(0, 0, 0, 0);
    const dayEnd = new Date(dateStr);
    dayEnd.setUTCHours(23, 59, 59, 999);

    const attendances = await prisma.attendance.findMany({
      where: {
        tenantId,
        employeeId,
        date: { gte: dayStart, lte: dayEnd },
      },
    });

    if (attendances.length > 0) {
      await prisma.attendance.deleteMany({
        where: {
          id: { in: attendances.map((a: any) => a.id) },
        },
      });
    }

    // Always recalculate payroll for staff after deleting attendance
    await this.recalculateUnsettledPayrollsForStaff(tenantId, employeeId, dayStart);

    return { success: true };
  }

  // ==========================================
  // PAYROLL GENERATION ENGINE (Step-by-Step Logic)
  // ==========================================
  static async listPayroll(tenantId: string, month?: number, year?: number) {
    const where: any = { tenantId };
    if (month) where.month = Number(month);
    if (year) where.year = Number(year);

    // Auto-sync payrolls with active attendances in DB.
    if (month && year) {
      const activeEmployees = await prisma.employee.findMany({
        where: { tenantId, deletedAt: null, status: 'ACTIVE' },
        select: { id: true },
      });
      for (const emp of activeEmployees) {
        try {
          await this.generateSingleEmployeePayroll(tenantId, { employeeId: emp.id, month: Number(month), year: Number(year) });
        } catch {
          // ignore
        }
      }
    }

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

  static async generatePayroll(tenantId: string, data: { employeeId?: string; month?: number; year?: number; periodEnd?: string }) {
    if (!data.employeeId) {
      const activeEmployees = await prisma.employee.findMany({
        where: { tenantId, deletedAt: null, status: 'ACTIVE' },
        select: { id: true },
      });
      const generatedList: any[] = [];
      for (const emp of activeEmployees) {
        const res = await this.generateSingleEmployeePayroll(tenantId, { ...data, employeeId: emp.id });
        generatedList.push(res);
      }
      return generatedList;
    }
    return this.generateSingleEmployeePayroll(tenantId, { ...data, employeeId: data.employeeId });
  }

  static async generateSingleEmployeePayroll(tenantId: string, data: { employeeId: string; month?: number; year?: number; periodEnd?: string }) {
    const companyDate = this.getDatePartsInTimeZone(await this.getCompanyTimeZone(tenantId));

    const employeeId = data.employeeId;
    const employee = await prisma.employee.findFirst({
      where: { id: employeeId, tenantId },
      include: { department: true },
    });
    if (!employee) throw AppError.notFound('Employee');

    const resolvedShift = this.resolveShiftSelection(employee.department, employee.shiftId || undefined);
    const expectedHoursPerDay = Number(employee.dailyWorkHours || resolvedShift.expectedHoursPerDay || 8);

    // 1. Cycle Period Window Resolution
    let periodEnd: Date;
    let periodStart: Date;

    const reqMonth = data.month || companyDate.month;
    const reqYear = data.year || companyDate.year;

    if (employee.salaryBasis === 'DAILY' || employee.salaryBasis === 'HOURLY') {
      periodEnd = data.periodEnd ? new Date(data.periodEnd) : new Date(Date.UTC(reqYear, reqMonth - 1, companyDate.day, 23, 59, 59));
      periodStart = new Date(periodEnd);
      periodStart.setUTCHours(0, 0, 0, 0);
    } else {
      const cycleAnchorDay = Math.min(28, Math.max(1, employee.payrollCycleDay || 1));
      const targetYear = reqYear;
      const targetMonth = reqMonth - 1; // 0-indexed

      if (cycleAnchorDay === 1) {
        periodStart = new Date(Date.UTC(targetYear, targetMonth, 1, 0, 0, 0));
        periodEnd = new Date(Date.UTC(targetYear, targetMonth + 1, 0, 23, 59, 59, 999));
      } else {
        periodStart = new Date(Date.UTC(targetYear, targetMonth - 1, cycleAnchorDay, 0, 0, 0));
        periodEnd = new Date(Date.UTC(targetYear, targetMonth, cycleAnchorDay - 1, 23, 59, 59, 999));
      }
    }

    // Mid-Cycle Joining adjustment
    let effectiveStart = new Date(periodStart);
    if (employee.joiningDate && new Date(employee.joiningDate) > periodStart) {
      effectiveStart = new Date(employee.joiningDate);
      effectiveStart.setUTCHours(0, 0, 0, 0);
    }

    const existingPayroll = await prisma.payroll.findUnique({
      where: { employeeId_periodEnd: { employeeId, periodEnd } },
    });
    // 2. Days & Hours Calculation
    const attendances = await prisma.attendance.findMany({
      where: {
        tenantId,
        employeeId,
        date: { gte: effectiveStart, lte: periodEnd },
      },
    });

    const weeklyOffDays = Array.isArray(employee.department?.weeklyOffDays)
      ? (employee.department.weeklyOffDays as number[])
      : (Array.isArray(employee.department?.offDays) && employee.department.offDays.includes('Sun') ? [0] : [0]);

    let daysInPeriod = 0;
    let workingDays = 0;
    let paidOffDays = 0;
    let presentDays = 0;
    let halfDays = 0;
    let paidLeaveDays = 0;
    let shortLeaveDays = 0;
    let absentDays = 0;
    let weeklyOffs = 0;
    let totalWorkHours = 0;
    let overtimeHours = 0;
    let fineHours = 0;
    let totalOvertimeAmount = 0;
    let totalFineAmount = 0;

    const curr = new Date(periodStart);
    while (curr <= periodEnd) {
      daysInPeriod++;
      const isOffDay = weeklyOffDays.includes(curr.getUTCDay());
      if (isOffDay) paidOffDays++;
      else workingDays++;
      curr.setDate(curr.getDate() + 1);
    }

    const attendanceMap = new Map<string, any>();
    attendances.forEach(att => {
      const dStr = att.date.toISOString().split('T')[0];
      attendanceMap.set(dStr, att);
    });

    const presentLikeStatuses = new Set(['PRESENT', 'REMOTE', 'WORK_FROM_HOME', 'LATE', 'OVERTIME']);
    const paidLeaveStatuses = new Set(['PAID_LEAVE', 'CASUAL_LEAVE', 'SICK_LEAVE']);
    const paidOffStatuses = new Set(['WEEKLY_OFF', 'HOLIDAY']);

    attendances.forEach(att => {
      const status = String(att.status || '').toUpperCase();
      if (presentLikeStatuses.has(status)) presentDays++;
      else if (status === 'ABSENT' || status === 'UNPAID_LEAVE') absentDays++;
      else if (status === 'HALF_DAY') halfDays++;
      else if (paidLeaveStatuses.has(status)) paidLeaveDays++;
      else if (status === 'SHORT_LEAVE') shortLeaveDays++;
      else if (paidOffStatuses.has(status)) weeklyOffs++;

      const h = Number(att.workHours ?? att.hoursWorked ?? 0);
      totalWorkHours += h;
      const otH = Number(att.overtimeHours || 0);
      overtimeHours += otH;
      const fH = Number(att.fineHours || 0);
      fineHours += fH;

      totalOvertimeAmount += Number(att.overtimeAmount || 0);
      totalFineAmount += Number(att.fineAmount || 0);
    });

    const expectedWorkHours = daysInPeriod * expectedHoursPerDay;

    // 3. Base Salary & Earned Rate Formulas
    const rawSalary = Number(employee.monthlySalary || employee.salary || 0);
    const monthlySalary = rawSalary > 0 ? rawSalary : 15000;
    const allowedPaidLeaves = employee.department?.paidLeavesPerCycle ?? 1;
    const allowedShortLeaves = employee.department?.shortLeavesPerCycle ?? 2;

    let dailyRate = 0;
    let hourlyRate = 0;
    let earnedBaseSalary = 0;
    let attendanceDeduction = 0;
    let shortLeaveDeduction = 0;
    let paidLeaveDaysCredited = paidLeaveDays;
    let unpaidLeaveDays = 0;
    let paidShortLeaves = shortLeaveDays;
    let unpaidShortLeaveDays = 0;
    let paidHalfDays = halfDays;
    let unpaidHalfDays = 0;
    let payableDays = 0;
    let grossSalary = 0;

    if (employee.salaryBasis === 'HOURLY') {
      hourlyRate = monthlySalary;
      dailyRate = hourlyRate * expectedHoursPerDay;
      paidLeaveDaysCredited = Math.min(paidLeaveDays, allowedPaidLeaves);
      unpaidLeaveDays = Math.max(0, paidLeaveDays - allowedPaidLeaves);
      paidShortLeaves = Math.min(shortLeaveDays, allowedShortLeaves);
      unpaidShortLeaveDays = Math.max(0, shortLeaveDays - allowedShortLeaves);
      paidHalfDays = Math.min(halfDays, allowedShortLeaves);
      unpaidHalfDays = Math.max(0, halfDays - allowedShortLeaves);
      shortLeaveDeduction = 2 * hourlyRate * unpaidShortLeaveDays;

      const payableWorkHours =
        totalWorkHours +
        (paidLeaveDaysCredited * expectedHoursPerDay) +
        (shortLeaveDays * expectedHoursPerDay) +
        (paidHalfDays * expectedHoursPerDay) +
        (unpaidHalfDays * expectedHoursPerDay * 0.5) +
        (weeklyOffs * expectedHoursPerDay);
      grossSalary = Math.max(0, (hourlyRate * payableWorkHours) - shortLeaveDeduction);
      payableDays = payableWorkHours / expectedHoursPerDay;
      attendanceDeduction =
        (unpaidLeaveDays * expectedHoursPerDay * hourlyRate) +
        (unpaidHalfDays * expectedHoursPerDay * hourlyRate * 0.5) +
        shortLeaveDeduction;
    } else if (employee.salaryBasis === 'DAILY') {
      dailyRate = monthlySalary;
      hourlyRate = dailyRate / expectedHoursPerDay;

      paidLeaveDaysCredited = Math.min(paidLeaveDays, allowedPaidLeaves);
      unpaidLeaveDays = Math.max(0, paidLeaveDays - allowedPaidLeaves);
      paidShortLeaves = Math.min(shortLeaveDays, allowedShortLeaves);
      unpaidShortLeaveDays = Math.max(0, shortLeaveDays - allowedShortLeaves);
      paidHalfDays = Math.min(halfDays, allowedShortLeaves);
      unpaidHalfDays = Math.max(0, halfDays - allowedShortLeaves);
      shortLeaveDeduction = 2 * hourlyRate * unpaidShortLeaveDays;

      payableDays = presentDays + paidHalfDays + (0.5 * unpaidHalfDays) + paidLeaveDaysCredited + shortLeaveDays + weeklyOffs;
      earnedBaseSalary = dailyRate * payableDays;
      attendanceDeduction =
        (unpaidLeaveDays * dailyRate) +
        (unpaidHalfDays * dailyRate * 0.5) +
        shortLeaveDeduction;
      grossSalary = Math.max(0, earnedBaseSalary - shortLeaveDeduction);
    } else {
      // MONTHLY
      daysInPeriod = Math.max(1, daysInPeriod);
      dailyRate = monthlySalary / 30; // standard 30 days per month
      hourlyRate = dailyRate / expectedHoursPerDay;

      paidLeaveDaysCredited = Math.min(paidLeaveDays, allowedPaidLeaves);
      unpaidLeaveDays = Math.max(0, paidLeaveDays - allowedPaidLeaves);

      paidShortLeaves = Math.min(shortLeaveDays, allowedShortLeaves);
      unpaidShortLeaveDays = Math.max(0, shortLeaveDays - allowedShortLeaves);
      paidHalfDays = Math.min(halfDays, allowedShortLeaves);
      unpaidHalfDays = Math.max(0, halfDays - allowedShortLeaves);

      shortLeaveDeduction = 2 * hourlyRate * unpaidShortLeaveDays;
      payableDays = presentDays + paidHalfDays + (0.5 * unpaidHalfDays) + paidLeaveDaysCredited + shortLeaveDays + weeklyOffs;
      earnedBaseSalary = dailyRate * payableDays;

      attendanceDeduction = (unpaidLeaveDays * dailyRate) + (unpaidHalfDays * dailyRate * 0.5) + shortLeaveDeduction;
      grossSalary = Math.max(0, earnedBaseSalary - shortLeaveDeduction);
    }

    // 4. Overtime & Fine Calculations
    if (totalOvertimeAmount <= 0 && overtimeHours > 0) {
      totalOvertimeAmount = overtimeHours * hourlyRate;
    }
    if (totalFineAmount <= 0 && fineHours > 0) {
      totalFineAmount = fineHours * hourlyRate;
    }

    // 5. Advance / Loan Auto-Deduction Engine
    const activeLoans = await prisma.hrLoan.findMany({
      where: {
        tenantId,
        employeeId,
        category: 'advance',
        status: 'ACTIVE',
        outstandingBalance: { gt: 0 },
      },
      orderBy: { issuedAt: 'asc' },
    });

    let availableRoom = Math.max(0, grossSalary + totalOvertimeAmount - totalFineAmount);
    let loanDeduction = 0;
    const loanDeductionsSnap: { loanId: string; amount: number }[] = [];

    for (const loan of activeLoans) {
      if (availableRoom <= 0) break;
      const outstanding = Number(loan.outstandingBalance);
      const emi = Number(loan.monthlyEmi || outstanding);
      const targetDeduction = Math.min(outstanding, emi);

      const actualDeducted = Math.min(targetDeduction, availableRoom);
      if (actualDeducted > 0) {
        loanDeduction += actualDeducted;
        availableRoom -= actualDeducted;
        loanDeductionsSnap.push({ loanId: loan.id, amount: actualDeducted });
      }
    }

    // 6. Final Net Pay & Status Determination
    const netPay = Math.max(0, grossSalary + totalOvertimeAmount - totalFineAmount - loanDeduction);
    const existingTotalPaid = Number(existingPayroll?.totalPaid || 0);
    const balanceDue = Math.max(0, netPay - existingTotalPaid);
    const status = existingTotalPaid > 0
      ? (balanceDue <= 0 ? 'paid' : 'partial')
      : 'draft';
    const periodLabel = `${periodStart.toISOString().split('T')[0]} to ${periodEnd.toISOString().split('T')[0]}`;
    const periodMonth = `${reqYear}-${String(reqMonth).padStart(2, '0')}`;

    return prisma.payroll.upsert({
      where: {
        employeeId_periodEnd: {
          employeeId,
          periodEnd,
        },
      },
      create: {
        tenantId,
        employeeId,
        month: reqMonth,
        year: reqYear,
        periodMonth,
        cycleStartDay: employee.payrollCycleDay || 1,
        periodStart,
        periodEnd,
        periodLabel,
        workingDays,
        paidOffDays,
        presentDays,
        halfDays,
        paidLeaves: paidLeaveDaysCredited,
        shortLeaves: shortLeaveDays,
        unpaidLeaves: unpaidLeaveDays + unpaidShortLeaveDays + unpaidHalfDays,
        absentDays,
        weeklyOffs,
        payableDays,
        totalWorkHours,
        expectedWorkHours,
        dailyRate,
        hourlyRate,
        basicSalary: monthlySalary,
        grossSalary,
        attendanceDeduction,
        allowances: totalOvertimeAmount,
        deductions: attendanceDeduction + totalFineAmount + loanDeduction,
        overtimeAmount: totalOvertimeAmount,
        fineDeductions: totalFineAmount,
        fineAmount: totalFineAmount,
        paidLeaveDeductions: (unpaidLeaveDays * dailyRate),
        absentDeductionTotal: (absentDays * dailyRate),
        halfDayDeductionTotal: (unpaidHalfDays * dailyRate * 0.5),
        unpaidLeaveDeductionTotal: attendanceDeduction,
        advanceDeducted: loanDeduction,
        loanDeduction,
        loanDeductions: loanDeductionsSnap,
        hasDeductionOverflow: availableRoom <= 0,
        netSalary: netPay,
        netPay,
        totalPaid: existingTotalPaid,
        balanceDue,
        loanRepaymentApplied: false,
        paymentHistory: [],
        status,
      },
      update: {
        month: reqMonth,
        year: reqYear,
        periodMonth,
        cycleStartDay: employee.payrollCycleDay || 1,
        periodStart,
        periodLabel,
        workingDays,
        paidOffDays,
        presentDays,
        halfDays,
        paidLeaves: paidLeaveDaysCredited,
        shortLeaves: shortLeaveDays,
        unpaidLeaves: unpaidLeaveDays + unpaidShortLeaveDays + unpaidHalfDays,
        absentDays,
        weeklyOffs,
        payableDays,
        totalWorkHours,
        expectedWorkHours,
        dailyRate,
        hourlyRate,
        basicSalary: monthlySalary,
        grossSalary,
        attendanceDeduction,
        allowances: totalOvertimeAmount,
        deductions: attendanceDeduction + totalFineAmount + loanDeduction,
        overtimeAmount: totalOvertimeAmount,
        fineDeductions: totalFineAmount,
        fineAmount: totalFineAmount,
        paidLeaveDeductions: (unpaidLeaveDays * dailyRate),
        absentDeductionTotal: (absentDays * dailyRate),
        halfDayDeductionTotal: (unpaidHalfDays * dailyRate * 0.5),
        unpaidLeaveDeductionTotal: attendanceDeduction,
        advanceDeducted: loanDeduction,
        loanDeduction,
        loanDeductions: loanDeductionsSnap,
        hasDeductionOverflow: availableRoom <= 0,
        netSalary: netPay,
        netPay,
        balanceDue,
        status,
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
  // DISBURSAL & BANK TRANSACTION LEDGER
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
    const employeeId = data.employeeId || data.staffId;
    const employee = await prisma.employee.findFirst({
      where: { id: employeeId, tenantId, deletedAt: null },
    });
    if (!employee) throw AppError.notFound('Employee');

    const bank = await prisma.hrBankAccount.findFirst({
      where: { id: data.bankAccountId, tenantId },
    });
    if (!bank) throw AppError.notFound('Bank account');

    const totalAmount = Number(data.totalAmount || data.amount);
    const monthlyEmi = Number(data.monthlyEmi || totalAmount);
    if (Number(bank.balance) < totalAmount) {
      throw AppError.badRequest(`Insufficient balance in ${bank.accountName}. Available: INR ${bank.balance}`);
    }

    const newBankBalance = Number(bank.balance) - totalAmount;
    const newAdvanceBalance = Number(employee.advanceBalance || 0) + totalAmount;

    const result = await prisma.$transaction(async (tx: any) => {
      const loan = await tx.hrLoan.create({
        data: {
          tenantId,
          employeeId: employee.id,
          bankAccountId: bank.id,
          totalAmount,
          outstandingBalance: totalAmount,
          monthlyEmi,
          category: data.category || 'advance',
          status: 'ACTIVE',
          repayments: [],
          issuedAt: new Date(),
          notes: data.notes || data.details || null,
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
          departmentId: employee.departmentId,
          type: 'advance_out',
          direction: 'OUT',
          category: 'ADVANCE_PAYMENT',
          partyName: employee.name,
          details: data.notes || data.details || 'Employee advance issued',
          amount: totalAmount,
          balanceAfter: newBankBalance,
          bankBalanceAfter: newBankBalance,
          beneficiaryName: employee.accountHolderName || employee.name,
          beneficiaryAccount: employee.accountNumber || '',
          paidAt: new Date(),
          paidBy: data.paidBy || null,
          transactionDate: new Date(),
        },
      });

      return { loan, employee: updatedEmployee, bank: updatedBank, transaction };
    });

    // Auto-recalculate payrolls for staff after advance changes.
    await this.recalculateUnsettledPayrollsForStaff(tenantId, employee.id);

    return result;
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
          type: 'manual_in',
          direction: 'IN',
          category: 'BANK_DEPOSIT',
          partyName: data.partyName || 'Bank deposit',
          details: data.details || 'Payment in',
          amount: depositAmount,
          balanceAfter: newBalance,
          bankBalanceAfter: newBalance,
          transactionDate: new Date(),
        },
      }),
    ]);

    return { bank: updatedBank, transaction };
  }

  static async payPayroll(tenantId: string, payrollId: string, bankAccountId: string, details?: string, paidBy?: string, amount?: number) {
    const payroll = await prisma.payroll.findFirst({
      where: { id: payrollId, tenantId },
      include: { employee: true },
    });
    if (!payroll) throw AppError.notFound('Payroll');
    const balanceDueVal = Number(payroll.balanceDue || 0);
    const netPayVal = Number(payroll.netPay || payroll.netSalary || 0);

    if (payroll.status === 'paid' && balanceDueVal <= 0) {
      throw AppError.badRequest('Payroll is already fully paid');
    }

    const bank = await prisma.hrBankAccount.findFirst({
      where: { id: bankAccountId, tenantId },
    });
    if (!bank) throw AppError.notFound('Bank account');

    const outstandingAmount = balanceDueVal > 0 ? balanceDueVal : netPayVal;
    const requestedAmount = Number(amount || 0);
    const payAmount = requestedAmount > 0 ? requestedAmount : outstandingAmount;
    if (payAmount > outstandingAmount) {
      throw AppError.badRequest(`Payment amount cannot exceed outstanding salary amount: ₹${outstandingAmount}`);
    }
    if (Number(bank.balance) < payAmount) {
      throw AppError.badRequest(`Insufficient balance in ${bank.accountName}. Available: ₹${bank.balance}`);
    }

    const newBankBalance = Number(bank.balance) - payAmount;
    const loanDeductionAmount = Number(payroll.loanDeduction || 0);

    return prisma.$transaction(async (tx: any) => {
      // Advance Repayment Application
      if (!payroll.loanRepaymentApplied && loanDeductionAmount > 0) {
        const activeLoans = await tx.hrLoan.findMany({
          where: {
            tenantId,
            employeeId: payroll.employeeId,
            status: 'ACTIVE',
            outstandingBalance: { gt: 0 },
          },
          orderBy: { issuedAt: 'asc' },
        });

        let remainingToDeduct = loanDeductionAmount;
        for (const loan of activeLoans) {
          if (remainingToDeduct <= 0) break;
          const outstanding = Number(loan.outstandingBalance);
          const deduction = Math.min(outstanding, remainingToDeduct);
          const nextOutstanding = Math.max(0, outstanding - deduction);

          const repayments = Array.isArray(loan.repayments) ? (loan.repayments as any[]) : [];
          repayments.push({
            payrollId: payroll.id,
            amount: deduction,
            paidAt: new Date().toISOString(),
          });

          await tx.hrLoan.update({
            where: { id: loan.id },
            data: {
              outstandingBalance: nextOutstanding,
              status: nextOutstanding <= 0 ? 'closed' : 'ACTIVE',
              closedAt: nextOutstanding <= 0 ? new Date() : null,
              repayments,
            },
          });

          remainingToDeduct -= deduction;
        }

        const newEmployeeAdvanceBalance = Math.max(0, Number(payroll.employee.advanceBalance || 0) - loanDeductionAmount);
        await tx.employee.update({
          where: { id: payroll.employeeId },
          data: { advanceBalance: newEmployeeAdvanceBalance },
        });
      }

      const paymentHistory = Array.isArray(payroll.paymentHistory) ? (payroll.paymentHistory as any[]) : [];
      const paymentHistoryId = `PAY-${Date.now()}`;
      paymentHistory.push({
        id: paymentHistoryId,
        bankAccountId,
        amount: payAmount,
        paidAt: new Date().toISOString(),
        paidBy: paidBy || 'HR Admin',
        note: details || 'Salary disbursal',
      });

      const nextTotalPaid = Number(payroll.totalPaid || 0) + payAmount;
      const nextBalanceDue = Math.max(0, Number(payroll.netPay || payroll.netSalary) - nextTotalPaid);
      const nextStatus = nextBalanceDue <= 0 ? 'paid' : 'partial';

      const updatedPayroll = await tx.payroll.update({
        where: { id: payroll.id },
        data: {
          status: nextStatus,
          paidAt: new Date(),
          bankAccountId,
          totalPaid: nextTotalPaid,
          balanceDue: nextBalanceDue,
          loanRepaymentApplied: true,
          paymentHistory,
        },
      });

      const updatedBank = await tx.hrBankAccount.update({
        where: { id: bankAccountId },
        data: { balance: newBankBalance },
      });

      const transaction = await tx.hrBankTransaction.create({
        data: {
          tenantId,
          bankAccountId,
          employeeId: payroll.employeeId,
          departmentId: payroll.employee.departmentId,
          payrollId: payroll.id,
          paymentHistoryId,
          payrollPeriodLabel: payroll.periodLabel || `${payroll.month}/${payroll.year}`,
          type: 'salary',
          direction: 'OUT',
          category: 'SALARY_PAYMENT',
          partyName: payroll.employee.name,
          details: details || `Salary Disbursal (${payroll.month}/${payroll.year}) Gross: ₹${Number(payroll.grossSalary).toFixed(2)} | Net: ₹${Number(payroll.netPay).toFixed(2)}`,
          amount: payAmount,
          grossSalary: payroll.grossSalary,
          netPay: payroll.netPay,
          loanDeduction: payroll.loanDeduction,
          loanDeductions: payroll.loanDeductions,
          balanceAfter: newBankBalance,
          bankBalanceAfter: newBankBalance,
          beneficiaryName: payroll.employee.accountHolderName || payroll.employee.name,
          beneficiaryAccount: payroll.employee.accountNumber || '',
          paidAt: new Date(),
          paidBy: paidBy || null,
          transactionDate: new Date(),
        },
      });

      return { payroll: updatedPayroll, bank: updatedBank, transaction };
    });
  }

  static async payEmployeeSalary(tenantId: string, data: any) {
    const now = new Date();
    const month = Number(data.month || now.getMonth() + 1);
    const year = Number(data.year || now.getFullYear());

    let payroll = await prisma.payroll.findFirst({
      where: {
        tenantId,
        employeeId: data.employeeId,
        month,
        year,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!payroll) {
      const generated = await this.generateSingleEmployeePayroll(tenantId, {
        employeeId: data.employeeId,
        month,
        year,
      });
      payroll = Array.isArray(generated) ? generated[0] : generated;
    }

    if (!payroll) throw AppError.notFound('Payroll');

    return this.payPayroll(
      tenantId,
      payroll.id,
      data.bankAccountId,
      data.details,
      data.paidBy,
      data.amount
    );
  }

  static async makeEmployeeBankTransaction(tenantId: string, data: any) {
    const employee = await prisma.employee.findFirst({
      where: { id: data.employeeId, tenantId, deletedAt: null },
    });
    if (!employee) throw AppError.notFound('Employee');

    const bank = await prisma.hrBankAccount.findFirst({
      where: { id: data.bankAccountId, tenantId },
    });
    if (!bank) throw AppError.notFound('Bank account');

    const amount = Number(data.amount || 0);
    if (amount <= 0) throw AppError.badRequest('Amount must be positive');

    const direction = data.direction === 'IN' ? 'IN' : 'OUT';
    if (direction === 'OUT' && Number(bank.balance) < amount) {
      throw AppError.badRequest(`Insufficient balance in ${bank.accountName}. Available: ₹${bank.balance}`);
    }

    const newBankBalance = direction === 'IN'
      ? Number(bank.balance) + amount
      : Number(bank.balance) - amount;

    const [updatedBank, transaction] = await prisma.$transaction([
      prisma.hrBankAccount.update({
        where: { id: bank.id },
        data: { balance: newBankBalance },
      }),
      prisma.hrBankTransaction.create({
        data: {
          tenantId,
          bankAccountId: bank.id,
          employeeId: employee.id,
          departmentId: employee.departmentId,
          type: direction === 'IN' ? 'manual_in' : 'manual_out',
          direction,
          category: direction === 'IN' ? 'PAYMENT_IN' : 'PAYMENT_OUT',
          partyName: employee.name,
          details: data.details || (direction === 'IN' ? 'Payment in' : 'Payment out'),
          amount,
          balanceAfter: newBankBalance,
          bankBalanceAfter: newBankBalance,
          beneficiaryName: employee.accountHolderName || employee.name,
          beneficiaryAccount: employee.accountNumber || '',
          paidAt: new Date(),
          paidBy: data.paidBy || null,
          transactionDate: new Date(),
        },
      }),
    ]);

    return { bank: updatedBank, transaction };
  }

  static async recalculateUnsettledPayrollsForStaff(tenantId: string, employeeId: string, attDate?: Date | string) {
    const d = attDate ? new Date(attDate) : new Date();
    const attMonth = d.getUTCMonth() + 1;
    const attYear = d.getUTCFullYear();

    const payrolls = await prisma.payroll.findMany({
      where: {
        tenantId,
        employeeId,
        month: attMonth,
        year: attYear,
      },
    });

    if (payrolls.length === 0) {
      try {
        await this.generateSingleEmployeePayroll(tenantId, { employeeId, month: attMonth, year: attYear });
      } catch {
        // ignore if active cycle is locked
      }
      return;
    }

    for (const payroll of payrolls) {
      try {
        await this.generateSingleEmployeePayroll(tenantId, {
          employeeId,
          month: payroll.month,
          year: payroll.year,
          periodEnd: payroll.periodEnd.toISOString().split('T')[0],
        });
      } catch {
        // ignore
      }
    }
  }

  static async listBankTransactions(tenantId: string, bankAccountId?: string, employeeId?: string) {
    const where: any = { tenantId };
    if (bankAccountId) where.bankAccountId = bankAccountId;
    if (employeeId) where.employeeId = employeeId;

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

  // ==========================================
  // HOLIDAY MANAGEMENT
  // ==========================================
  static async listHolidays(tenantId: string, departmentId?: string, year?: number) {
    const where: any = { tenantId };
    if (departmentId) where.departmentId = departmentId;
    if (year) {
      const yearStart = new Date(Date.UTC(Number(year), 0, 1));
      const yearEnd = new Date(Date.UTC(Number(year), 11, 31, 23, 59, 59));
      where.date = { gte: yearStart, lte: yearEnd };
    }
    return prisma.holiday.findMany({
      where,
      orderBy: { date: 'asc' },
      include: { department: true },
    });
  }

  static async createHoliday(tenantId: string, data: any) {
    const date = new Date(data.date);
    date.setUTCHours(0, 0, 0, 0);
    return prisma.holiday.create({
      data: {
        tenantId,
        name: data.name,
        date,
        departmentId: data.departmentId || null,
        isPaid: data.isPaid !== undefined ? Boolean(data.isPaid) : true,
        description: data.description || null,
      },
    });
  }

  static async deleteHoliday(tenantId: string, id: string) {
    return prisma.holiday.deleteMany({
      where: { id, tenantId },
    });
  }

  // ==========================================
  // LEAVE REQUEST APPROVAL WORKFLOW
  // ==========================================
  static async approveLeaveRequest(tenantId: string, leaveId: string, approvedById: string) {
    const leave = await prisma.leaveRequest.findFirst({
      where: { id: leaveId, tenantId },
      include: { employee: true },
    });
    if (!leave) throw AppError.notFound('Leave request');

    const result = await prisma.$transaction(async (tx) => {
      const updatedLeave = await tx.leaveRequest.update({
        where: { id: leaveId },
        data: {
          status: 'APPROVED',
          approvedById,
          approvedAt: new Date(),
        },
      });

      let attStatus = 'PAID_LEAVE';
      const t = (leave.type || '').toUpperCase();
      if (t.includes('SICK') || t === 'SL') attStatus = 'SICK_LEAVE';
      else if (t.includes('CASUAL') || t === 'CL') attStatus = 'CASUAL_LEAVE';
      else if (t.includes('UNPAID') || t === 'LWP') attStatus = 'UNPAID_LEAVE';
      else if (t.includes('HALF') || t === 'HALF_DAY') attStatus = 'HALF_DAY';

      const start = new Date(leave.startDate);
      const end = new Date(leave.endDate);
      const curr = new Date(start);

      while (curr <= end) {
        const attDate = new Date(curr);
        attDate.setUTCHours(0, 0, 0, 0);

        await tx.attendance.upsert({
          where: {
            employeeId_date: {
              employeeId: leave.employeeId,
              date: attDate,
            },
          },
          create: {
            tenantId,
            employeeId: leave.employeeId,
            date: attDate,
            status: attStatus,
            notes: `Approved Leave: ${leave.reason || leave.type}`,
            markedBy: approvedById,
          },
          update: {
            status: attStatus,
            notes: `Approved Leave: ${leave.reason || leave.type}`,
            markedBy: approvedById,
          },
        });

        curr.setDate(curr.getDate() + 1);
      }

      return updatedLeave;
    });

    await this.recalculateUnsettledPayrollsForStaff(tenantId, leave.employeeId, leave.startDate);
    return result;
  }

  static async rejectLeaveRequest(tenantId: string, leaveId: string) {
    return prisma.leaveRequest.updateMany({
      where: { id: leaveId, tenantId },
      data: { status: 'REJECTED' },
    });
  }

  static async updatePayrollStatus(tenantId: string, payrollId: string, status: string) {
    return prisma.payroll.updateMany({
      where: { id: payrollId, tenantId },
      data: { status },
    });
  }
}
