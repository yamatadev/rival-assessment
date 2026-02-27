import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { BlogsService } from './blogs.service';
import { BlogsController } from './blogs.controller';
import { SummaryProcessor } from './summary.processor';

@Module({
  imports: [BullModule.registerQueue({ name: 'blog-summary' })],
  controllers: [BlogsController],
  providers: [BlogsService, SummaryProcessor],
})
export class BlogsModule {}
