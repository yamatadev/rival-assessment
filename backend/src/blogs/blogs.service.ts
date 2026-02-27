import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBlogDto } from './dto/create-blog.dto';
import { UpdateBlogDto } from './dto/update-blog.dto';
import { Blog } from '@prisma/client';
import slugify from 'slugify';
import { nanoid } from 'nanoid';

@Injectable()
export class BlogsService {
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue('blog-summary') private readonly summaryQueue: Queue,
    @InjectPinoLogger(BlogsService.name) private readonly logger: PinoLogger,
  ) {}

  async create(userId: string, dto: CreateBlogDto): Promise<Blog> {
    const slug =
      slugify(dto.title, { lower: true, strict: true }) + '-' + nanoid(6);

    const blog = await this.prisma.blog.create({
      data: {
        userId,
        title: dto.title,
        slug,
        content: dto.content,
        isPublished: dto.isPublished ?? false,
        coverImageUrl: dto.coverImageUrl,
      },
    });

    if (blog.isPublished) {
      await this.enqueueSummary(blog.id);
    }

    this.logger.info({ blogId: blog.id, userId }, 'Blog created');
    return blog;
  }

  async findAll(userId: string): Promise<Blog[]> {
    return this.prisma.blog.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, userId: string): Promise<Blog> {
    return this.findOwned(id, userId);
  }

  async update(
    id: string,
    userId: string,
    dto: UpdateBlogDto,
  ): Promise<Blog> {
    const blog = await this.findOwned(id, userId);
    const wasPublished = blog.isPublished;

    const updated = await this.prisma.blog.update({
      where: { id },
      data: dto,
    });

    if (!wasPublished && updated.isPublished) {
      await this.enqueueSummary(id);
    }

    this.logger.info({ blogId: id, userId }, 'Blog updated');
    return updated;
  }

  async remove(id: string, userId: string): Promise<void> {
    await this.findOwned(id, userId);
    await this.prisma.blog.delete({ where: { id } });
    this.logger.info({ blogId: id, userId }, 'Blog deleted');
  }

  private async findOwned(id: string, userId: string): Promise<Blog> {
    const blog = await this.prisma.blog.findUnique({ where: { id } });
    if (!blog) throw new NotFoundException('Blog not found');
    if (blog.userId !== userId) throw new ForbiddenException();
    return blog;
  }

  private async enqueueSummary(blogId: string): Promise<void> {
    await this.summaryQueue.add('generate-summary', { blogId });
    this.logger.info({ blogId }, 'Summary job enqueued');
  }
}
