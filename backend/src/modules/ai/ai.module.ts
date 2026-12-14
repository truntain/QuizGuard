import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AiController } from './ai.controller';
import { AiGateway } from './ai.gateway';
import { AiQueueService } from './ai-queue.service';
import { AiService } from './ai.service';

@Module({
  imports: [JwtModule.register({})],
  controllers: [AiController],
  providers: [AiService, AiGateway, AiQueueService],
  exports: [AiService],
})
export class AiModule {}
