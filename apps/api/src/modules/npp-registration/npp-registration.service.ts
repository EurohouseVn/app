import { BadRequestException, HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { randomInt } from 'node:crypto';
import { allowedModuleKeysForRole } from '@eurohouse/types';
import { PrismaService } from '../../prisma/prisma.service';
import { normalizeOptionalIdentities } from '../../auth/identity-normalization';

/** Tối đa hồ sơ chờ duyệt cùng lúc: chặn spam làm đầy hàng chờ. */
export const MAX_PENDING_REGISTRATIONS = 300;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export type NppRegistrationInput = {
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  password: string;
  province?: string;
  address?: string;
  /** Ô bẫy bot: người thật không thấy nên để trống. */
  website?: string;
};

export type NppRegistrationStatus = 'PENDING' | 'REJECTED';

export type NppRegistrationItem = {
  userId: string;
  organizationId: string | null;
  code: string;
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  province: string;
  address: string;
  status: NppRegistrationStatus;
  rejectReason: string;
  createdAt: string;
  reviewedAt: string | null;
};

function generateCode() {
  let suffix = '';
  for (let i = 0; i < 6; i += 1) suffix += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return `NPP-${suffix}`;
}

@Injectable()
export class NppRegistrationService {
  constructor(private readonly prisma: PrismaService) {}

  async register(input: NppRegistrationInput): Promise<{ code: string; status: 'PENDING'; message: string }> {
    if (input.website && String(input.website).trim()) throw new BadRequestException('REGISTRATION_REJECTED');
    const businessName = String(input.businessName ?? '').trim();
    const contactName = String(input.contactName ?? '').trim();
    const password = String(input.password ?? '');
    if (!businessName) throw new BadRequestException('NPP_NAME_REQUIRED');
    if (!contactName) throw new BadRequestException('CONTACT_NAME_REQUIRED');
    if (!String(input.email ?? '').trim()) throw new BadRequestException('EMAIL_REQUIRED');
    if (!String(input.phone ?? '').trim()) throw new BadRequestException('PHONE_REQUIRED');
    if (password.length < 8) throw new BadRequestException('PASSWORD_TOO_SHORT');

    let identities: { emailNormalized?: string; phoneNormalized?: string };
    try {
      identities = normalizeOptionalIdentities(input.email, input.phone);
    } catch (error) {
      throw new BadRequestException((error as Error).message);
    }
    const emailNormalized = identities.emailNormalized!;
    const phoneNormalized = identities.phoneNormalized!;

    if (await this.prisma.user.findFirst({ where: { emailNormalized }, select: { id: true } })) {
      throw new BadRequestException('EMAIL_ALREADY_USED');
    }
    if (await this.prisma.user.findFirst({ where: { phoneNormalized }, select: { id: true } })) {
      throw new BadRequestException('PHONE_ALREADY_USED');
    }
    const pending = await this.prisma.user.count({ where: { role: 'NPP', approvalStatus: 'PENDING' } });
    if (pending >= MAX_PENDING_REGISTRATIONS) throw new HttpException('REGISTRATION_QUEUE_FULL', HttpStatus.TOO_MANY_REQUESTS);

    let code = generateCode();
    for (let attempt = 0; attempt < 8 && (await this.prisma.organization.findUnique({ where: { code } })); attempt += 1) {
      code = generateCode();
    }
    const passwordHash = await bcrypt.hash(password, 10);
    await this.prisma.$transaction(async (tx) => {
      const organization = await tx.organization.create({
        data: {
          code,
          name: businessName,
          type: 'NPP',
          shortLabel: code,
          phone: String(input.phone).trim(),
          address: input.address?.trim() || null,
          province: input.province?.trim() || null,
          email: emailNormalized,
        },
      });
      await tx.user.create({
        data: {
          email: emailNormalized,
          emailNormalized,
          phone: String(input.phone).trim(),
          phoneNormalized,
          displayName: contactName,
          passwordHash,
          role: 'NPP',
          organizationId: organization.id,
          jobTitle: 'Tài khoản NPP',
          moduleAccess: JSON.stringify(allowedModuleKeysForRole('NPP')),
          approvalStatus: 'PENDING',
          verifiedAt: null,
        },
      });
    });
    return { code, status: 'PENDING', message: 'Đã gửi hồ sơ. Công ty sẽ duyệt và thông báo cho bạn; chưa duyệt thì chưa đăng nhập được.' };
  }

  async list(status: NppRegistrationStatus | 'ALL' = 'PENDING'): Promise<NppRegistrationItem[]> {
    const statuses = status === 'ALL' ? ['PENDING', 'REJECTED'] : [status];
    const users = await this.prisma.user.findMany({
      where: { role: 'NPP', approvalStatus: { in: statuses } },
      include: { organization: true },
      orderBy: { createdAt: 'asc' },
    });
    return (users as any[]).map((user) => ({
      userId: user.id,
      organizationId: user.organizationId ?? null,
      code: user.organization?.code ?? '',
      businessName: user.organization?.name ?? '',
      contactName: user.displayName,
      email: user.emailNormalized ?? user.email ?? '',
      phone: user.phoneNormalized ?? user.phone ?? '',
      province: user.organization?.province ?? '',
      address: user.organization?.address ?? '',
      status: user.approvalStatus as NppRegistrationStatus,
      rejectReason: user.approvalReason ?? '',
      createdAt: new Date(user.createdAt).toISOString(),
      reviewedAt: user.approvalReviewedAt ? new Date(user.approvalReviewedAt).toISOString() : null,
    }));
  }

  private async findOpen(userId: string) {
    const user = await this.prisma.user.findFirst({ where: { id: userId, role: 'NPP', approvalStatus: { in: ['PENDING', 'REJECTED'] } } });
    if (!user) throw new NotFoundException('NPP_REGISTRATION_NOT_FOUND');
    return user as any;
  }

  async approve(userId: string, reviewerId: string) {
    const user = await this.findOpen(userId);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { approvalStatus: null, approvalReason: null, approvalReviewedAt: new Date(), approvalReviewedById: reviewerId, verifiedAt: new Date() },
    });
    return { userId: user.id, status: 'APPROVED' as const };
  }

  async reject(userId: string, reviewerId: string, reason: string) {
    const cleanReason = String(reason ?? '').trim();
    if (!cleanReason) throw new BadRequestException('REJECT_REASON_REQUIRED');
    const user = await this.findOpen(userId);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { approvalStatus: 'REJECTED', approvalReason: cleanReason.slice(0, 500), approvalReviewedAt: new Date(), approvalReviewedById: reviewerId, verifiedAt: null },
    });
    return { userId: user.id, status: 'REJECTED' as const };
  }
}
