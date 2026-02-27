import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Job } from 'bullmq';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { PrismaService } from '../prisma/prisma.service';

interface SummaryJobData {
  blogId: string;
}

@Processor('blog-summary')
@Injectable()
export class SummaryProcessor extends WorkerHost {
  constructor(
    private readonly prisma: PrismaService,
    @InjectPinoLogger(SummaryProcessor.name)
    private readonly logger: PinoLogger,
  ) {
    super();
  }

  async process(job: Job<SummaryJobData>): Promise<void> {
    const { blogId } = job.data;
    this.logger.info({ blogId }, 'Generating blog summary');

    const blog = await this.prisma.blog.findUnique({ where: { id: blogId } });
    if (!blog) {
      this.logger.warn({ blogId }, 'Blog not found for summary generation');
      return;
    }

    const summary = blog.content.replace(/\s+/g, ' ').trim().substring(0, 200);
    await this.prisma.blog.update({
      where: { id: blogId },
      data: { summary },
    });

    this.logger.info({ blogId }, 'Blog summary generated');
  }
}
