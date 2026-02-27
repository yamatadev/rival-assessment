import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class LikesService {
  constructor(private readonly prisma: PrismaService) {}

  async like(
    blogId: string,
    userId: string,
  ): Promise<{ liked: boolean; likeCount: number }> {
    const blog = await this.prisma.blog.findUnique({ where: { id: blogId } });
    if (!blog) throw new NotFoundException('Blog not found');

    try {
      await this.prisma.like.create({ data: { blogId, userId } });
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        throw new ConflictException('Already liked');
      }
      throw e;
    }

    const likeCount = await this.prisma.like.count({ where: { blogId } });
    return { liked: true, likeCount };
  }

  async unlike(
    blogId: string,
    userId: string,
  ): Promise<{ liked: boolean; likeCount: number }> {
    const like = await this.prisma.like.findUnique({
      where: { userId_blogId: { userId, blogId } },
    });
    if (!like) throw new NotFoundException('Like not found');

    await this.prisma.like.delete({
      where: { userId_blogId: { userId, blogId } },
    });

    const likeCount = await this.prisma.like.count({ where: { blogId } });
    return { liked: false, likeCount };
  }
}
