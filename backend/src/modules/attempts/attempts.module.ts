import { forwardRef, Module } from '@nestjs/common';
import { ProctorModule } from '../proctor/proctor.module';
import { AttemptsController } from './attempts.controller';
import { AttemptsService } from './attempts.service';

@Module({
  imports: [forwardRef(() => ProctorModule)],
  controllers: [AttemptsController],
  providers: [AttemptsService],
  exports: [AttemptsService],
})
export class AttemptsModule {}
