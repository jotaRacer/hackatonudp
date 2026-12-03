import { Body, Controller, UseGuards, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { StudentInputSchema, type StudentInput } from '@hackaton/shared';
import { StudentsService } from './students.service';
import { ZodPipe } from '../zod.pipe';
import { TeacherGuard } from '../teacher/teacher.guard';

/** Vista del profesor: gestión de alumnos. */
@Controller('students')
@UseGuards(TeacherGuard)
export class StudentsController {
  constructor(private readonly students: StudentsService) {}

  @Get()
  list() {
    return this.students.list();
  }

  @Post()
  create(@Body(new ZodPipe(StudentInputSchema)) body: StudentInput) {
    return this.students.create(body);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.students.get(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body(new ZodPipe(StudentInputSchema.partial())) body: Partial<StudentInput>) {
    return this.students.update(id, body);
  }

  @Post(':id/regenerate-code')
  regenerateCode(@Param('id') id: string) {
    return this.students.regenerateCode(id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.students.remove(id);
  }
}
