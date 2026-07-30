import { prisma } from '../../shared/database/prisma';
import { AppError } from '../../shared/utils/errors';

export class HrService {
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
  static async listRoles(tenantId: string) {
    return prisma.role.findMany({
      where: {
        OR: [{ tenantId }, { tenantId: null, isSystem: true }],
      },
      orderBy: { name: 'asc' },
    });
  }

  static async createRole(tenantId: string, data: any) {
    const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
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
      const count = await prisma.employee.count({ where: { tenantId } });
      employeeCode = `EMP-${(count + 1).toString().padStart(3, '0')}`;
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
        where: { id: roleId, OR: [{ tenantId }, { tenantId: null }] }
      });
      if (!existingRole) roleId = null;
    }

    if (!roleId && data.roleName) {
      const role = await prisma.role.findFirst({
        where: {
          name: data.roleName,
          OR: [{ tenantId }, { tenantId: null }]
        }
      });
      if (role) roleId = role.id;
    }

    const salary = data.salary ? Number(data.salary) : 0;
    const dailyWorkHours = data.dailyWorkHours ? Number(data.dailyWorkHours) : 8.0;

    return prisma.employee.create({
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
        tenantId,
      },
      include: {
        department: true,
        designation: true,
        role: true,
      }
    });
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
  static async listAttendance(tenantId: string, employeeId?: string, startDate?: string, endDate?: string) {
    const where: any = { tenantId };
    if (employeeId) where.employeeId = employeeId;
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate);
    }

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

  static async generatePayroll(tenantId: string, data: { employeeId: string; month: number; year: number }) {
    const { employeeId, month, year } = data;
    const employee = await prisma.employee.findFirst({
      where: { id: employeeId, tenantId },
      include: { department: true },
    });
    if (!employee) throw AppError.notFound('Employee');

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
    const absentDeduction = (absentDays * dailyRate) + (halfDays * dailyRate * 0.5);

    const totalDeductions = absentDeduction + paidLeaveDeductions + totalFineDeductions;
    const grossSalary = baseSalary + totalOvertimeAmount;

    // Advance Deduction calculation
    const activeAdvance = Number(employee.advanceBalance || 0);
    let netBeforeAdvance = grossSalary - totalDeductions;
    if (netBeforeAdvance < 0) netBeforeAdvance = 0;

    const advanceDeducted = Math.min(activeAdvance, netBeforeAdvance);
    const finalNetSalary = Math.max(0, netBeforeAdvance - advanceDeducted);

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
        advanceDeducted,
        netSalary: finalNetSalary,
        status: 'PENDING',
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
        advanceDeducted,
        netSalary: finalNetSalary,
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
      const remainingAdvance = Math.max(0, Number(employee.advanceBalance || 0) - advanceDeducted);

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
            partyName: employee.name,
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
