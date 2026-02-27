import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BlogsService } from './blogs.service';
import { CreateBlogDto } from './dto/create-blog.dto';
import { UpdateBlogDto } from './dto/update-blog.dto';
import { Blog } from '@prisma/client';

type AuthRequest = Request & { user: { sub: string; email: string } };

@UseGuards(JwtAuthGuard)
@Controller('blogs')
export class BlogsController {
  constructor(private readonly blogsService: BlogsService) {}

  @Post()
  async create(
    @Body() dto: CreateBlogDto,
    @Req() req: AuthRequest,
  ): Promise<Blog> {
    return this.blogsService.create(req.user.sub, dto);
  }

  @Get()
  async findAll(@Req() req: AuthRequest): Promise<Blog[]> {
    return this.blogsService.findAll(req.user.sub);
  }

  @Get(':id')
  async findOne(
    @Param('id') id: string,
    @Req() req: AuthRequest,
  ): Promise<Blog> {
    return this.blogsService.findOne(id, req.user.sub);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateBlogDto,
    @Req() req: AuthRequest,
  ): Promise<Blog> {
    return this.blogsService.update(id, req.user.sub, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id') id: string,
    @Req() req: AuthRequest,
  ): Promise<void> {
    return this.blogsService.remove(id, req.user.sub);
  }
}
