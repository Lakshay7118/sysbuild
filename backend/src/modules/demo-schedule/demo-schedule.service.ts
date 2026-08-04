import { prisma } from '../../shared/database/prisma';
import { CreateDemoScheduleInput, DemoSchedulePaginationQuery } from './demo-schedule.schema';

export class DemoScheduleService {
  /**
   * Create a new product demo schedule booking in PostgreSQL
   */
  async createDemoSchedule(data: CreateDemoScheduleInput) {
    const userEmail = data.email.toLowerCase().trim();

    // Check if there is an active (unconducted) demo schedule for this user
    const existingSchedule = await prisma.demoSchedule.findFirst({
      where: {
        email: { equals: userEmail, mode: 'insensitive' },
        status: { notIn: ['CONDUCTED', 'COMPLETED', 'CANCELLED'] },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (existingSchedule) {
      // If rescheduled on the SAME DAY: update the existing meeting record
      if (existingSchedule.scheduledDate === data.scheduledDate) {
        const updated = await prisma.demoSchedule.update({
          where: { id: existingSchedule.id },
          data: {
            fullName: data.fullName || existingSchedule.fullName,
            companyName: data.companyName !== undefined ? data.companyName : existingSchedule.companyName,
            phone: data.phone !== undefined ? data.phone : existingSchedule.phone,
            scheduledTime: data.scheduledTime,
            timezone: data.timezone || existingSchedule.timezone,
            status: 'SCHEDULED',
          },
        });
        return updated;
      }
    }

    // If rescheduled on a DIFFERENT DAY (next day/future date) or no active meeting exists: create new meeting
    const schedule = await prisma.demoSchedule.create({
      data: {
        fullName: data.fullName,
        companyName: data.companyName || null,
        email: userEmail,
        phone: data.phone || null,
        scheduledDate: data.scheduledDate,
        scheduledTime: data.scheduledTime,
        timezone: data.timezone || 'Sydney NSW (AEST)',
        status: 'SCHEDULED',
      },
    });

    return schedule;
  }

  /**
   * Fetch paginated demo schedules for Super Admin
   */
  async getDemoSchedules(query: DemoSchedulePaginationQuery) {
    const page = Math.max(1, parseInt(query.page as any, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(query.limit as any, 10) || 20));
    const search = query.search;
    const status = query.status;
    const sortBy = query.sortBy || 'createdAt';
    const sortOrder = query.sortOrder === 'asc' ? 'asc' : 'desc';
    const skip = (page - 1) * limit;

    const where: any = {};

    if (status && status !== 'ALL') {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { companyName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
        { scheduledDate: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [schedules, total] = await Promise.all([
      prisma.demoSchedule.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      prisma.demoSchedule.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      data: schedules,
      meta: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }
}
