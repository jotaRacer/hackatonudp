import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import mammoth from 'mammoth';
import { RoadmapSchema, type Roadmap, type StudentProfile, type Subject, type Support } from '@hackaton/shared';
import type { Plan, Student } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AiService, type SourceDocument } from '../ai/ai.service';

const GAME_CONCURRENCY = 3;

@Injectable()
export class PlansService {
  private readonly logger = new Logger(PlansService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
  ) {}

  /** Crea el plan de una materia a partir del documento y genera el roadmap. */
  async create(studentId: string, subject: Subject, goal: string, file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Falta el documento');
    const student = await this.prisma.student.findUnique({ where: { id: studentId } });
    if (!student) throw new NotFoundException('Alumno no encontrado');
    const existing = await this.prisma.plan.findUnique({ where: { studentId_subject: { studentId, subject } } });
    if (existing) throw new ConflictException('Este alumno ya tiene una ruta en esa materia');

    const doc = await toSourceDocument(file);
    const roadmap = await this.ai.generateRoadmap(doc, subject, profileOf(student, goal));
    return this.prisma.plan.create({
      data: {
        studentId,
        subject,
        goal,
        documentName: file.originalname,
        sourceKind: doc.kind,
        sourceData: doc.kind === 'pdf' ? doc.base64 : doc.text,
        roadmap,
        status: 'REVIEW',
      },
      omit: { sourceData: true },
    });
  }

  async get(id: string) {
    const plan = await this.prisma.plan.findUnique({
      where: { id },
      omit: { sourceData: true },
      include: {
        student: true,
        games: {
          select: { id: true, moduleIndex: true, lessonIndex: true, status: true, error: true },
          orderBy: [{ moduleIndex: 'asc' }, { lessonIndex: 'asc' }],
        },
      },
    });
    if (!plan) throw new NotFoundException('Ruta no encontrada');
    return plan;
  }

  /** Vuelve a pedir el roadmap a la IA con el mismo documento. */
  async regenerate(id: string) {
    const plan = await this.prisma.plan.findUnique({ where: { id }, include: { student: true } });
    if (!plan?.sourceData || !plan.sourceKind) throw new NotFoundException('Ruta sin documento');
    const doc: SourceDocument =
      plan.sourceKind === 'pdf' ? { kind: 'pdf', base64: plan.sourceData } : { kind: 'text', text: plan.sourceData };
    const roadmap = await this.ai.generateRoadmap(doc, plan.subject, profileOf(plan.student, plan.goal));
    await this.prisma.game.deleteMany({ where: { planId: id } });
    await this.prisma.plan.update({ where: { id }, data: { roadmap, status: 'REVIEW' } });
    return this.get(id);
  }

  async updateRoadmap(id: string, roadmap: Roadmap) {
    await this.prisma.plan.update({ where: { id }, data: { roadmap, status: 'REVIEW' } });
    return this.get(id);
  }

  /** Crea un Game por lección y los genera en segundo plano. El front consulta el estado. */
  async publish(id: string) {
    const plan = await this.prisma.plan.findUnique({ where: { id }, include: { student: true } });
    if (!plan) throw new NotFoundException('Ruta no encontrada');
    const roadmap = RoadmapSchema.parse(plan.roadmap);

    await this.prisma.game.deleteMany({ where: { planId: id } });
    await this.prisma.game.createMany({
      data: roadmap.modules.flatMap((m, mi) =>
        m.lessons.map((l, li) => ({ planId: id, moduleIndex: mi, lessonIndex: li, spec: l.game })),
      ),
    });
    await this.prisma.plan.update({ where: { id }, data: { status: 'GENERATING' } });

    void this.generateGames(plan, roadmap).catch((err) => {
      this.logger.error(err);
      return this.prisma.plan.update({ where: { id }, data: { status: 'FAILED' } });
    });
    return this.get(id);
  }

  remove(id: string) {
    return this.prisma.plan.delete({ where: { id }, select: { id: true } });
  }

  private async generateGames(plan: Plan & { student: Student }, roadmap: Roadmap) {
    const profile = profileOf(plan.student, plan.goal);
    const queue = await this.prisma.game.findMany({ where: { planId: plan.id } });
    const worker = async () => {
      for (let game = queue.shift(); game; game = queue.shift()) {
        const lesson = roadmap.modules[game.moduleIndex].lessons[game.lessonIndex];
        try {
          const html = await this.ai.generateGameHtml(lesson.game, lesson.concept, profile);
          await this.prisma.game.update({ where: { id: game.id }, data: { html, status: 'READY' } });
        } catch (err) {
          // El front usa la plantilla del juego con el mismo spec.
          this.logger.warn(`Juego ${game.id} usa plantilla: ${(err as Error).message}`);
          await this.prisma.game.update({
            where: { id: game.id },
            data: { status: 'FALLBACK', error: (err as Error).message },
          });
        }
      }
    };
    await Promise.all(Array.from({ length: GAME_CONCURRENCY }, worker));
    await this.prisma.plan.update({ where: { id: plan.id }, data: { status: 'PUBLISHED' } });
  }
}

export function profileOf(student: Student, goal: string): StudentProfile {
  return {
    name: student.name,
    grade: student.grade,
    characteristics: student.characteristics,
    supports: student.supports as Support[],
    goal,
  };
}

async function toSourceDocument(file: Express.Multer.File): Promise<SourceDocument> {
  const name = file.originalname.toLowerCase();
  if (file.mimetype === 'application/pdf' || name.endsWith('.pdf')) {
    return { kind: 'pdf', base64: file.buffer.toString('base64') };
  }
  if (name.endsWith('.docx')) {
    const { value } = await mammoth.extractRawText({ buffer: file.buffer });
    return { kind: 'text', text: value };
  }
  if (name.endsWith('.txt') || name.endsWith('.md')) {
    return { kind: 'text', text: file.buffer.toString('utf8') };
  }
  throw new BadRequestException('Formato no soportado: usa PDF, DOCX o TXT');
}
