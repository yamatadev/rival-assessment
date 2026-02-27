import {
  Controller,
  Post,
  Delete,
  Param,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { LikesService } from './likes.service';

type AuthRequest = Request & { user: { sub: string } };

@UseGuards(JwtAuthGuard)
@Controller('blogs')
export class LikesController {
  constructor(private readonly likesService: LikesService) {}

  @Post(':id/like')
  @HttpCode(HttpStatus.OK)
  async like(
    @Param('id') blogId: string,
    @Req() req: AuthRequest,
  ): Promise<{ liked: boolean; likeCount: number }> {
    return this.likesService.like(blogId, req.user.sub);
  }

  @Delete(':id/like')
  @HttpCode(HttpStatus.OK)
  async unlike(
    @Param('id') blogId: string,
    @Req() req: AuthRequest,
  ): Promise<{ liked: boolean; likeCount: number }> {
    return this.likesService.unlike(blogId, req.user.sub);
  }
}
