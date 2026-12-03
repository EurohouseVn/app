import { Body, Controller, Get, Param, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { CurrentUser, type JwtUser } from '../../auth/current-user.decorator';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly service: NotificationsService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  listMyNotifications(@CurrentUser() user: JwtUser) {
    return this.service.listUserNotifications(user.sub);
  }

  @Get('preferences')
  @UseGuards(JwtAuthGuard)
  preferences(@CurrentUser() user: JwtUser) {
    return this.service.getPreferences(user.sub);
  }

  @Put('preferences')
  @UseGuards(JwtAuthGuard)
  updatePreferences(@CurrentUser() user: JwtUser, @Body() body: unknown) {
    return this.service.updatePreferences(user.sub, body);
  }

  @Get('daily-digest')
  @UseGuards(JwtAuthGuard)
  dailyDigest(@CurrentUser() user: JwtUser) {
    return this.service.dailyDigest(user);
  }

  @Patch(':id/read')
  @UseGuards(JwtAuthGuard)
  markAsRead(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    return this.service.markAsRead(id, user.sub);
  }

  @Post('read-all')
  @UseGuards(JwtAuthGuard)
  markAllAsRead(@CurrentUser() user: JwtUser) {
    return this.service.markAllAsRead(user.sub);
  }
}
