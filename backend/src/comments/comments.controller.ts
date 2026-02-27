import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CommentsService, CommentWithAuthor } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';

type AuthRequest = Request & { user: { sub: string } };

@Controller('blogs')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @UseGuards(JwtAuthGuard)
  @Post(':id/comments')
  async create(
    @Param('id') blogId: string,
    @Body() dto: CreateCommentDto,
    @Req() req: AuthRequest,
  ): Promise<CommentWithAuthor> {
    return this.commentsService.create(blogId, req.user.sub, dto);
  }

  @Get(':id/comments')
  async findAll(
    @Param('id') blogId: string,
  ): Promise<CommentWithAuthor[]> {
    return this.commentsService.findAll(blogId);
  }
}
