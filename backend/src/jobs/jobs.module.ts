import { Module } from '@nestjs/common';
import { AttemptsModule } from '../modules/attempts/attempts.module';
import { RoomSchedulerJob } from './room-scheduler.job';

@Module({
  imports: [AttemptsModule],
  providers: [RoomSchedulerJob],
})
export class JobsModule {}
