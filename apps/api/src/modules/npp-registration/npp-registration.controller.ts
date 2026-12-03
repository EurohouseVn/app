import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { ModuleGuard } from '../../auth/module.guard';
import { CeoOnly } from '../../auth/module.decorator';
import { CurrentUser, type JwtUser } from '../../auth/current-user.decorator';
import { NppRegistrationService, type NppRegistrationInput, type NppRegistrationStatus } from './npp-registration.service';

@Controller()
export class NppRegistrationController {
  constructor(private readonly service: NppRegistrationService) {}

  /** Công khai: NPP tự đăng ký, tối đa 3 lần / 10 phút / IP. */
  @Post('auth/register-npp')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 3, ttl: 600_000 } })
  register(@Body() body: NppRegistrationInput) {
    return this.service.register(body ?? ({} as NppRegistrationInput));
  }

  /** Web Admin: danh sách hồ sơ NPP chờ duyệt (hoặc đã từ chối). */
  @Get('admin/npp-registrations')
  @UseGuards(JwtAuthGuard, ModuleGuard)
  @CeoOnly()
  list(@Query('status') status?: string) {
    const normalized = status === 'REJECTED' || status === 'ALL' ? (status as NppRegistrationStatus | 'ALL') : 'PENDING';
    return this.service.list(normalized);
  }

  @Post('admin/npp-registrations/:userId/approve')
  @UseGuards(JwtAuthGuard, ModuleGuard)
  @CeoOnly()
  approve(@Param('userId') userId: string, @CurrentUser() user: JwtUser) {
    return this.service.approve(userId, user.sub);
  }

  @Post('admin/npp-registrations/:userId/reject')
  @UseGuards(JwtAuthGuard, ModuleGuard)
  @CeoOnly()
  reject(@Param('userId') userId: string, @CurrentUser() user: JwtUser, @Body() body: { reason?: string }) {
    return this.service.reject(userId, user.sub, body?.reason ?? '');
  }
}
