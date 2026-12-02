import { Body, Controller, Get, Param, Post, Put, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { z } from 'zod';
import { RoadmapSchema, SubjectSchema, type Roadmap } from '@hackaton/shared';
import { CoursesService } from './courses.service';
import { ZodPipe } from '../zod.pipe';

const CreateCourseSchema = z.object({
  title: z.string().min(1),
  subject: SubjectSchema,
  teacherName: z.string().min(1),
});

@Controller()
export class CoursesController {
  constructor(private readonly courses: CoursesService) {}

  // ---- Profesor ----
  @Post('courses')
  create(@Body(new ZodPipe(CreateCourseSchema)) body: z.infer<typeof CreateCourseSchema>) {
    return this.courses.create(body);
  }

  @Get('courses')
  list() {
    return this.courses.list();
  }

  @Get('courses/:id')
  get(@Param('id') id: string) {
    return this.courses.get(id);
  }

  @Post('courses/:id/document')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 20 * 1024 * 1024 } }))
  upload(@Param('id') id: string, @UploadedFile() file: Express.Multer.File) {
    return this.courses.uploadDocument(id, file);
  }

  @Put('courses/:id/roadmap')
  updateRoadmap(@Param('id') id: string, @Body(new ZodPipe(RoadmapSchema)) roadmap: Roadmap) {
    return this.courses.updateRoadmap(id, roadmap);
  }

  @Post('courses/:id/publish')
  publish(@Param('id') id: string) {
    return this.courses.publish(id);
  }

  // ---- Alumno ----
  @Get('join/:code')
  join(@Param('code') code: string) {
    return this.courses.findByJoinCode(code);
  }

  @Get('games/:id')
  game(@Param('id') id: string) {
    return this.courses.getGame(id);
  }
}
