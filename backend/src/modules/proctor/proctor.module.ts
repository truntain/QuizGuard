import { forwardRef, Module } from '@nestjs/common';
import { AttemptsModule } from '../attempts/attempts.module';
import { AuthModule } from '../auth/auth.module';
import { ProctorController } from './proctor.controller';
import { ProctorGateway } from './proctor.gateway';
import { ProctorService } from './proctor.service';

@Module({
  imports: [AuthModule, forwardRef(() => AttemptsModule)],
  controllers: [ProctorController],
  providers: [ProctorService, ProctorGateway],
  exports: [ProctorService, ProctorGateway],
})
export class ProctorModule {}
