import { prisma } from '../../shared/database/prisma';
import { hashPassword, AppError } from '../../shared/utils';
import { Prisma } from '@prisma/client';
import { DemoScheduleService } from '../demo-schedule/demo-schedule.service';

const demoScheduleService = new DemoScheduleService();

export class SignupService {
  static async createVisitorSignup(
    data: { fullName: string; companyName?: string; email: string; phone?: string; password?: string; demoDate?: string; demoTime?: string },
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    const { fullName, companyName, email, phone, password, demoDate, demoTime } = data;

    // If demoDate and demoTime are provided, persist a DemoSchedule entry using reschedule rules
    if (demoDate && demoTime) {
      await demoScheduleService.createDemoSchedule({
        fullName,
        companyName: companyName || null,
        email,
        phone: phone || null,
        scheduledDate: demoDate,
        scheduledTime: demoTime,
        timezone: 'Sydney NSW (AEST)',
      });
    }

    const existing = await prisma.visitorSignup.findUnique({ where: { email } });
    if (existing) {
      const passwordHash = password ? await hashPassword(password) : existing.passwordHash;
      const updated = await prisma.visitorSignup.update({
        where: { email },
        data: {
          fullName,
          companyName: companyName || existing.companyName,
          phone: phone || existing.phone,
          passwordHash,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        },
        select: {
          id: true,
          fullName: true,
          companyName: true,
          email: true,
          phone: true,
          status: true,
          source: true,
          createdAt: true,
          updatedAt: true,
        },
      });
      return updated;
    }

    const passwordHash = password ? await hashPassword(password) : await hashPassword('VisitorPassword@123');

    const signup = await prisma.visitorSignup.create({
      data: {
        fullName,
        companyName: companyName || null,
        email,
        phone: phone || null,
        passwordHash,
        status: 'REGISTERED',
        source: 'Landing Page',
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      },
      select: {
        id: true,
        fullName: true,
        companyName: true,
        email: true,
        phone: true,
        status: true,
        source: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return signup;
  }

  static async getVisitorSignups(filters: {
    page: number;
    limit: number;
    search?: string;
    status?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const skip = (filters.page - 1) * filters.limit;

    const where: Prisma.VisitorSignupWhereInput = {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.search
        ? {
            OR: [
              { fullName: { contains: filters.search, mode: 'insensitive' } },
              { companyName: { contains: filters.search, mode: 'insensitive' } },
              { email: { contains: filters.search, mode: 'insensitive' } },
              { phone: { contains: filters.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.VisitorSignupOrderByWithRelationInput = {
      [filters.sortBy || 'createdAt']: filters.sortOrder || 'desc',
    };

    const [data, total] = await Promise.all([
      prisma.visitorSignup.findMany({
        where,
        skip,
        take: filters.limit,
        orderBy,
        select: {
          id: true,
          fullName: true,
          companyName: true,
          email: true,
          phone: true,
          status: true,
          source: true,
          ipAddress: true,
          userAgent: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.visitorSignup.count({ where }),
    ]);

    return { data, total, page: filters.page, limit: filters.limit };
  }
}
