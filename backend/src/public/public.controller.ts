import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { PublicService, FeedResponse, PublicBlog } from './public.service';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';

type MaybeAuthRequest = Request & {
  user?: { sub: string; email: string };
};

@Controller('public')
export class PublicController {
  constructor(private readonly publicService: PublicService) {}

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @Get('feed')
  async getFeed(
    @Query('page') page = '1',
    @Query('limit') limit = '10',
  ): Promise<FeedResponse> {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    return this.publicService.getFeed(pageNum, limitNum);
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @UseGuards(OptionalJwtAuthGuard)
  @Get('blogs/:slug')
  async getBlogBySlug(
    @Param('slug') slug: string,
    @Req() req: MaybeAuthRequest,
  ): Promise<PublicBlog> {
    return this.publicService.getBlogBySlug(slug, req.user?.sub);
  }
}
