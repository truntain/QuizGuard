import { forwardRef, Module } from '@nestjs/common';
import { AttemptsModule } from '../attempts/attempts.module';
import { RoomsController } from './rooms.controller';
import { RoomsService } from './rooms.service';

@Module({
  imports: [forwardRef(() => AttemptsModule)],
  controllers: [RoomsController],
  providers: [RoomsService],
  exports: [RoomsService],
})
export class RoomsModule {}
