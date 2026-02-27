import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCommentDto } from './dto/create-comment.dto';

export interface CommentWithAuthor {
  id: string;
  content: string;
  createdAt: Date;
  author: { id: string; email: string };
}

@Injectable()
export class CommentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    blogId: string,
    userId: string,
    dto: CreateCommentDto,
  ): Promise<CommentWithAuthor> {
    const blog = await this.prisma.blog.findUnique({ where: { id: blogId } });
    if (!blog) throw new NotFoundException('Blog not found');

    const comment = await this.prisma.comment.create({
      data: { blogId, userId, content: dto.content },
      include: { user: { select: { id: true, email: true } } },
    });

    return {
      id: comment.id,
      content: comment.content,
      createdAt: comment.createdAt,
      author: comment.user,
    };
  }

  async findAll(blogId: string): Promise<CommentWithAuthor[]> {
    const comments = await this.prisma.comment.findMany({
      where: { blogId },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { id: true, email: true } } },
    });

    return comments.map((c) => ({
      id: c.id,
      content: c.content,
      createdAt: c.createdAt,
      author: c.user,
    }));
  }
}
