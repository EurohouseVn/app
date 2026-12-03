import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import type { JwtUser } from '../../auth/current-user.decorator';
import { buildDailyDigest, normalizePreferences, type NotificationPreferences } from './daily-digest';

export interface CreateNotificationInput {
  userId: string;
  title: string;
  body: string;
  type: string;
  refId?: string;
}

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async createNotification(input: CreateNotificationInput) {
    return this.prisma.notification.create({
      data: {
        userId: input.userId,
        title: input.title,
        body: input.body,
        type: input.type,
        refId: input.refId ?? null,
      },
    });
  }

  async listUserNotifications(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async markAsRead(id: string, userId: string) {
    await this.prisma.notification.updateMany({
      where: { id, userId },
      data: { read: true },
    });
    return { success: true };
  }

  async markAllAsRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, read: false },
      data: { read: true },
    });
    return { success: true };
  }

  async getPreferences(userId: string): Promise<NotificationPreferences> {
    const row = await this.prisma.notificationPreference.findUnique({ where: { userId } });
    return normalizePreferences(row);
  }

  async updatePreferences(userId: string, body: unknown): Promise<NotificationPreferences> {
    const current = await this.getPreferences(userId);
    const source = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
    const next = normalizePreferences({
      reminders: typeof source.reminders === 'boolean' ? source.reminders : current.reminders,
      promos: typeof source.promos === 'boolean' ? source.promos : current.promos,
      attendance: typeof source.attendance === 'boolean' ? source.attendance : current.attendance,
    });
    await this.prisma.notificationPreference.upsert({ where: { userId }, create: { userId, ...next }, update: next });
    return next;
  }

  /** Nội dung thông báo cho hôm nay; app đặt lịch báo trên máy theo kết quả này mỗi lần mở. */
  async dailyDigest(user: JwtUser, now: Date = new Date()) {
    const prefs = await this.getPreferences(user.sub);
    const organizationId = user.organizationId ?? null;
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const audience = user.role === 'NPP' || user.role === 'DAILY' ? 'NPP_DEALER' : 'WORKER';

    const dueReminders = prefs.reminders && organizationId
      ? await this.prisma.workshopReminder.findMany({
          where: { organizationId, completedAt: null, dueAt: { lt: endOfDay } },
          orderBy: { dueAt: 'asc' },
          take: 20,
          select: { title: true },
        })
      : [];
    const unfinishedProjects = prefs.reminders
      ? await this.prisma.project.findMany({
          where: {
            status: { in: ['IN_PROGRESS', 'OPEN'] },
            OR: [{ ownerId: user.sub }, ...(organizationId ? [{ organizationId }] : [])],
          },
          orderBy: [{ status: 'desc' }, { updatedAt: 'asc' }],
          take: 3,
          select: { name: true, status: true },
        })
      : [];
    const promotions = prefs.promos
      ? await this.prisma.promotion.findMany({
          where: {
            active: true,
            targetAudience: { in: [audience, 'ALL'] },
            AND: [{ OR: [{ startDate: null }, { startDate: { lte: now } }] }, { OR: [{ endDate: null }, { endDate: { gte: now } }] }],
          },
          orderBy: { sortOrder: 'asc' },
          take: 3,
          select: { title: true },
        })
      : [];
    let attendanceMarkedToday: boolean | null = null;
    if (prefs.attendance && organizationId) {
      const workers = await this.prisma.workshopWorker.count({ where: { organizationId } });
      if (workers > 0) {
        const marked = await this.prisma.workshopAttendance.count({ where: { organizationId, workDate: { gte: startOfDay, lt: endOfDay } } });
        attendanceMarkedToday = marked > 0;
      }
    }

    return {
      generatedAt: now.toISOString(),
      preferences: prefs,
      items: buildDailyDigest({ prefs, dueReminders, unfinishedProjects, promotions, attendanceMarkedToday }),
    };
  }
}
