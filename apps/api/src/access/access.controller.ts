import { Body, Controller, Get, NotFoundException, Param, Post } from '@nestjs/common';
import { ProgressInputSchema, type ProgressInput } from '@hackaton/shared';
import { PrismaService } from '../prisma/prisma.service';
import { ZodPipe } from '../zod.pipe';

/** Vista del alumno: todo se accede con su código; solo ve rutas publicadas. */
@Controller('access')
export class AccessController {
  constructor(private readonly prisma: PrismaService) {}

  private async studentByCode(code: string) {
    const student = await this.prisma.student.findUnique({ where: { accessCode: code.trim().toUpperCase() } });
    if (!student) throw new NotFoundException('Código no válido');
    return student;
  }

  @Get(':code')
  async home(@Param('code') code: string) {
    const student = await this.studentByCode(code);
    const [plans, progress] = await Promise.all([
      this.prisma.plan.findMany({
        where: { studentId: student.id, status: 'PUBLISHED' },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          subject: true,
          roadmap: true,
          adventure: true,
          games: {
            select: { id: true, moduleIndex: true, lessonIndex: true, kind: true, status: true },
            orderBy: [{ moduleIndex: 'asc' }, { lessonIndex: 'asc' }],
          },
        },
      }),
      this.prisma.progress.findMany({ where: { studentId: student.id }, orderBy: { completedAt: 'asc' } }),
    ]);
    const { id, name, avatar, grade, supports } = student;
    return { student: { id, name, avatar, grade, supports }, plans, progress };
  }

  @Get(':code/games/:gameId')
  async game(@Param('code') code: string, @Param('gameId') gameId: string) {
    const student = await this.studentByCode(code);
    const game = await this.prisma.game.findFirst({
      where: { id: gameId, plan: { studentId: student.id, status: 'PUBLISHED' } },
    });
    if (!game) throw new NotFoundException('Juego no encontrado');
    return game;
  }

  @Post('progress')
  async save(@Body(new ZodPipe(ProgressInputSchema)) body: ProgressInput) {
    const student = await this.studentByCode(body.accessCode);
    const game = await this.prisma.game.findFirst({ where: { id: body.gameId, plan: { studentId: student.id } } });
    if (!game) throw new NotFoundException('Juego no encontrado');
    return this.prisma.progress.create({
      data: {
        studentId: student.id,
        gameId: game.id,
        score: Math.round(body.score),
        mistakes: Math.round(body.mistakes),
        timeMs: Math.round(body.timeMs),
      },
    });
  }
}
