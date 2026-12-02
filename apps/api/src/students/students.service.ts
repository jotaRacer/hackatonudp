import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { StudentInput } from '@hackaton/shared';
import { PrismaService } from '../prisma/prisma.service';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sin 0/O ni 1/I para que el niño no se confunda

@Injectable()
export class StudentsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Tarjetas del panel: alumno + resumen de cada plan. */
  async list() {
    const students = await this.prisma.student.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        plans: { select: { id: true, subject: true, status: true, games: { select: { id: true } } } },
        progress: { select: { gameId: true, completedAt: true } },
      },
    });
    return students.map(({ plans, progress, ...s }) => {
      const done = new Set(progress.map((p) => p.gameId));
      const total = plans.reduce((n, p) => n + p.games.length, 0);
      return {
        ...s,
        plans: plans.map(({ games, ...p }) => ({
          ...p,
          totalGames: games.length,
          doneGames: games.filter((g) => done.has(g.id)).length,
        })),
        totalGames: total,
        doneGames: done.size,
        lastActivity: progress.reduce<Date | null>((d, p) => (!d || p.completedAt > d ? p.completedAt : d), null),
      };
    });
  }

  async get(id: string) {
    const student = await this.prisma.student.findUnique({
      where: { id },
      include: {
        plans: {
          orderBy: { createdAt: 'asc' },
          omit: { sourceData: true },
          include: {
            games: {
              select: { id: true, moduleIndex: true, lessonIndex: true, status: true, error: true },
              orderBy: [{ moduleIndex: 'asc' }, { lessonIndex: 'asc' }],
            },
          },
        },
        progress: { orderBy: { completedAt: 'asc' } },
      },
    });
    if (!student) throw new NotFoundException('Alumno no encontrado');
    return student;
  }

  async create(data: StudentInput) {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return await this.prisma.student.create({ data: { ...data, accessCode: newAccessCode() } });
      } catch (e) {
        if ((e as { code?: string }).code !== 'P2002') throw e; // código repetido: reintenta
      }
    }
    throw new ConflictException('No se pudo generar un código único');
  }

  update(id: string, data: Partial<StudentInput>) {
    return this.prisma.student.update({ where: { id }, data });
  }

  regenerateCode(id: string) {
    return this.prisma.student.update({ where: { id }, data: { accessCode: newAccessCode() } });
  }

  remove(id: string) {
    return this.prisma.student.delete({ where: { id } });
  }
}

export function newAccessCode() {
  return Array.from({ length: 6 }, () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]).join('');
}
