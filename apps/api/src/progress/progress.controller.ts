import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { z } from 'zod';
import { ProgressInputSchema, type ProgressInput } from '@hackaton/shared';
import { PrismaService } from '../prisma/prisma.service';
import { ZodPipe } from '../zod.pipe';

const CreateStudentSchema = z.object({
  name: z.string().min(1),
  courseId: z.string(),
  avatar: z.string().optional(),
});

@Controller()
export class ProgressController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('students')
  createStudent(@Body(new ZodPipe(CreateStudentSchema)) body: z.infer<typeof CreateStudentSchema>) {
    return this.prisma.student.create({ data: body });
  }

  @Get('students/:id/progress')
  studentProgress(@Param('id') id: string) {
    return this.prisma.progress.findMany({ where: { studentId: id }, orderBy: { completedAt: 'asc' } });
  }

  @Post('progress')
  save(@Body(new ZodPipe(ProgressInputSchema)) body: ProgressInput) {
    return this.prisma.progress.create({
      data: { ...body, score: Math.round(body.score), mistakes: Math.round(body.mistakes), timeMs: Math.round(body.timeMs) },
    });
  }

  /** Para el panel del profesor: avance de cada alumno del curso. */
  @Get('courses/:id/progress')
  courseProgress(@Param('id') courseId: string) {
    return this.prisma.student.findMany({
      where: { courseId },
      include: { progress: { orderBy: { completedAt: 'asc' } } },
    });
  }
}
