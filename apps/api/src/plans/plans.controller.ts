import { Body, Controller, UseGuards, Delete, Get, Param, Post, Put, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { z } from 'zod';
import { AdventureSchema, SubjectSchema, type Adventure } from '@hackaton/shared';
import { PlansService } from './plans.service';
import { ZodPipe } from '../zod.pipe';
import { TeacherGuard } from '../teacher/teacher.guard';

const CreatePlanSchema = z.object({ subject: SubjectSchema, goal: z.string().max(1000).default('') });

/** Vista del profesor: rutas de aprendizaje por materia. */
@Controller()
@UseGuards(TeacherGuard)
export class PlansController {
  constructor(private readonly plans: PlansService) {}

  @Post('students/:studentId/plans')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 20 * 1024 * 1024 } }))
  create(
    @Param('studentId') studentId: string,
    @Body(new ZodPipe(CreatePlanSchema)) body: z.infer<typeof CreatePlanSchema>,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.plans.create(studentId, body.subject, body.goal, file);
  }

  @Get('plans/:id')
  get(@Param('id') id: string) {
    return this.plans.get(id);
  }

  @Put('plans/:id/adventure')
  updateAdventure(@Param('id') id: string, @Body(new ZodPipe(AdventureSchema)) adventure: Adventure) {
    return this.plans.updateAdventure(id, adventure);
  }

  @Post('plans/:id/regenerate')
  regenerate(@Param('id') id: string) {
    return this.plans.regenerate(id);
  }

  @Post('plans/:id/publish')
  publish(@Param('id') id: string) {
    return this.plans.publish(id);
  }

  @Delete('plans/:id')
  remove(@Param('id') id: string) {
    return this.plans.remove(id);
  }
}
