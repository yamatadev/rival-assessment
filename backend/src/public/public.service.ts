import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface FeedItem {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  content: string;
  coverImageUrl: string | null;
  createdAt: Date;
  author: { id: string; email: string };
  _count: { likes: number; comments: number };
}

export interface FeedResponse {
  blogs: FeedItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PublicBlog {
  id: string;
  title: string;
  slug: string;
  content: string;
  summary: string | null;
  coverImageUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
  author: { id: string; email: string };
  _count: { likes: number; comments: number };
  hasLiked: boolean;
}

@Injectable()
export class PublicService {
  constructor(private readonly prisma: PrismaService) {}

  async getFeed(page: number, limit: number): Promise<FeedResponse> {
    const skip = (page - 1) * limit;

    const [blogs, total] = await Promise.all([
      this.prisma.blog.findMany({
        where: { isPublished: true },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          slug: true,
          summary: true,
          content: true,
          coverImageUrl: true,
          createdAt: true,
          user: { select: { id: true, email: true } },
          _count: { select: { likes: true, comments: true } },
        },
      }),
      this.prisma.blog.count({ where: { isPublished: true } }),
    ]);

    return {
      blogs: blogs.map((b) => ({
        id: b.id,
        title: b.title,
        slug: b.slug,
        summary: b.summary,
        content: b.content,
        coverImageUrl: b.coverImageUrl,
        createdAt: b.createdAt,
        author: b.user,
        _count: b._count,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getBlogBySlug(slug: string, userId?: string): Promise<PublicBlog> {
    const blog = await this.prisma.blog.findUnique({
      where: { slug, isPublished: true },
      include: {
        user: { select: { id: true, email: true } },
        _count: { select: { likes: true, comments: true } },
      },
    });

    if (!blog) throw new NotFoundException('Blog not found');

    let hasLiked = false;
    if (userId) {
      const like = await this.prisma.like.findUnique({
        where: { userId_blogId: { userId, blogId: blog.id } },
      });
      hasLiked = !!like;
    }

    return {
      id: blog.id,
      title: blog.title,
      slug: blog.slug,
      content: blog.content,
      summary: blog.summary,
      coverImageUrl: blog.coverImageUrl,
      createdAt: blog.createdAt,
      updatedAt: blog.updatedAt,
      author: blog.user,
      _count: blog._count,
      hasLiked,
    };
  }
}
