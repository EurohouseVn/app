import { Module } from '@nestjs/common';
import { NppRegistrationController } from './npp-registration.controller';
import { NppRegistrationService } from './npp-registration.service';

@Module({
  controllers: [NppRegistrationController],
  providers: [NppRegistrationService],
})
export class NppRegistrationModule {}
